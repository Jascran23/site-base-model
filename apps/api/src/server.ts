import { env } from './config/env.js';
import { createApp } from './app.js';
import { pool, verifyDatabaseSqlMode } from './db/pool.js';

try {
  await verifyDatabaseSqlMode();
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Não foi possível validar o modo SQL do banco.');
  await pool.end();
  process.exit(1);
}

const app = await createApp();
app.listen(env.API_PORT, () => {
  console.log(`API + site SSR "${env.PROJECT_NAME}" em http://localhost:${env.API_PORT}`);
});
