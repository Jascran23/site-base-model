import { z } from 'zod';
import type { FieldDescriptor, SectionInstance } from '../types.js';
import { Reveal } from '../reveal.js';

const safeHref = z.string().trim().max(255).refine(
  (value) => value === '' || value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//')) || /^(https?:\/\/|mailto:|tel:)/i.test(value),
  'Use um link relativo ou uma URL http(s), mailto ou tel.',
);

export const type = 'hero-cliente';
export const label = 'Hero do advogado (custom)';
export const schemaVersion = 1;
export const propsSchema = z.object({
  title: z.string().trim().min(1).max(150),
  subtitle: z.string().max(600),
  buttonText: z.string().max(60),
  buttonLink: safeHref,
  backgroundImageId: z.number().int().positive().nullable(),
}).strict();

export const defaultProps = {
  title: 'Um novo processo, um novo começo.',
  subtitle: 'Resolva seus problemas jurídicos de maneira fácil e eficiente.',
  buttonText: 'Entrar em contato',
  buttonLink: '#contato',
  backgroundImageId: null,
};

export const fields: FieldDescriptor[] = [
  { type: 'text', name: 'title', label: 'Título', maxLength: 150, editableByClient: true },
  { type: 'textarea', name: 'subtitle', label: 'Subtítulo', maxLength: 600, editableByClient: true },
  { type: 'text', name: 'buttonText', label: 'Texto do botão', maxLength: 60, editableByClient: true },
  { type: 'text', name: 'buttonLink', label: 'Link do botão', maxLength: 255, help: 'Use uma URL, link relativo ou âncora (#seção).', editableByClient: true },
  { type: 'image', name: 'backgroundImageId', label: 'Imagem de fundo', editableByClient: true },
];

export const clientCanHide = false;

export function PublicSection({ section, mediaUrls = {} }: { section: SectionInstance; mediaUrls?: Record<number, string> }) {
  const props = section.props as z.infer<typeof propsSchema>;
  const backgroundImage = props.backgroundImageId ? mediaUrls[props.backgroundImageId] : undefined;

  return <section aria-labelledby={`hero-cliente-${section.id}`} className="relative isolate min-h-[31rem] overflow-hidden bg-[var(--color-background)] text-[var(--color-text)] sm:min-h-[34rem] lg:min-h-[37rem]">
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
      {backgroundImage
        ? <div className="absolute inset-y-0 right-0 w-full bg-cover bg-[position:64%_center] opacity-30 sm:w-[67%] sm:opacity-100" style={{ backgroundImage: `url("${backgroundImage}")` }} />
        : <div className="absolute inset-y-0 right-0 w-full bg-gradient-to-bl from-[var(--color-surface)] to-[var(--color-background)] sm:w-[67%]" />}
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-background)] via-[var(--color-background)]/95 to-[var(--color-background)]/55 sm:via-[var(--color-background)]/90 sm:to-transparent" />
    </div>
    <div className="mx-auto grid min-h-[inherit] w-full max-w-6xl items-center px-6 py-16 sm:grid-cols-2 sm:px-10 sm:py-20 lg:px-12">
      <div className="relative max-w-xl sm:py-8">
        <Reveal as="h1" id={`hero-cliente-${section.id}`} className="text-4xl font-normal leading-[1.08] text-[var(--color-accent)] sm:text-5xl lg:text-[3.5rem]" style={{ fontFamily: 'var(--font-heading)' }}>
          {props.title}
        </Reveal>
        {props.subtitle && <Reveal as="p" variant="fade" className="mt-5 max-w-md whitespace-pre-wrap text-base leading-relaxed sm:mt-6 sm:text-lg" style={{ fontFamily: 'var(--font-body)' }}>
          {props.subtitle}
        </Reveal>}
        {props.buttonText && props.buttonLink && <a
          href={props.buttonLink}
          className="mt-8 inline-flex min-h-12 items-center justify-center px-7 py-3 text-sm font-semibold text-[var(--color-background)] shadow-sm transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-primary)] sm:mt-10"
          style={{ borderRadius: 'var(--button-radius)', backgroundColor: 'var(--color-accent)', fontFamily: 'var(--font-body)' }}
        >
          {props.buttonText}
        </a>}
      </div>
      <div aria-hidden="true" className="hidden sm:block" />
    </div>
  </section>;
}
