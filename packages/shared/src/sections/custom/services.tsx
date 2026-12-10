import { BriefcaseBusiness, Heart, ShieldCheck, Sparkles, Star, type LucideIcon } from 'lucide-react';
import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { SectionImage } from '../section-image.js';
import { Reveal } from '../reveal.js';

const iconNames = ['briefcase', 'heart', 'shield', 'sparkles', 'star'] as const;
const serviceSlots = {
  eyebrow: { type: 'text', label: 'Texto de apoio', default: 'O que fazemos', editableByClient: true, maxLength: 60 },
  title: { type: 'text', label: 'Título', default: 'Serviços', editableByClient: true, minLength: 1, maxLength: 150, trim: true },
  subtitle: { type: 'richText', label: 'Subtítulo', default: 'Soluções pensadas para você.', editableByClient: true, maxLength: 600 },
  items: {
    type: 'list', label: 'Serviços', itemLabel: 'Serviço', default: [{ id: 'f7675542-bfee-4bac-8cf8-8d27ea540cf5' }],
    min: 1, max: 12, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true,
    editableByClient: true,
    item: {
      icon: { type: 'select', label: 'Ícone', default: 'briefcase', options: iconNames, editableByClient: true, help: 'Escolha: briefcase, heart, shield, sparkles ou star.' },
      imageId: { type: 'image', label: 'Imagem do serviço', default: null, editableByClient: true },
      title: { type: 'text', label: 'Nome', default: 'Serviço principal', editableByClient: true, minLength: 1, maxLength: 100, trim: true },
      description: { type: 'richText', label: 'Descrição', default: 'Descreva este serviço de forma clara e objetiva.', editableByClient: true, maxLength: 320 },
    },
  },
  backgroundColor: { type: 'color', label: 'Cor de fundo', default: '#f4f6fa', editableByClient: false },
} as const satisfies SectionSlots;

type ServicesValues = SlotValues<typeof serviceSlots>;
type ServicesProps = ServicesValues & SectionMediaProps;
type ServiceIcon = ServicesValues['items'][number]['icon'];

const iconComponents: Record<ServiceIcon, LucideIcon> = {
  briefcase: BriefcaseBusiness,
  heart: Heart,
  shield: ShieldCheck,
  sparkles: Sparkles,
  star: Star,
};

function ServicesFront({ eyebrow, title, subtitle, items, backgroundColor, mediaUrls, mediaMeta }: ServicesProps) {
  return <section className="px-6 py-12 md:px-12" style={{ backgroundColor, color: 'var(--color-text)' }}>
    <div className="mx-auto max-w-6xl">
      <p className="text-sm uppercase tracking-widest" style={{ color: 'var(--color-secondary)' }}>{eyebrow}</p>
      <Reveal as="h2" className="mt-2 text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-primary)' }}>{title}</Reveal>
      <Reveal as="p" variant="fade" className="mt-3 max-w-3xl">{subtitle}</Reveal>
      <Reveal variant="stagger" className="mt-6 grid gap-4 md:grid-cols-3">{items.map((item) => {
        const Icon = iconComponents[item.icon];
        const imageUrl = item.imageId ? mediaUrls?.[item.imageId] : undefined;
        return <article key={item.id} className="rounded-xl p-5" style={{ backgroundColor: 'var(--color-surface)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-sm)' }}>
          {imageUrl ? <SectionImage mediaId={item.imageId} mediaUrls={mediaUrls} mediaMeta={mediaMeta} alt="" className="mb-3 max-h-36 w-full rounded-lg object-cover" sizes="(max-width: 768px) 100vw, 33vw" /> : <Icon aria-hidden="true" size={24} style={{ color: 'var(--color-secondary)' }} />}
          <h3 className="mt-3 font-semibold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-primary)' }}>{item.title}</h3>
          <p className="mt-2">{item.description}</p>
        </article>;
      })}</Reveal>
    </div>
  </section>;
}

const definition = defineSection({
  type: 'services',
  label: 'Serviços',
  schemaVersion: 2,
  slots: serviceSlots,
  Component: ServicesFront,
  clientCanHide: true,
});

export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
