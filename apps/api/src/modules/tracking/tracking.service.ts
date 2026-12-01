import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool } from '../../db/pool.js';
import { DEFAULT_MODULES, modulesSchema } from '../../lib/modules.js';
import { env } from '../../config/env.js';

export const TRACKING_POLICY_VERSION = '1';
const DAY = 24 * 60 * 60 * 1000;
const settingSchema = z.object({ enabled: z.boolean(), googleAnalyticsId: z.union([z.literal(''), z.string().regex(/^G-[A-Z0-9]{10}$/)]), metaPixelId: z.union([z.literal(''), z.string().regex(/^\d{5,20}$/)]) }).strict();
const consentSchema = z.object({ analytics: z.boolean(), marketing: z.boolean(), policyVersion: z.string().max(20).optional() }).strict();
export type TrackingSettings = z.infer<typeof settingSchema>;
export type CookieConsent = { id: string; analytics: boolean; marketing: boolean; policyVersion: string; expiresAt: number };

const defaults: TrackingSettings = { enabled: false, googleAnalyticsId: '', metaPixelId: '' };
let cache: { expires: number; value: TrackingSettings } | undefined;

function parseJson(value: unknown): unknown { if (typeof value !== 'string') return value; try { return JSON.parse(value); } catch { return null; } }
function objectValue(value: unknown): Record<string, unknown> { const parsed = parseJson(value); return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}; }

export async function getTrackingSettings(force = false): Promise<TrackingSettings> {
  if (!force && cache && cache.expires > Date.now()) return cache.value;
  const [rows] = await pool.query<RowDataPacket[]>('SELECT `key`,value FROM site_settings WHERE `key` IN (?,?)', ['modules', 'tracking']);
  const settings = new Map(rows.map((row) => [String(row.key), objectValue(row.value)]));
  const modules = modulesSchema.safeParse({ ...DEFAULT_MODULES, ...settings.get('modules') });
  const tracking = settingSchema.safeParse({ ...defaults, ...settings.get('tracking'), enabled: modules.success && modules.data.tracking });
  const value = tracking.success ? tracking.data : defaults;
  cache = { value, expires: Date.now() + 5_000 };
  return value;
}

export async function saveTrackingSettings(input: unknown): Promise<TrackingSettings> {
  const parsed = settingSchema.parse(input);
  const settings = { ...parsed, enabled: false };
  const [moduleRows] = await pool.query<RowDataPacket[]>('SELECT value FROM site_settings WHERE `key`=?', ['modules']);
  const storedModules = modulesSchema.safeParse({ ...DEFAULT_MODULES, ...objectValue(moduleRows[0]?.value) });
  const modules = { ...(storedModules.success ? storedModules.data : DEFAULT_MODULES), tracking: parsed.enabled };
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('INSERT INTO site_settings (`key`,value) VALUES (?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)', ['tracking', JSON.stringify(settings)]);
    await connection.query('INSERT INTO site_settings (`key`,value) VALUES (?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)', ['modules', JSON.stringify(modules)]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  cache = undefined;
  return getTrackingSettings(true);
}

const cookieName = 'site_cookie_preferences';
function sign(value: string) { return createHmac('sha256', env.SESSION_SECRET).update(value).digest('base64url'); }
function encodeCookie(consent: CookieConsent) { const value = Buffer.from(JSON.stringify(consent)).toString('base64url'); return `${value}.${sign(value)}`; }
function decodeCookie(value: unknown): CookieConsent | null {
  if (typeof value !== 'string' || value.length > 2048) return null;
  const [payload, signature, ...extra] = value.split('.');
  if (!payload || !signature || extra.length) return null;
  const expected = Buffer.from(sign(payload)); const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const parsed = consentSchema.extend({ id: z.string().uuid(), policyVersion: z.string().max(20), expiresAt: z.number().int() }).parse(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')));
    if (parsed.expiresAt <= Date.now() || parsed.policyVersion !== TRACKING_POLICY_VERSION) return null;
    return parsed;
  } catch { return null; }
}

export function readConsentCookie(value: unknown) { return decodeCookie(value); }
export async function saveConsent(req: Request, analytics: boolean, marketing: boolean) {
  const consent: CookieConsent = { id: randomUUID(), analytics, marketing, policyVersion: TRACKING_POLICY_VERSION, expiresAt: Date.now() + 365 * DAY };
  const ipHash = createHmac('sha256', env.SESSION_SECRET).update(req.ip || 'unknown').digest('hex');
  await pool.query('INSERT INTO cookie_consent_logs (id,analytics,marketing,policy_version,ip_hash) VALUES (?,?,?,?,?)', [consent.id, analytics, marketing, consent.policyVersion, ipHash]);
  return { cookieName, cookieValue: encodeCookie(consent), consent };
}

export function consentCookieOptions() { return { httpOnly: true, secure: env.isProd, sameSite: 'lax' as const, path: '/', maxAge: 365 * DAY }; }
export function clearConsentCookieOptions() { return { httpOnly: true, secure: env.isProd, sameSite: 'lax' as const, path: '/' }; }
