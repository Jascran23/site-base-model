import mysql from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2';
import { env } from '../config/env.js';
import { assertSqlModeSupported } from './sql-mode.js';

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  multipleStatements: false, // proteção extra contra injeção
});

export async function verifyDatabaseSqlMode(): Promise<void> {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT @@sql_mode AS sql_mode');
  assertSqlModeSupported(String(rows[0]?.sql_mode ?? ''), env.isProd);
}
