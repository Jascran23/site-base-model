import { createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';
import { audit } from '../lib/audit.js';
import { hashPassword, passwordSchema } from '../lib/password.js';

export function validateMasterBootstrapConfig(
  masterExists: boolean,
  credentials: { name?: string; email?: string; password?: string },
): { name: string; email: string; password: string } | null {
  if (masterExists) return null;
  if (!credentials.email || !credentials.password) {
    throw new Error('BOOTSTRAP_MASTER exige MASTER_EMAIL e MASTER_PASSWORD válidos no .env.');
  }
  const passwordCheck = passwordSchema.safeParse(credentials.password);
  if (!passwordCheck.success) throw new Error(passwordCheck.error.issues[0].message);
  return {
    name: credentials.name || 'Desenvolvedor',
    email: credentials.email.toLowerCase(),
    password: credentials.password,
  };
}

export async function ensureMasterFromEnvironment(): Promise<void> {
  const { MASTER_NAME, MASTER_EMAIL, MASTER_PASSWORD } = env;
  const connection = await pool.getConnection();
  const lockName = `cms:master:${createHash('sha256').update(env.DB_NAME).digest('hex').slice(0, 32)}`;
  let lockAcquired = false;

  try {
    const [locks] = await connection.query<RowDataPacket[]>('SELECT GET_LOCK(?, 30) AS acquired', [lockName]);
    lockAcquired = Number(locks[0]?.acquired) === 1;
    if (!lockAcquired) throw new Error('Não foi possível obter o bloqueio para inicializar o master após 30 segundos.');

    const [masters] = await connection.query<RowDataPacket[]>("SELECT id FROM users WHERE role = 'master' LIMIT 1");
    if (masters.length > 0) {
      console.log('Já existe um usuário master; o bootstrap não alterou contas.');
      return;
    }

    const credentials = validateMasterBootstrapConfig(false, {
      name: MASTER_NAME,
      email: MASTER_EMAIL,
      password: MASTER_PASSWORD,
    });
    if (!credentials) return;

    const passwordHash = await hashPassword(credentials.password);
    const [result] = await connection.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?, 'master')",
      [credentials.name, credentials.email, passwordHash],
    );
    await audit(null, 'install.master_created', 'user', (result as { insertId: number }).insertId);
    console.log(`Usuário master inicial criado: ${credentials.email}`);
  } finally {
    if (lockAcquired) await connection.query('SELECT RELEASE_LOCK(?)', [lockName]).catch(() => undefined);
    connection.release();
  }
}
