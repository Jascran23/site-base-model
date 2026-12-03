import { createHash } from 'node:crypto';
import mysql from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env.js';
import { applyPendingMigrations } from './migration-runner.js';

export async function runAutoMigrations(): Promise<void> {
  const connection = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    charset: 'utf8mb4',
  });
  const lockName = `cms:migrate:${createHash('sha256').update(env.DB_NAME).digest('hex').slice(0, 32)}`;
  let lockAcquired = false;

  try {
    const [rows] = await connection.query<RowDataPacket[]>('SELECT GET_LOCK(?, 60) AS acquired', [lockName]);
    lockAcquired = Number(rows[0]?.acquired) === 1;
    if (!lockAcquired) throw new Error('Não foi possível obter o bloqueio para aplicar migrations após 60 segundos.');
    await applyPendingMigrations(connection);
  } finally {
    if (lockAcquired) await connection.query('SELECT RELEASE_LOCK(?)', [lockName]).catch(() => undefined);
    await connection.end();
  }
}
