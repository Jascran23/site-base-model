import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db/pool.js';
import { logger } from '../lib/logger.js';

async function main() {
  const [settings] = await pool.query<RowDataPacket[]>('SELECT value FROM site_settings WHERE `key`=?', ['technical']);
  let days = 365;
  if (settings[0]) {
    try {
      const value = typeof settings[0].value === 'string' ? JSON.parse(settings[0].value) : settings[0].value;
      if (Number.isInteger(value?.submissionRetentionDays) && value.submissionRetentionDays >= 30 && value.submissionRetentionDays <= 3650) days = value.submissionRetentionDays;
    } catch { logger.warn('Configuração de retenção inválida; usando 365 dias.'); }
  }
  let deleted = 0;
  while (true) {
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM form_submissions WHERE created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY) ORDER BY created_at LIMIT 1000', [days]);
    deleted += result.affectedRows;
    if (result.affectedRows < 1000) break;
  }
  logger.info({ days, deleted }, 'Expurgo de mensagens concluído');
}

main().then(() => pool.end()).catch(async (error) => { logger.error({ err: error }, 'Falha no expurgo de mensagens'); await pool.end(); process.exitCode = 1; });
