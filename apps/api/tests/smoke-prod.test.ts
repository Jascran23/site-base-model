import { afterEach, describe, expect, it, vi } from 'vitest';
import { runSmoke } from '../../../scripts/smoke-prod.mjs';

afterEach(() => vi.restoreAllMocks());

describe('smoke test de produção', () => {
  it('confere endpoints, caminhos privados, headers e cookie Secure', async () => {
    const requested: string[] = [];
    const fetchImpl = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      requested.push(url);
      if (url.endsWith('/api/health')) {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json', 'content-security-policy': "default-src 'self'", 'x-content-type-options': 'nosniff' },
        });
      }
      if (url.endsWith('/api/auth/login')) {
        return new Response(JSON.stringify({}), { status: 200, headers: { 'set-cookie': 'sid=abc; Path=/; HttpOnly; Secure; SameSite=Lax' } });
      }
      if (/\/(?:\.env|package\.json|apps\/api\/src\/server\.ts|uploads\/)/.test(new URL(url).pathname)) {
        return new Response('', { status: 404 });
      }
      return new Response('', { status: 200 });
    });
    vi.spyOn(console, 'log').mockImplementation(() => undefined);

    await runSmoke({ url: 'https://example.test', email: 'smoke@example.test', password: 'secret', fetchImpl });

    expect(requested).toHaveLength(9);
    expect(requested.some((url) => url.includes('uploads/..%2f..%2f.env'))).toBe(true);
  });

  it('recusa HTTP e credenciais ausentes antes de enviar requisições', async () => {
    const fetchImpl = vi.fn();
    await expect(runSmoke({ url: 'http://example.test', email: 'smoke@example.test', password: 'secret', fetchImpl }))
      .rejects.toThrow(/HTTPS/);
    await expect(runSmoke({ url: 'https://example.test', email: '', password: '', fetchImpl }))
      .rejects.toThrow(/SMOKE_LOGIN_EMAIL/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
