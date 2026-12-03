#!/usr/bin/env node

import path from 'node:path';
import { fileURLToPath } from 'node:url';

function getArgument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function assertStatus(label, response, expected) {
  if (response.status !== expected) {
    throw new Error(`${label}: esperado HTTP ${expected}, recebido ${response.status}.`);
  }
  console.log(`OK ${label} (${response.status})`);
}

export async function runSmoke({ url, email, password, fetchImpl = fetch }) {
  const baseUrl = new URL(url);
  if (baseUrl.protocol !== 'https:') throw new Error('A URL do smoke test precisa usar HTTPS.');
  if (!email || !password) throw new Error('Defina SMOKE_LOGIN_EMAIL e SMOKE_LOGIN_PASSWORD para verificar o cookie Secure no login.');
  if (!baseUrl.pathname.endsWith('/')) baseUrl.pathname += '/';

  const get = (route) => fetchImpl(new URL(route.replace(/^\//, ''), baseUrl), { redirect: 'manual' });

  const health = await get('/api/health');
  assertStatus('/api/health', health, 200);
  const healthBody = await health.json();
  if (healthBody?.ok !== true) throw new Error('/api/health não confirmou a conexão com o banco.');

  const csp = health.headers.get('content-security-policy');
  const nosniff = health.headers.get('x-content-type-options');
  if (!csp) throw new Error('Cabeçalho Content-Security-Policy ausente.');
  if (nosniff?.toLowerCase() !== 'nosniff') throw new Error('Cabeçalho X-Content-Type-Options não está como nosniff.');
  console.log('OK cabeçalhos Content-Security-Policy e X-Content-Type-Options');

  for (const route of ['/', '/sitemap.xml', '/robots.txt']) {
    const response = await get(route);
    assertStatus(route, response, 200);
  }

  for (const route of ['/.env', '/package.json', '/apps/api/src/server.ts', '/uploads/..%2f..%2f.env']) {
    const response = await get(route);
    assertStatus(`${route} protegido`, response, 404);
  }

  const login = await fetchImpl(new URL('api/auth/login', baseUrl), {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assertStatus('POST /api/auth/login', login, 200);
  const setCookie = login.headers.get('set-cookie') ?? '';
  if (!/(?:^|,\s*)sid=/i.test(setCookie)) throw new Error('O login não retornou o cookie de sessão sid.');
  if (!/(?:^|;)\s*secure(?:;|$)/i.test(setCookie)) throw new Error('O cookie sid do login não contém o atributo Secure.');
  console.log('OK cookie sid com atributo Secure');
}

async function main() {
  const url = getArgument('--url');
  if (!url) throw new Error('Uso: npm run smoke:prod -- --url https://dominio');
  await runSmoke({ url, email: process.env.SMOKE_LOGIN_EMAIL, password: process.env.SMOKE_LOGIN_PASSWORD });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Smoke test de produção falhou: ${error instanceof Error ? error.message : 'erro inesperado'}`);
    process.exitCode = 1;
  });
}
