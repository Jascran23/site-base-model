import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Router, type Request, type RequestHandler } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { ROOT_DIR } from '../../config/env.js';
import { asyncHandler, HttpError } from '../../lib/errors.js';
import { requireAuth, requirePermission } from '../../middleware/auth.js';
import { importSiteDirectory } from './site-import.service.js';

const MAX_PACKAGE_BYTES = 20 * 1024 * 1024;
const packageSchema = z.object({
  format: z.literal('cms-site-package'),
  version: z.literal(1),
  manifest: z.unknown(),
  assets: z.array(z.object({ path: z.string().min(1).max(240), dataBase64: z.string().min(4).max(MAX_PACKAGE_BYTES * 2) }).strict()).max(100),
}).strict();
const templateRoot = path.join(ROOT_DIR, 'site-import', 'vasconcelos-advocacia');
const templateAssetsRoot = path.join(templateRoot, 'assets');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_PACKAGE_BYTES, files: 1, fields: 1, fieldNameSize: 32 } });

export const siteImportRouter = Router();
siteImportRouter.use(requireAuth, requirePermission('site.import'));

const receivePackage: RequestHandler = (req, _res, next) => upload.single('package')(req, _res, (error) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, 'O modelo enviado excede 20 MB.', 'UPLOAD_TOO_LARGE'));
  if (error instanceof multer.MulterError) return next(new HttpError(400, 'Envie um único arquivo de modelo JSON.', 'INVALID_IMPORT'));
  next(error);
});

function safeAssetPath(value: string) {
  return value.length <= 240 && !path.isAbsolute(value) && !value.includes('\\') &&
    !/[<>:"|?*\0-\x1f]/.test(value) &&
    value.split('/').every((part) => Boolean(part) && part !== '.' && part !== '..');
}

function collectAssetPaths(value: unknown, output = new Set<string>()): string[] {
  if (typeof value === 'string' && value.startsWith('asset:')) {
    const assetPath = value.slice('asset:'.length);
    if (!safeAssetPath(assetPath)) throw new HttpError(400, `Referência de imagem inválida no modelo: ${value}`, 'INVALID_IMPORT');
    output.add(assetPath);
  } else if (Array.isArray(value)) {
    for (const item of value) collectAssetPaths(item, output);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectAssetPaths(item, output);
  }
  return [...output];
}

async function createTemplatePackage() {
  const manifest = JSON.parse(await readFile(path.join(templateRoot, 'manifest.json'), 'utf8')) as unknown;
  const assets = [];
  for (const assetPath of collectAssetPaths(manifest)) {
    const resolved = path.resolve(templateAssetsRoot, ...assetPath.split('/'));
    if (!resolved.startsWith(`${path.resolve(templateAssetsRoot)}${path.sep}`)) throw new HttpError(500, 'O modelo contém um caminho de imagem inválido.');
    const actualPath = await realpath(resolved);
    const actualRoot = await realpath(templateAssetsRoot);
    if (!actualPath.startsWith(`${actualRoot}${path.sep}`)) throw new HttpError(500, 'O modelo contém uma imagem fora da pasta de assets.');
    const data = await readFile(actualPath);
    assets.push({ path: assetPath, dataBase64: data.toString('base64') });
  }
  return { format: 'cms-site-package' as const, version: 1 as const, manifest, assets };
}

function parsePackageFile(req: Request) {
  if (!req.file) throw new HttpError(400, 'Selecione o arquivo de modelo JSON.', 'INVALID_IMPORT');
  if (path.extname(req.file.originalname).toLowerCase() !== '.json') throw new HttpError(400, 'O arquivo do modelo precisa ter extensão .json.', 'INVALID_IMPORT');
  let raw: unknown;
  try { raw = JSON.parse(req.file.buffer.toString('utf8')); }
  catch { throw new HttpError(400, 'O arquivo selecionado não contém JSON válido.', 'INVALID_IMPORT'); }
  const parsed = packageSchema.safeParse(raw);
  if (!parsed.success) throw new HttpError(400, `Pacote inválido: ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`, 'INVALID_IMPORT');
  const input = z.object({ publish: z.enum(['true', 'false']).optional() }).strict().safeParse(req.body);
  if (!input.success) throw new HttpError(400, 'Opções de importação inválidas.', 'INVALID_IMPORT');

  const assets = new Map<string, Buffer>();
  for (const item of parsed.data.assets) {
    if (!safeAssetPath(item.path) || assets.has(item.path)) throw new HttpError(400, `Caminho de asset inválido ou duplicado: ${item.path}`, 'INVALID_IMPORT');
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(item.dataBase64)) {
      throw new HttpError(400, `Dados de imagem inválidos: ${item.path}`, 'INVALID_IMPORT');
    }
    const buffer = Buffer.from(item.dataBase64, 'base64');
    if (!buffer.length || buffer.toString('base64') !== item.dataBase64) throw new HttpError(400, `Dados de imagem inválidos: ${item.path}`, 'INVALID_IMPORT');
    assets.set(item.path, buffer);
  }
  return { manifest: parsed.data.manifest, assets, publish: input.data.publish === 'true' };
}

async function runPackageImport(req: Request, dryRun: boolean) {
  const input = parsePackageFile(req);
  const directory = await mkdtemp(path.join(os.tmpdir(), 'cms-site-import-'));
  try {
    const assetsRoot = path.join(directory, 'assets');
    await mkdir(assetsRoot, { recursive: true });
    await writeFile(path.join(directory, 'manifest.json'), JSON.stringify(input.manifest));
    for (const [assetPath, buffer] of input.assets) {
      const target = path.resolve(assetsRoot, ...assetPath.split('/'));
      if (!target.startsWith(`${assetsRoot}${path.sep}`)) throw new HttpError(400, `Caminho de asset inválido: ${assetPath}`, 'INVALID_IMPORT');
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, buffer, { flag: 'wx' });
    }
    return await importSiteDirectory({ directory, dryRun, publish: input.publish, masterId: req.auth!.user.id, request: req });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

siteImportRouter.get('/template', asyncHandler(async (_req, res) => {
  const template = await createTemplatePackage();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="vasconcelos-advocacia-modelo.json"');
  res.json(template);
}));

siteImportRouter.post('/preview', receivePackage, asyncHandler(async (req, res) => {
  res.json({ pages: await runPackageImport(req, true), dryRun: true });
}));

siteImportRouter.post('/', receivePackage, asyncHandler(async (req, res) => {
  res.json({ pages: await runPackageImport(req, false), dryRun: false });
}));
