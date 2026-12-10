import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import type { Request } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pageDraftSchema, sectionRegistry, type PageDraft } from '@cms/shared/section-registry';
import type { FieldDescriptor, SectionInstance } from '@cms/shared';
import { pool } from '../../db/pool.js';
import { HttpError } from '../../lib/errors.js';
import { audit } from '../../lib/audit.js';
import { normalizePageRichText, normalizeSlug, deterministicUuid, extractMediaIds } from '../pages/pages.service.js';
import { removeImageFiles, saveMediaBuffer, syncMediaUsages, validateImageBuffer } from '../media/media.service.js';

const seoSchema = z.object({
  title: z.string().trim().max(190).nullable().optional(),
  description: z.string().trim().max(320).nullable().optional(),
  canonical: z.string().url().max(255).nullable().optional(),
  ogImage: z.union([z.string().regex(/^asset:.+/), z.string().regex(/^[1-9]\d*$/), z.null()]).optional(),
  noindex: z.boolean().optional(),
}).strict().default({});
export const manifestSchema = z.object({ pages: z.array(z.object({
  title: z.string().trim().min(2).max(190), slug: z.string().trim().min(1).max(190),
  isHome: z.boolean().default(false), publish: z.boolean().default(true), seo: seoSchema,
  sections: z.array(z.object({ type: z.string().min(1).max(64), visible: z.boolean().default(true), props: z.record(z.string(), z.unknown()) }).strict()).max(100),
}).strict()).min(1) }).strict();
type Manifest = z.infer<typeof manifestSchema>;
type Asset = { buffer: Buffer; originalName: string; sha256: string };
type PlannedPage = { page: Manifest['pages'][number]; slug: string; content: PageDraft; assets: Map<string, Asset>; seoAsset?: Asset };

export type SiteImportOptions = { directory: string; dryRun?: boolean; publish?: boolean; masterId?: number; request?: Request | null };
export type SiteImportPageResult = { id: number | null; title: string; slug: string; action: 'CRIAR' | 'ATUALIZAR'; sections: number; assets: number; published: boolean };

async function readAsset(root: string, assets: Map<string, Asset>, token: string): Promise<Asset> {
  const relative = token.slice('asset:'.length);
  if (!relative || path.isAbsolute(relative) || relative.includes('\\') || relative.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new Error(`Referência de asset inválida: ${token}`);
  }
  if (assets.has(relative)) return assets.get(relative)!;
  const base = await realpath(path.join(root, 'assets'));
  const file = await realpath(path.join(base, relative));
  if (!file.startsWith(`${base}${path.sep}`)) throw new Error(`Asset fora da pasta assets: ${relative}`);
  const buffer = await readFile(file);
  const validated = await validateImageBuffer(buffer);
  const asset = { buffer, originalName: path.basename(relative), sha256: validated.sha256 };
  assets.set(relative, asset);
  return asset;
}

async function resolveImageSlots(root: string, assets: Map<string, Asset>, props: Record<string, unknown>, fields: FieldDescriptor[], seed: string) {
  for (const field of fields) {
    const value = props[field.name];
    if (field.type === 'image' && typeof value === 'string' && value.startsWith('asset:')) {
      await readAsset(root, assets, value);
    }
    if (field.type === 'list' && Array.isArray(value)) {
      for (let index = 0; index < value.length; index++) {
        const item = value[index];
        if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Item invÃ¡lido em ${field.name}[${index}].`);
        const row = item as Record<string, unknown>;
        row.id = typeof row.id === 'string' && z.string().uuid().safeParse(row.id).success ? row.id : deterministicUuid(`${seed}:${field.name}:${index}`);
        await resolveImageSlots(root, assets, row, field.fields, `${seed}:${field.name}:${index}`);
      }
    }
  }
}

async function prepare(root: string, manifest: Manifest): Promise<PlannedPage[]> {
  const slugs = new Set<string>(); let homes = 0;
  const plans: PlannedPage[] = [];
  for (const [pageIndex, page] of manifest.pages.entries()) {
    const slug = normalizeSlug(page.slug);
    if (slugs.has(slug)) throw new Error(`Slug repetido no manifest: ${slug}`);
    slugs.add(slug);
    if (page.isHome && page.publish) homes++;
    const assets = new Map<string, Asset>();
    const sections: SectionInstance[] = []; const validationSections: SectionInstance[] = [];
    for (const [sectionIndex, raw] of page.sections.entries()) {
      const definition = sectionRegistry[raw.type];
      if (!definition) throw new Error(`SeÃ§Ã£o desconhecida "${raw.type}" na pÃ¡gina ${slug}.`);
      const props = structuredClone(raw.props);
      await resolveImageSlots(root, assets, props, definition.fields, `${slug}:${sectionIndex}:${raw.type}`);
      const id = deterministicUuid(`${slug}:section:${sectionIndex}:${raw.type}`);
      const validationProps = structuredClone(props);
      const placeholders = (target: Record<string, unknown>, fields: FieldDescriptor[]) => {
        for (const field of fields) {
          if (field.type === 'image' && typeof target[field.name] === 'string' && (target[field.name] as string).startsWith('asset:')) target[field.name] = 1;
          if (field.type === 'list' && Array.isArray(target[field.name])) for (const item of target[field.name] as Record<string, unknown>[]) placeholders(item, field.fields);
        }
      };
      placeholders(validationProps, definition.fields);
      const validated = definition.propsSchema.safeParse(validationProps);
      if (!validated.success) throw new Error(`Seção ${raw.type} na página "${slug}": ${validated.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`);
      sections.push({ id, type: raw.type, schemaVersion: definition.schemaVersion, visible: raw.visible, props });
      validationSections.push({ id, type: raw.type, schemaVersion: definition.schemaVersion, visible: raw.visible, props: validationProps });
    }
    const contentResult = pageDraftSchema.safeParse({ sections: validationSections });
    if (!contentResult.success) throw new Error(`PÃ¡gina "${slug}": ${contentResult.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`);
    const seoAsset = page.seo.ogImage?.startsWith('asset:') ? await readAsset(root, assets, page.seo.ogImage) : undefined;
    plans.push({ page, slug, content: normalizePageRichText({ sections }), assets, seoAsset });
  }
  if (homes > 1) throw new Error('O manifest nÃ£o pode publicar mais de uma pÃ¡gina inicial.');
  return plans;
}

async function applyAssetRefs(plan: PlannedPage, conn: Awaited<ReturnType<typeof pool.getConnection>>, masterId: number, createdFiles: string[]) {
  const ids = new Map<string, number>();
  for (const [relative, asset] of plan.assets) {
    const stored = await saveMediaBuffer({ buffer: asset.buffer, originalName: asset.originalName, uploadedBy: masterId, executor: conn });
    ids.set(relative, stored.id);
    if (!stored.reused) createdFiles.push(stored.storedName, stored.thumbName);
  }
  const rewrite = (props: Record<string, unknown>, fields: FieldDescriptor[]) => {
    for (const field of fields) {
      const value = props[field.name];
      if (field.type === 'image' && typeof value === 'string' && value.startsWith('asset:')) {
        const id = ids.get(value.slice('asset:'.length));
        if (!id) throw new Error(`Asset nÃ£o resolvido: ${value}`);
        props[field.name] = id;
      }
      if (field.type === 'list' && Array.isArray(value)) for (const item of value) {
        if (item && typeof item === 'object' && !Array.isArray(item)) rewrite(item as Record<string, unknown>, field.fields);
      }
    }
  };
  for (const section of plan.content.sections) rewrite(section.props, sectionRegistry[section.type].fields);
  return { ids, content: pageDraftSchema.parse(plan.content) };
}

export async function importSiteDirectory(options: SiteImportOptions): Promise<SiteImportPageResult[]> {
  const directory = path.resolve(options.directory);
  const manifestPath = path.join(directory, 'manifest.json');
  let manifestRaw: unknown;
  try { manifestRaw = JSON.parse(await readFile(manifestPath, 'utf8')); }
  catch (error) { throw new HttpError(400, `Não foi possível ler manifest.json: ${(error as Error).message}`, 'INVALID_IMPORT'); }
  const parsed = manifestSchema.safeParse(manifestRaw);
  if (!parsed.success) throw new HttpError(400, `manifest.json inválido: ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`, 'INVALID_IMPORT');
  const root = await realpath(directory);
  let plans: PlannedPage[];
  try { plans = await prepare(root, parsed.data); }
  catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, (error as Error).message || 'O modelo contém dados inválidos.', 'INVALID_IMPORT');
  }
  const [masters] = options.masterId
    ? await pool.query<RowDataPacket[]>("SELECT id FROM users WHERE id=? AND role='master' AND is_active=1 LIMIT 1", [options.masterId])
    : await pool.query<RowDataPacket[]>("SELECT id FROM users WHERE role='master' AND is_active=1 ORDER BY id LIMIT 1");
  if (!masters[0]) throw new HttpError(403, 'Nenhum usuário master ativo foi encontrado no banco.', 'MASTER_REQUIRED');
  const masterId = Number(masters[0].id);
  if (options.dryRun) {
    const results: SiteImportPageResult[] = [];
    for (const plan of plans) {
      const [existing] = await pool.query<RowDataPacket[]>('SELECT id FROM pages WHERE slug=?', [plan.slug]);
      results.push({ id: existing[0] ? Number(existing[0].id) : null, title: plan.page.title, slug: plan.slug,
        action: existing[0] ? 'ATUALIZAR' : 'CRIAR', sections: plan.content.sections.length,
        assets: plan.assets.size, published: Boolean(options.publish && plan.page.publish) });
    }
    return results;
  }

  const conn = await pool.getConnection(); const createdFiles: string[] = []; const outcomes: Array<{ id: number; slug: string; action: 'CRIAR' | 'ATUALIZAR'; published: boolean }> = [];
  try {
    await conn.beginTransaction();
    for (const plan of plans) {
      const { ids, content } = await applyAssetRefs(plan, conn, masterId, createdFiles);
      const [found] = await conn.query<RowDataPacket[]>('SELECT id,seo_og_image_id FROM pages WHERE slug=? FOR UPDATE', [plan.slug]);
      let pageId: number;
      const action = found[0] ? 'ATUALIZAR' : 'CRIAR';
      if (found[0]) {
        pageId = Number(found[0].id);
        await conn.query('UPDATE pages SET title=?,seo_title=?,seo_description=?,seo_canonical=?,seo_og_image_id=?,seo_noindex=? WHERE id=?',
          [plan.page.title, plan.page.seo.title ?? null, plan.page.seo.description ?? null, plan.page.seo.canonical ?? null,
           plan.seoAsset ? ids.get(plan.page.seo.ogImage!.slice('asset:'.length)) : plan.page.seo.ogImage ? Number(plan.page.seo.ogImage) : null,
           plan.page.seo.noindex ? 1 : 0, pageId]);
      } else {
        const ogId = plan.seoAsset ? ids.get(plan.page.seo.ogImage!.slice('asset:'.length)) : plan.page.seo.ogImage ? Number(plan.page.seo.ogImage) : null;
        const [inserted] = await conn.query<ResultSetHeader>('INSERT INTO pages (title,slug,created_by,seo_title,seo_description,seo_canonical,seo_og_image_id,seo_noindex) VALUES (?,?,?,?,?,?,?,?)',
          [plan.page.title, plan.slug, masterId, plan.page.seo.title ?? null, plan.page.seo.description ?? null, plan.page.seo.canonical ?? null, ogId, plan.page.seo.noindex ? 1 : 0]);
        pageId = inserted.insertId;
      }
      const [draft] = await conn.query<ResultSetHeader>("INSERT INTO page_versions (page_id,kind,content,created_by) VALUES (?,'draft',?,?)", [pageId, JSON.stringify(content), masterId]);
      await syncMediaUsages('page_version', draft.insertId, extractMediaIds(content), conn);
      const seoId = plan.seoAsset ? ids.get(plan.page.seo.ogImage!.slice('asset:'.length))! : plan.page.seo.ogImage ? Number(plan.page.seo.ogImage) : null;
      await syncMediaUsages('page_seo', pageId, seoId ? [seoId] : [], conn, 'og_image');
      const published = Boolean(options.publish && plan.page.publish);
      if (published) {
        const [pub] = await conn.query<ResultSetHeader>("INSERT INTO page_versions (page_id,kind,content,created_by) VALUES (?,'published',?,?)", [pageId, JSON.stringify(content), masterId]);
        await conn.query('SELECT id FROM pages ORDER BY id FOR UPDATE');
        if (plan.page.isHome) await conn.query('UPDATE pages SET is_home=0 WHERE is_home=1 AND id<>?', [pageId]);
        await conn.query('UPDATE pages SET status=\'published\',published_version_id=?,is_home=? WHERE id=?', [pub.insertId, plan.page.isHome ? 1 : 0, pageId]);
        await syncMediaUsages('page_version', pub.insertId, extractMediaIds(content), conn);
      }
      outcomes.push({ id: pageId, slug: plan.slug, action, published });
    }
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    await Promise.allSettled(Array.from({ length: createdFiles.length / 2 }, (_, index) => removeImageFiles(createdFiles[index * 2], createdFiles[index * 2 + 1])));
    throw error;
  } finally { conn.release(); }
  for (const item of outcomes) await audit(options.request ?? null, 'site.import.page', 'page', item.id, { slug: item.slug, published: item.published }, masterId);
  await audit(options.request ?? null, 'site.import', 'site', undefined, { pages: outcomes.length, publish: options.publish }, masterId);
  return plans.map((plan, index) => ({ id: outcomes[index].id, title: plan.page.title, slug: plan.slug,
    action: outcomes[index].action, sections: plan.content.sections.length, assets: plan.assets.size,
    published: outcomes[index].published }));
}
