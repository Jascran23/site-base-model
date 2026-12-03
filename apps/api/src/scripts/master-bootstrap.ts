import { createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';
import { audit } from '../lib/audit.js';
import { hashPassword, passwordSchema } from '../lib/password.js';

export async function ensureMasterFromEnvironment(): Promise<void> {
  const { MASTER_NAME, MASTER_EMAIL, MASTER_PASSWORD } = env;
  if (!MASTER_EMAIL || !MASTER_PASSWORD) {
    throw new Error('BOOTSTRAP_MASTER exige MASTER_EMAIL e MASTER_PASSWORD válidos no .env.');
  }
  const passwordCheck = passwordSchema.safeParse(MASTER_PASSWORD);
  if (!passwordCheck.success) throw new Error(passwordCheck.error.issues[0].message);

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

    const passwordHash = await hashPassword(MASTER_PASSWORD);
    const [result] = await connection.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?, 'master')",
      [MASTER_NAME || 'Desenvolvedor', MASTER_EMAIL.toLowerCase(), passwordHash],
    );
    await audit(null, 'install.master_created', 'user', (result as { insertId: number }).insertId);
    console.log(`Usuário master inicial criado: ${MASTER_EMAIL}`);
  } finally {
    if (lockAcquired) await connection.query('SELECT RELEASE_LOCK(?)', [lockName]).catch(() => undefined);
    connection.release();
  }
}
