import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const paths = [...new Set([...tracked, ...untracked])];
const violations = [];
for (const file of paths) {
  const normalized = file.replaceAll('\\', '/');
  if (/(^|\/)\.env(?:\..*)?$/.test(normalized) && normalized !== '.env.example') violations.push(`${file}: arquivo de ambiente versionado`);
  if (/^storage\/uploads\//i.test(normalized) && normalized !== 'storage/uploads/.gitkeep') violations.push(`${file}: upload versionado`);
  if (/\.(?:pem|key|p12|pfx)$/i.test(normalized)) violations.push(`${file}: arquivo de chave/certificado privado versionado`);
  if (!/\.(?:[cm]?[jt]sx?|json|ya?ml|md|sql|sh|toml|example|conf|html|css)$/i.test(normalized)) continue;
  let contents;
  try { contents = readFileSync(file, 'utf8'); } catch { continue; }
  if (normalized === '.env.example') continue;
  const patterns = [
    [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'chave privada'],
    [/(?:DB_PASSWORD|MASTER_PASSWORD|SESSION_SECRET)\s*=\s*[^\s"']{12,}/i, 'credencial em valor de configuração'],
    [/(?:AKIA|ASIA)[A-Z0-9]{16}/, 'chave AWS'],
  ];
  for (const [pattern, label] of patterns) if (pattern.test(contents)) violations.push(`${file}: possível ${label}`);
}
if (violations.length) { console.error('verify:clean falhou:\n' + violations.map((item) => `- ${item}`).join('\n')); process.exit(1); }
console.log(`verify:clean passou (${paths.length} arquivos versionados; .env.example e site-import são permitidos).`);
