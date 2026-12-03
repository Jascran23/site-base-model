import { pool } from '../db/pool.js';
import { ensureMasterFromEnvironment } from './master-bootstrap.js';

async function main() {
  try {
    await ensureMasterFromEnvironment();
    console.log('IMPORTANTE: remova MASTER_PASSWORD do .env depois da instalação.');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
