import type { ComponentType } from 'react';
import { z } from 'zod';
import type { FieldDescriptor, SectionFormData, SectionInstance, SectionMediaMeta } from './types.js';

type SlotBase<Type extends string, Default> = {
  type: Type;
  label: string;
  default: Default;
  editableByClient: boolean;
  help?: string;
  minLength?: number;
  maxLength?: number;
  trim?: boolean;
};

export type TextSlot = SlotBase<'text', string>;
export type RichTextSlot = SlotBase<'richText', string>;
export type ImageSlot = SlotBase<'image', number | null>;
export type LinkSlot = SlotBase<'link', string>;
export type ButtonSlot = SlotBase<'button', { label: string; url: string }>;
export type ColorSlot = SlotBase<'color', string>;
export type ToggleSlot = SlotBase<'toggle', boolean>;
export type SelectSlot<Options extends readonly string[] = readonly string[]> = SlotBase<'select', Options[number]> & { options: Options };
export type PrimitiveSlot = TextSlot | RichTextSlot | ImageSlot | LinkSlot | ButtonSlot | ColorSlot | ToggleSlot | SelectSlot;
export type ItemSlots = Record<string, PrimitiveSlot>;
export type ListSlot<Item extends ItemSlots = ItemSlots> = SlotBase<'list', readonly (Partial<SlotValues<Item>> & { id?: string })[]> & {
  item: Item;
  itemLabel: string;
  min: number;
  max: number;
  clientCanAdd: boolean;
  clientCanRemove: boolean;
  clientCanReorder: boolean;
};
export type SectionSlot = PrimitiveSlot | ListSlot;
export type SectionSlots = Record<string, SectionSlot>;

export type SlotValue<Slot extends SectionSlot> = Slot extends ListSlot<infer Item>
  ? Array<{ id: string } & SlotValues<Item>>
  : Slot extends TextSlot | RichTextSlot | LinkSlot ? string
  : Slot extends ImageSlot ? number | null
  : Slot extends ButtonSlot ? { label: string; url: string }
  : Slot extends ColorSlot ? string
  : Slot extends ToggleSlot ? boolean
  : Slot extends SelectSlot<infer Options> ? Options[number]
  : never;

export type SlotValues<Slots extends SectionSlots> = { [Name in keyof Slots]: SlotValue<Slots[Name]> };
export type SectionMediaProps = {
  mediaUrls?: Record<number, string>;
  mediaMeta?: Record<number, SectionMediaMeta>;
  contactForm?: SectionFormData;
};
export type DefinedSection<Slots extends SectionSlots> = {
  type: string;
  label: string;
  schemaVersion: number;
  propsSchema: z.ZodType<SlotValues<Slots>>;
  defaultProps: SlotValues<Slots>;
  fields: FieldDescriptor[];
  clientCanHide: boolean;
  component: ComponentType<SectionRenderProps>;
  PublicSection: ComponentType<SectionRenderProps>;
};
export type SectionRenderProps = { section: SectionInstance } & SectionMediaProps;

type DefineSectionOptions<Slots extends SectionSlots> = {
  type: string;
  label: string;
  slots: Slots;
  Component: ComponentType<SlotValues<Slots> & SectionMediaProps>;
  clientCanHide: boolean;
  /** Defaults to 1. Keep the previous value when evolving an existing section schema. */
  schemaVersion?: number;
};

const safeHref = z.string().max(255).refine(
  (value) => value === '' || value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//')) || /^(https?:\/\/|mailto:|tel:)/i.test(value),
  'Use um link relativo ou uma URL http(s), mailto ou tel.',
);

function valueSchema(slot: SectionSlot): z.ZodTypeAny {
  switch (slot.type) {
    case 'text': {
      const text = slot.trim ? z.string().trim() : z.string();
      return text.min(slot.minLength ?? 0).max(slot.maxLength ?? 4000);
    }
    case 'richText': return z.string().max(slot.maxLength ?? 20000);
    case 'image': return z.number().int().positive().nullable();
    case 'link': return safeHref;
    case 'button': return z.object({ label: z.string().max(60), url: safeHref }).strict();
    case 'color': return z.string().regex(/^#[0-9a-fA-F]{6}$/);
    case 'toggle': return z.boolean();
    case 'select': {
      if (!slot.options.length) throw new Error('Um slot select precisa ter pelo menos uma opção.');
      return z.enum([...slot.options] as [string, ...string[]]);
    }
    case 'list': {
      if (!Number.isInteger(slot.min) || !Number.isInteger(slot.max) || slot.min < 0 || slot.max < slot.min) throw new Error(`Limites inválidos para a lista ${slot.label}.`);
      const itemShape: Record<string, z.ZodTypeAny> = { id: z.string().uuid() };
      for (const [name, itemSlot] of Object.entries(slot.item)) itemShape[name] = valueSchema(itemSlot);
      return z.array(z.object(itemShape).strict()).min(slot.min).max(slot.max);
    }
  }
}

function listItemDefaults(slot: ListSlot): Record<string, unknown> {
  return Object.fromEntries(Object.entries(slot.item).map(([name, itemSlot]) => [name, itemSlot.default]));
}

function stableDefaultId(index: number): string {
  return `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
}

function slotDefault(slot: SectionSlot): unknown {
  if (slot.type !== 'list') return slot.default;
  const itemDefaults = listItemDefaults(slot);
  const declared = slot.default as readonly Record<string, unknown>[];
  const count = Math.max(slot.min, declared.length);
  return Array.from({ length: count }, (_, index) => ({
    ...itemDefaults,
    ...(declared[index] ?? {}),
    id: declared[index]?.id ?? stableDefaultId(index),
  }));
}

function descriptor(name: string, slot: SectionSlot): FieldDescriptor {
  const base = { name, label: slot.label, editableByClient: slot.editableByClient, help: slot.help };
  switch (slot.type) {
    case 'text': return { ...base, type: 'text', maxLength: slot.maxLength };
    case 'richText': return { ...base, type: 'textarea', maxLength: slot.maxLength };
    case 'image': return { ...base, type: 'image' };
    case 'link': return { ...base, type: 'text', maxLength: 255, help: slot.help ?? 'Use uma URL, link relativo ou âncora.' };
    case 'button': return { ...base, type: 'button' };
    case 'color': return { ...base, type: 'color' };
    case 'toggle': return { ...base, type: 'toggle' };
    case 'select': return { ...base, type: 'text', help: slot.help ?? `Opções válidas: ${slot.options.join(', ')}` };
    case 'list': {
      const itemSchema = valueSchema(slot) as z.ZodArray<z.ZodTypeAny>;
      return {
        ...base,
        type: 'list',
        itemLabel: slot.itemLabel,
        min: slot.min,
        max: slot.max,
        minItems: slot.min,
        maxItems: slot.max,
        clientCanAdd: slot.clientCanAdd,
        clientCanRemove: slot.clientCanRemove,
        clientCanReorder: slot.clientCanReorder,
        itemSchema: itemSchema.element,
        defaultItem: listItemDefaults(slot),
        fields: Object.entries(slot.item).map(([childName, childSlot]) => descriptor(childName, childSlot)),
      };
    }
  }
}

export function defineSection<const Slots extends SectionSlots>(options: DefineSectionOptions<Slots>): DefinedSection<Slots> {
  const shape: Record<string, z.ZodTypeAny> = {};
  const defaults: Record<string, unknown> = {};
  for (const [name, slot] of Object.entries(options.slots)) {
    shape[name] = valueSchema(slot);
    defaults[name] = slotDefault(slot);
  }
  const propsSchema = z.object(shape).strict() as z.ZodType<SlotValues<Slots>>;
  const defaultProps = propsSchema.parse(defaults);
  const PublicSection: ComponentType<SectionRenderProps> = ({ section, mediaUrls, mediaMeta, contactForm }) => {
    const values = propsSchema.parse(section.props);
    return <options.Component {...values} mediaUrls={mediaUrls} mediaMeta={mediaMeta} contactForm={contactForm} />;
  };
  return {
    type: options.type,
    label: options.label,
    schemaVersion: options.schemaVersion ?? 1,
    propsSchema,
    defaultProps,
    fields: Object.entries(options.slots).map(([name, slot]) => descriptor(name, slot)),
    clientCanHide: options.clientCanHide,
    component: PublicSection,
    PublicSection,
  };
}
