import { pool } from '../db/pool.js';
import { logger } from '../lib/logger.js';
import { purgeExpiredPersonalData } from '../lib/privacy-retention.js';

async function main() {
  await purgeExpiredPersonalData();
}

main().then(() => pool.end()).catch(async (error) => { logger.error({ err: error }, 'Falha no expurgo de mensagens'); await pool.end(); process.exitCode = 1; });
