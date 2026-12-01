import { z } from 'zod';

export const MODULE_CATALOG = [
  { key: 'tracking', label: 'Rastreamento e marketing', description: 'Google Analytics e Meta Pixel com consentimento.', enabledByDefault: false, masterOnly: true },
] as const;

export const moduleKeySchema = z.enum(MODULE_CATALOG.map((module) => module.key) as [string, ...string[]]);
export const modulesSchema = z.object({ tracking: z.boolean().default(false) }).strict();
export type ModuleSettings = z.infer<typeof modulesSchema>;
export const DEFAULT_MODULES: ModuleSettings = { tracking: false };
