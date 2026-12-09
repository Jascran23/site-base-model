import { copyFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const apiDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(apiDir, 'src', 'db', 'migrations');
const targetDir = path.join(apiDir, 'dist', 'db', 'migrations');

await mkdir(targetDir, { recursive: true });
const files = (await readdir(sourceDir)).filter((file) => file.endsWith('.sql'));
await Promise.all(files.map((file) => copyFile(path.join(sourceDir, file), path.join(targetDir, file))));
console.log(`Migrations SQL copiadas para dist: ${files.length}`);
