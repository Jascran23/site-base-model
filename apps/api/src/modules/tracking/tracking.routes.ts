import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../../lib/errors.js';
import { audit } from '../../lib/audit.js';
import { requireMaster, requirePermission } from '../../middleware/auth.js';
import { clearConsentCookieOptions, consentCookieOptions, getTrackingSettings, readConsentCookie, saveConsent, saveTrackingSettings } from './tracking.service.js';

export const trackingAdminRouter = Router();
export const publicTrackingRouter = Router();
export const consentLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 12, standardHeaders: true, legacyHeaders: false, message: { error: 'Muitas atualizações de preferências. Tente novamente mais tarde.' } });
const preferencesSchema = z.object({ analytics: z.boolean(), marketing: z.boolean() }).strict();

trackingAdminRouter.get('/settings', requirePermission('modules.manage'), requireMaster, asyncHandler(async (_req, res) => {
  res.json({ tracking: await getTrackingSettings(true) });
}));
trackingAdminRouter.put('/settings', requirePermission('modules.manage'), requireMaster, asyncHandler(async (req, res) => {
  const before = await getTrackingSettings(true);
  const tracking = await saveTrackingSettings(req.body);
  await audit(req, 'tracking.settings.update', 'module', 'tracking', { enabled: tracking.enabled, googleAnalyticsId: tracking.googleAnalyticsId ? 'configured' : 'empty', metaPixelId: tracking.metaPixelId ? 'configured' : 'empty', wasEnabled: before.enabled });
  res.json({ tracking });
}));

publicTrackingRouter.get('/consent', asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const tracking = await getTrackingSettings();
  if (!tracking.enabled || (!tracking.googleAnalyticsId && !tracking.metaPixelId)) {
    res.clearCookie('site_cookie_preferences', clearConsentCookieOptions());
    res.json({ consent: null });
    return;
  }
  const consent = readConsentCookie(req.cookies?.site_cookie_preferences);
  res.json({ consent: consent ? { analytics: consent.analytics, marketing: consent.marketing, policyVersion: consent.policyVersion } : null });
}));

publicTrackingRouter.post('/consent', consentLimiter, asyncHandler(async (req, res) => {
  const input = preferencesSchema.parse(req.body);
  const tracking = await getTrackingSettings();
  if (!tracking.enabled || (!tracking.googleAnalyticsId && !tracking.metaPixelId)) throw new HttpError(409, 'As preferências de rastreamento não estão disponíveis.');
  const analytics = input.analytics && Boolean(tracking.googleAnalyticsId);
  const marketing = input.marketing && Boolean(tracking.metaPixelId);
  const saved = await saveConsent(req, analytics, marketing);
  res.cookie(saved.cookieName, saved.cookieValue, consentCookieOptions());
  res.setHeader('Cache-Control', 'no-store');
  res.json({ consent: { analytics, marketing, policyVersion: saved.consent.policyVersion } });
}));
