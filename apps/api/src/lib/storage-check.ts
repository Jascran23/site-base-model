import { randomUUID } from 'node:crypto';
import { access, mkdir, open, realpath, rm, stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';

export function isPathInsideDirectory(directory: string, target: string): boolean {
  const relative = path.relative(directory, target);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

export async function validateProductionStorage(storagePath: string, appPath: string): Promise<void> {
  try {
    await mkdir(storagePath, { recursive: true });
    const [storageRealPath, appRealPath] = await Promise.all([realpath(storagePath), realpath(appPath)]);
    const storageStats = await stat(storageRealPath);
    if (!storageStats.isDirectory()) throw new Error('O caminho não é um diretório.');
    await access(storageRealPath, constants.W_OK);

    const probePath = path.join(storageRealPath, `.cms-write-check-${randomUUID()}`);
    const probe = await open(probePath, 'wx', 0o600);
    await probe.close();
    await rm(probePath);

    if (isPathInsideDirectory(appRealPath, storageRealPath)) {
      console.warn('STORAGE_DIR está dentro da pasta do aplicativo. Configure um caminho absoluto externo ao release em produção.');
    }
  } catch {
    throw new Error('STORAGE_DIR não existe ou não é gravável. Configure um diretório de uploads absoluto e gravável para o usuário do processo Node.');
  }
}
