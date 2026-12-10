import express from 'express';
import path from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../src/middleware/auth.js';
import { csrfProtection } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/error.js';
import { assertSqlModeSupported } from '../src/db/sql-mode.js';
import { resolveServerBinding } from '../src/config/server-binding.js';
import { permissionKeysForProfile } from '../src/lib/permissions.js';
import { isPathInsideDirectory } from '../src/lib/storage-check.js';
import { validateMasterBootstrapConfig } from '../src/scripts/master-bootstrap.js';
import { authRouter, loginLimiter } from '../src/modules/auth/auth.routes.js';
import { formsAdminRouter, publicFormsRouter, submitLimiter } from '../src/modules/forms/forms.routes.js';
import { usersRouter } from '../src/modules/users/users.routes.js';
import { mediaRouter } from '../src/modules/media/media.routes.js';
import { pagesRouter } from '../src/modules/pages/pages.routes.js';
import { trackingAdminRouter, publicTrackingRouter, consentLimiter } from '../src/modules/tracking/tracking.routes.js';
import { siteImportRouter } from '../src/modules/site-import/site-import.routes.js';

function createApp(auth?: AuthContext) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { if (auth) req.auth = auth; next(); });
  app.use(csrfProtection);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/public/forms', publicFormsRouter);
  app.use('/api/forms', formsAdminRouter);
  app.use('/api/media', mediaRouter);
  app.use('/api/pages', pagesRouter);
  app.use('/api/tracking', trackingAdminRouter);
  app.use('/api/tracking', publicTrackingRouter);
  app.use('/api/site-import', siteImportRouter);
  app.use(errorHandler);
  return app;
}

const client: AuthContext = { sessionId: 'session-id', csrfToken: 'a'.repeat(64), user: { id: 2, name: 'Cliente', email: 'cliente@example.com', role: 'client_admin' }, permissions: new Set() };
const master: AuthContext = { ...client, user: { ...client.user, id: 1, role: 'master' }, permissions: new Set(['*']) };

describe('API: autenticação, permissões e validação', () => {
  it('recusa NO_BACKSLASH_ESCAPES em produção e só avisa fora dela', () => {
    expect(() => assertSqlModeSupported('STRICT_TRANS_TABLES,NO_BACKSLASH_ESCAPES', true))
      .toThrow(/NO_BACKSLASH_ESCAPES.*não é suportado/i);
    expect(() => assertSqlModeSupported('STRICT_TRANS_TABLES', true)).not.toThrow();
    expect(() => assertSqlModeSupported('NO_BACKSLASH_ESCAPES', false)).not.toThrow();
  });

  it('prioriza PORT e usa loopback por padrão em produção', () => {
    expect(resolveServerBinding({ API_PORT: 3001, NODE_ENV: 'production' }))
      .toEqual({ PORT: 3001, HOST: '127.0.0.1' });
    expect(resolveServerBinding({ PORT: 8080, API_PORT: 3001, HOST: '0.0.0.0', NODE_ENV: 'production' }))
      .toEqual({ PORT: 8080, HOST: '0.0.0.0' });
    expect(resolveServerBinding({ API_PORT: 3001, NODE_ENV: 'development' }).HOST).toBe('0.0.0.0');
  });

  it('mostra o catálogo completo ao master mesmo antes do seed de permissões', () => {
    const masterPermissions = permissionKeysForProfile('master', []);
    expect(masterPermissions).toContain('pages.view');
    expect(masterPermissions).toContain('media.view');
    expect(masterPermissions).toContain('users.manage');
    expect(masterPermissions).toContain('modules.manage');
    expect(permissionKeysForProfile('client_admin', [])).toEqual([]);
    expect(permissionKeysForProfile('client_admin', ['pages.view'])).toEqual(['pages.view']);
  });

  it('limita o download do modelo de importação ao master', async () => {
    expect((await request(createApp()).get('/api/site-import/template')).status).toBe(401);
    expect((await request(createApp(client)).get('/api/site-import/template')).status).toBe(403);
    const response = await request(createApp(master)).get('/api/site-import/template');
    expect(response.status).toBe(200);
    expect(response.body.format).toBe('cms-site-package');
    expect(response.body.manifest.pages).toHaveLength(1);
    expect(response.body.assets.length).toBeGreaterThan(0);
  });

  it('rejeita asset com caminho de traversal no pacote enviado pelo painel', async () => {
    const file = Buffer.from(JSON.stringify({
      format: 'cms-site-package', version: 1, manifest: { pages: [] },
      assets: [{ path: '../outside.jpg', dataBase64: 'YWJj' }],
    }));
    const response = await request(createApp(master)).post('/api/site-import/preview')
      .set('X-CSRF-Token', master.csrfToken)
      .field('publish', 'false')
      .attach('package', file, { filename: 'site.json', contentType: 'application/json' });
    expect(response.status).toBe(400);
  });

  it('identifica STORAGE_DIR dentro ou fora da pasta do aplicativo', () => {
    const appDir = path.resolve('test-app');
    expect(isPathInsideDirectory(appDir, path.join(appDir, 'storage', 'uploads'))).toBe(true);
    expect(isPathInsideDirectory(appDir, path.resolve('test-data', 'uploads'))).toBe(false);
  });

  it('permite remover as credenciais de bootstrap quando já existe master', () => {
    expect(validateMasterBootstrapConfig(true, {})).toBeNull();
    expect(() => validateMasterBootstrapConfig(false, {})).toThrow(/MASTER_EMAIL e MASTER_PASSWORD/);
  });

  it('rejeita login com propriedades extras ou campos ausentes antes de consultar o banco', async () => {
    const app = createApp();
    expect((await request(app).post('/api/auth/login').send({ email: 'a@example.com' })).status).toBe(400);
    expect((await request(app).post('/api/auth/login').send({ email: 'a@example.com', password: 'x', admin: true })).status).toBe(400);
  });

  it('protege a rota de usuários com 401 e 403 no servidor', async () => {
    expect((await request(createApp()).get('/api/users/permissions')).status).toBe(401);
    expect((await request(createApp(client)).get('/api/users/permissions')).status).toBe(403);
    const allowed = await request(createApp(master)).get('/api/users/permissions');
    expect(allowed.status).toBe(200);
    expect(allowed.body.permissions).toBeInstanceOf(Array);
  });

  it.each([
    ['upload da biblioteca', '/api/media', 'post', client],
    ['publicação de página', '/api/pages/1/publish', 'post', client],
    ['definições de formulário', '/api/forms/definitions', 'get', client],
  ] as const)('nega %s ao cliente sem a permissão correspondente', async (_label, url, method, user) => {
    const response = await request(createApp(user))[method](url).send({});
    expect(response.status).toBe(403);
  });

  it('rejeita arquivo falso com extensão e MIME de imagem', async () => {
    const response = await request(createApp(master)).post('/api/media')
      .set('X-CSRF-Token', master.csrfToken)
      .field('alt_text', 'teste')
      .attach('file', Buffer.from('<script>alert(1)</script>'), { filename: 'fake.jpg', contentType: 'image/jpeg' });
    expect(response.status).toBe(400);
  });

  it('nega publicação sem sessão antes de acessar o banco', async () => {
    expect((await request(createApp()).post('/api/pages/1/publish').send({})).status).toBe(401);
  });

  it('negar configuração do rastreamento para cliente sem modules.manage', async () => {
    expect((await request(createApp()).get('/api/tracking/settings')).status).toBe(401);
    expect((await request(createApp(client)).get('/api/tracking/settings')).status).toBe(403);
  });

  it('exige as duas permissões para buscar mensagens de um titular', async () => {
    const withForms: AuthContext = { ...client, permissions: new Set(['forms.view']) };
    const withPrivacy: AuthContext = { ...client, permissions: new Set(['privacy.manage']) };
    expect((await request(createApp(withForms)).get('/api/forms/inbox/subject?email=pessoa%40example.com')).status).toBe(403);
    expect((await request(createApp(withPrivacy)).get('/api/forms/inbox/subject?email=pessoa%40example.com')).status).toBe(403);
  });

  it('exige CSRF em escrita autenticada e aceita o token da sessão', async () => {
    const app = createApp(master);
    app.post('/csrf-check', (_req, res) => res.json({ ok: true }));
    expect((await request(app).post('/csrf-check').send({})).status).toBe(403);
    expect((await request(app).post('/csrf-check').set('X-CSRF-Token', master.csrfToken).send({})).status).toBe(200);
  });

  it('exige consentimento literal no envio público do formulário', async () => {
    const response = await request(createApp()).post('/api/public/forms/1/submit').send({ fields: { nome: 'Pessoa' }, consent: false, website: '' });
    expect(response.status).toBe(400);
    expect(response.body.fields).toBeInstanceOf(Array);
  });

  it('mantém os limites de login, formulário e consentimento com 429 ao exceder a cota', async () => {
    // express-rate-limit v8 normaliza IPv4 mapeado em IPv6 para IPv4.
    const clientIp = '127.0.0.1';
    loginLimiter.resetKey(clientIp);
    submitLimiter.resetKey(clientIp);
    consentLimiter.resetKey(clientIp);

    const app = createApp();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      expect((await request(app).post('/api/auth/login').send({ email: 'invalido' })).status).toBe(400);
    }
    expect((await request(app).post('/api/auth/login').send({ email: 'invalido' })).status).toBe(429);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await request(app).post('/api/public/forms/invalido/submit').send({})).status).toBe(400);
    }
    expect((await request(app).post('/api/public/forms/invalido/submit').send({})).status).toBe(429);

    for (let attempt = 0; attempt < 12; attempt += 1) {
      expect((await request(app).post('/api/tracking/consent').send({ analytics: 1, marketing: false })).status).toBe(400);
    }
    expect((await request(app).post('/api/tracking/consent').send({ analytics: 1, marketing: false })).status).toBe(429);

    loginLimiter.resetKey(clientIp);
    submitLimiter.resetKey(clientIp);
    consentLimiter.resetKey(clientIp);
  });
});
