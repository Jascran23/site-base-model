import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { fileTypeFromBuffer } from 'file-type';
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { env } from '../../config/env.js';
import { HttpError } from '../../lib/errors.js';
import { pool } from '../../db/pool.js';

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
export const supportedImageTypes = IMAGE_TYPES;

export interface ProcessedImage { storedName: string; thumbName: string; width: number; height: number; sizeBytes: number }
export interface ValidatedImage { sha256: string; mimeType: string }
export interface StoredMedia extends ProcessedImage { id: number; originalName: string; sha256: string; reused: boolean }

async function removeWithRetry(filePath: string) {
  for (let attempt = 0; ; attempt++) {
    try { await rm(filePath, { force: true }); return; }
    catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (!['EBUSY', 'EPERM', 'ENOTEMPTY'].includes(code ?? '') || attempt >= 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)));
    }
  }
}

export async function processImage(buffer: Buffer): Promise<ProcessedImage> {
  await mkdir(env.storageDir, { recursive: true });
  const storedName = `${randomUUID()}.webp`;
  const thumbName = `${randomUUID()}.webp`;
  const mainPath = path.join(env.storageDir, storedName);
  const thumbPath = path.join(env.storageDir, thumbName);
  try {
    const image = sharp(buffer, { limitInputPixels: 40_000_000, animated: true }).rotate();
    const metadata = await image.metadata();
    if (!metadata.width || !metadata.height) throw new Error('Imagem sem dimensões válidas.');
    const output = await image.clone().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84, effort: 4 }).toFile(mainPath);
    await sharp(buffer, { limitInputPixels: 40_000_000 }).rotate()
      .resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78, effort: 4 }).toFile(thumbPath);
    return { storedName, thumbName, width: output.width, height: output.height, sizeBytes: output.size };
  } catch (error) {
    await Promise.allSettled([removeWithRetry(mainPath), removeWithRetry(thumbPath)]);
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Não foi possível processar esta imagem. Envie um arquivo de imagem válido.', 'INVALID_IMAGE');
  }
}

export async function validateImageBuffer(buffer: Buffer): Promise<ValidatedImage> {
  if (buffer.length > env.MAX_UPLOAD_MB * 1024 * 1024) throw new HttpError(413, `A imagem excede o limite de ${env.MAX_UPLOAD_MB} MB.`, 'UPLOAD_TOO_LARGE');
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !IMAGE_TYPES.has(detected.mime)) throw new HttpError(400, 'Formato de imagem inválido. Use JPEG, PNG, WebP ou GIF.', 'INVALID_IMAGE');
  try {
    const metadata = await sharp(buffer, { limitInputPixels: 40_000_000, animated: true }).metadata();
    if (!metadata.width || !metadata.height) throw new Error('Imagem sem dimensões válidas.');
  } catch {
    throw new HttpError(400, 'Não foi possível processar esta imagem. Envie um arquivo de imagem válido.', 'INVALID_IMAGE');
  }
  return { sha256: createHash('sha256').update(buffer).digest('hex'), mimeType: detected.mime };
}

export function sanitizeOriginalName(name: string) {
  return name.replace(/[\\/\0-\x1f]/g, '').slice(0, 255) || 'imagem';
}

export async function saveMediaBuffer(input: {
  buffer: Buffer;
  originalName: string;
  uploadedBy: number;
  altText?: string | null;
  categoryId?: number | null;
  executor?: Pool | PoolConnection;
}): Promise<StoredMedia> {
  const executor = input.executor ?? pool;
  const validated = await validateImageBuffer(input.buffer);
  const [matches] = await executor.query<RowDataPacket[]>(
    'SELECT id,original_name,stored_name,thumb_name,width,height,size_bytes,sha256 FROM media WHERE sha256=? ORDER BY id LIMIT 1',
    [validated.sha256],
  );
  if (matches[0]) return {
    id: Number(matches[0].id), originalName: String(matches[0].original_name),
    storedName: String(matches[0].stored_name), thumbName: String(matches[0].thumb_name),
    width: Number(matches[0].width), height: Number(matches[0].height), sizeBytes: Number(matches[0].size_bytes),
    sha256: validated.sha256, reused: true,
  };

  const output = await processImage(input.buffer);
  const originalName = sanitizeOriginalName(input.originalName);
  try {
    const [result] = await executor.query<ResultSetHeader>(
      'INSERT INTO media (category_id,original_name,stored_name,mime_type,size_bytes,width,height,alt_text,thumb_name,uploaded_by,sha256) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [input.categoryId ?? null, originalName, output.storedName, 'image/webp', output.sizeBytes, output.width, output.height, input.altText || null, output.thumbName, input.uploadedBy, validated.sha256],
    );
    return { id: result.insertId, originalName, ...output, sha256: validated.sha256, reused: false };
  } catch (error) {
    await removeImageFiles(output.storedName, output.thumbName);
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      const [duplicates] = await executor.query<RowDataPacket[]>(
        'SELECT id,original_name,stored_name,thumb_name,width,height,size_bytes,sha256 FROM media WHERE sha256=? ORDER BY id LIMIT 1',
        [validated.sha256],
      );
      if (duplicates[0]) return {
        id: Number(duplicates[0].id), originalName: String(duplicates[0].original_name),
        storedName: String(duplicates[0].stored_name), thumbName: String(duplicates[0].thumb_name),
        width: Number(duplicates[0].width), height: Number(duplicates[0].height), sizeBytes: Number(duplicates[0].size_bytes),
        sha256: validated.sha256, reused: true,
      };
    }
    throw error;
  }
}

export async function removeImageFiles(storedName: string, thumbName: string | null) {
  const names = [storedName, thumbName].filter((name): name is string => !!name);
  await Promise.all(names.map((name) => removeWithRetry(path.join(env.storageDir, name))));
}

export async function syncMediaUsages(
  entityType: 'page_version' | 'page_seo' | 'theme' | 'setting', entityId: number, mediaIds: number[],
  executor: Pool | PoolConnection, context: string | null = null,
) {
  const ids = [...new Set(mediaIds)];
  if (ids.length) {
    const [rows] = await executor.query('SELECT id FROM media WHERE id IN (?)', [ids]);
    if ((rows as { id: number }[]).length !== ids.length) throw new HttpError(400, 'Uma ou mais imagens não existem.', 'INVALID_MEDIA');
  }
  await executor.query('DELETE FROM media_usages WHERE entity_type = ? AND entity_id = ?', [entityType, entityId]);
  for (const mediaId of ids) {
    await executor.query('INSERT INTO media_usages (media_id, entity_type, entity_id, context) VALUES (?,?,?,?)', [mediaId, entityType, entityId, context]);
  }
}
