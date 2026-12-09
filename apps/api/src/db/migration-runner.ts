import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Connection, RowDataPacket } from 'mysql2/promise';

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

function splitStatements(sql: string): string[] {
  return sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
}

export async function applyPendingMigrations(connection: Connection): Promise<number> {
  await connection.query(`CREATE TABLE IF NOT EXISTS _migrations (
    name VARCHAR(190) PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  const [rows] = await connection.query<RowDataPacket[]>('SELECT name FROM _migrations');
  const applied = new Set(rows.map((row) => String(row.name)));
  const files = fs.readdirSync(migrationsDir).filter((file) => file.endsWith('.sql')).sort();

  let count = 0;
  for (const file of files) {
    if (applied.has(file)) continue;
    console.log(`> aplicando ${file}`);
    for (const statement of splitStatements(fs.readFileSync(path.join(migrationsDir, file), 'utf8'))) {
      await connection.query(statement);
    }
    await connection.query('INSERT INTO _migrations (name) VALUES (?)', [file]);
    count += 1;
  }

  console.log(count ? `Migrations aplicadas: ${count}` : 'Banco já está atualizado.');
  return count;
}
