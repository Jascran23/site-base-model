import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { resolveServerBinding } from './server-binding.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(here, '../../../..');
dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const schema = z.object({
  PROJECT_NAME: z.string().default('Site Institucional'),
  SITE_URL: z.string().url().default('http://localhost:3001'),
  PORT: z.coerce.number().int().min(1).max(65535).optional(),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().min(1).optional(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  AUTO_MIGRATE: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  BOOTSTRAP_MASTER: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  DB_HOST: z.string().default('127.0.0.1'),
  DB_PORT: z.coerce.number().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET precisa ter ao menos 32 caracteres'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(12),
  MASTER_NAME: z.string().optional(),
  MASTER_EMAIL: z.string().email().optional(),
  MASTER_PASSWORD: z.string().optional(),
  STORAGE_DIR: z.string().default('./storage/uploads'),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(50).default(5),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Configuração inválida (.env):');
  for (const issue of parsed.error.issues) console.error(` - ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  ...resolveServerBinding(parsed.data),
  isProd: parsed.data.NODE_ENV === 'production',
  storageDir: path.resolve(ROOT_DIR, parsed.data.STORAGE_DIR),
};
