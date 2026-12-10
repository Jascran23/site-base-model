import path from 'node:path';
import { pool } from '../db/pool.js';
import { importSiteDirectory } from '../modules/site-import/site-import.service.js';

function parseArgs() {
  const args = process.argv.slice(2);
  let directory = '';
  let dryRun = false;
  let publish = false;
  for (let index = 0; index < args.length; index++) {
    if (args[index] === '--dir') directory = args[++index] ?? '';
    else if (args[index] === '--dry-run') dryRun = true;
    else if (args[index] === '--publish') publish = true;
    else if (args[index] === '--help' || args[index] === '-h') {
      console.log('Uso: npm run import:site -- --dir site-import/<nome> [--dry-run] [--publish]');
      return null;
    } else throw new Error(`Argumento desconhecido: ${args[index]}`);
  }
  if (!directory) throw new Error('Informe --dir com a pasta do site.');
  return { directory: path.resolve(process.cwd(), directory), dryRun, publish };
}

async function main() {
  const options = parseArgs();
  if (!options) return;
  const pages = await importSiteDirectory(options);
  for (const page of pages) {
    console.log(`${page.action} ${page.slug}: ${page.sections} seção(ões), ${page.assets} asset(s); ${page.published ? 'publicada' : 'rascunho'}`);
  }
  console.log(options.dryRun ? 'Dry run concluído. Nenhum dado foi alterado.' : `Importação concluída: ${pages.length} página(s).`);
}

main().catch((error) => {
  console.error(`Falha na importação: ${(error as Error).message}`);
  process.exitCode = 1;
}).finally(() => pool.end());
