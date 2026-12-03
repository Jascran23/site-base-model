import { env, ROOT_DIR } from './config/env.js';
import { createApp } from './app.js';
import { pool, verifyDatabaseSqlMode } from './db/pool.js';
import { runAutoMigrations } from './db/auto-migrate.js';
import { ensureMasterFromEnvironment } from './scripts/master-bootstrap.js';
import { validateProductionStorage } from './lib/storage-check.js';

if (env.isProd) {
  try {
    await validateProductionStorage(env.storageDir, ROOT_DIR);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'O diretório STORAGE_DIR não está disponível.');
    process.exit(1);
  }
}

try {
  await verifyDatabaseSqlMode();
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Não foi possível validar o modo SQL do banco.');
  await pool.end();
  process.exit(1);
}

if (env.AUTO_MIGRATE) {
  console.warn('AUTO_MIGRATE=true está ativo; desative após aplicar as migrations necessárias.');
  await runAutoMigrations();
}

if (env.BOOTSTRAP_MASTER) {
  console.warn('BOOTSTRAP_MASTER=true está ativo; após a inicialização, remova BOOTSTRAP_MASTER, MASTER_NAME, MASTER_EMAIL e MASTER_PASSWORD do ambiente.');
  await ensureMasterFromEnvironment();
}

const app = await createApp();
app.listen(env.PORT, env.HOST, () => {
  console.log(`API + site SSR "${env.PROJECT_NAME}" ouvindo em ${env.HOST}:${env.PORT}`);
});
