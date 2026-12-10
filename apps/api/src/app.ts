import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { attachSession, csrfProtection } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/error.js';
import { asyncHandler } from './lib/errors.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { mediaRouter } from './modules/media/media.routes.js';
import { pagesRouter, previewRouter } from './modules/pages/pages.routes.js';
import { templatesRouter } from './modules/templates/templates.routes.js';
import { themeRouter } from './modules/theme/theme.routes.js';
import { publicRouter } from './modules/public/public.routes.js';
import { formsAdminRouter, publicFormsRouter } from './modules/forms/forms.routes.js';
import { settingsRouter } from './modules/settings/settings.routes.js';
import { trackingAdminRouter, publicTrackingRouter } from './modules/tracking/tracking.routes.js';
import { siteImportRouter } from './modules/site-import/site-import.routes.js';
import { getTrackingSettings } from './modules/tracking/tracking.service.js';
import { startPrivacyRetentionJob } from './lib/privacy-retention.js';
import { seoRouter, sendRobots, sendSitemap } from './modules/seo/seo.routes.js';
import { installPublicRendering } from './public-ssr.js';
import { env } from './config/env.js';
import path from 'node:path';
import crypto from 'node:crypto';
import { logger } from './lib/logger.js';
import { pool } from './db/pool.js';

const pinoHttpMiddleware = pinoHttp as unknown as (options: import('pino-http').Options) => express.RequestHandler;

export async function createApp() {
  startPrivacyRetentionJob();
  const app = express();
  app.set('trust proxy', env.isProd ? 1 : false);
  app.disable('x-powered-by');
  app.use(async (req,res,next)=>{
    try{
      const tracking=await getTrackingSettings();
      const scriptSrc=["'self'",...(env.isProd?[]:["'unsafe-inline'"]),...(tracking.enabled&&tracking.googleAnalyticsId?['https://www.googletagmanager.com']:[]),...(tracking.enabled&&tracking.metaPixelId?['https://connect.facebook.net']:[])];
      const connectSrc=[...(env.isProd?["'self'"]:["'self'",'ws:','http://localhost:5173']),...(tracking.enabled&&tracking.googleAnalyticsId?['https://www.google-analytics.com','https://region1.google-analytics.com']:[]),...(tracking.enabled&&tracking.metaPixelId?['https://www.facebook.com']:[])];
      const imgSrc=["'self'",'data:','blob:',...(tracking.enabled&&tracking.googleAnalyticsId?['https://www.google-analytics.com']:[]),...(tracking.enabled&&tracking.metaPixelId?['https://www.facebook.com']:[])];
      helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],baseUri:["'self'"],connectSrc,fontSrc:["'self'",'data:'],formAction:["'self'"],frameAncestors:["'none'"],imgSrc,objectSrc:["'none'"],scriptSrc,scriptSrcAttr:["'none'"],styleSrc:["'self'","'unsafe-inline'"],...(env.isProd?{}:{upgradeInsecureRequests:null})}}})(req,res,next);
    }catch(error){next(error);}
  });
  app.use(pinoHttpMiddleware({
    logger,
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: String(req.url).replace(/\/(?:api\/preview|preview)\/[^/?]+/g, '/preview/[redacted]').split('?')[0] }),
    },
    genReqId: (req) => {
      const supplied = req.headers['x-request-id'];
      return typeof supplied === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(supplied) ? supplied : crypto.randomUUID();
    },
    customLogLevel: (_req, res, err) => err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  app.get('/api/health', asyncHandler(async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ ok: true, project: env.PROJECT_NAME });
  }));

  app.use('/api', attachSession, csrfProtection);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/media', mediaRouter);
  app.use('/api/pages', pagesRouter);
  app.use('/api/templates', templatesRouter);
  app.use('/api/theme', themeRouter);
  app.use('/api/preview', previewRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/public/tracking', publicTrackingRouter);
  app.use('/api/public/forms', publicFormsRouter);
  app.use('/api/forms', formsAdminRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/tracking', trackingAdminRouter);
  app.use('/api/site-import', siteImportRouter);
  app.use('/api/seo', seoRouter);

  // Arquivos publicados: nomes UUID gerados pelo servidor, sem listagem nem execução.
  app.get('/uploads/:filename', (req, res, next) => {
    const filename = req.params.filename;
    if (!/^[0-9a-f-]{36}\.(?:webp|jpg|png|gif)$/i.test(filename)) return res.status(404).end();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(path.join(env.storageDir, filename), (err) => { if (err && !res.headersSent) res.status(404).end(); });
  });

  app.use('/api', notFound);
  app.get('/sitemap.xml', asyncHandler(async(_req,res)=>sendSitemap(res)));
  app.get('/robots.txt', (_req,res)=>sendRobots(res));
  await installPublicRendering(app);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
