import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { SectionImage } from '../section-image.js';
import { ArrowRight, ArrowUpRight, fullBleed } from '../vasconcelos-ui.js';
import { Reveal } from '../reveal.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Advocacia · orientação jurídica', editableByClient: true, maxLength: 90 },
  titleLead: { type: 'text', label: 'Título · primeira parte', default: 'Direito com clareza,', editableByClient: true, minLength: 1, maxLength: 100, trim: true },
  titleAccent: { type: 'text', label: 'Título · destaque', default: 'caso a caso.', editableByClient: true, minLength: 1, maxLength: 100, trim: true },
  subtitle: { type: 'richText', label: 'Texto de apresentação', default: 'Conheça as áreas de atuação e os canais de contato do escritório. Cada situação exige análise própria.', editableByClient: true, maxLength: 500 },
  portraitImageId: { type: 'image', label: 'Imagem de fundo do banner · horizontal, advogado à direita e área livre à esquerda', default: null, editableByClient: true, help: 'Use uma imagem horizontal no tamanho do banner; posicione o advogado à direita e mantenha o lado esquerdo livre para o texto.' },
  portraitAlt: { type: 'text', label: 'Descrição da imagem de fundo', default: 'Fotografia horizontal do Dr. Gabriel Vasconcelos no lado direito do banner', editableByClient: true, maxLength: 180 },
  lawyerName: { type: 'text', label: 'Nome apresentado na imagem', default: 'Dr. Gabriel Vasconcelos', editableByClient: true, maxLength: 100 },
  lawyerRole: { type: 'text', label: 'Atuação apresentada na imagem', default: 'Advogado e Consultor Jurídico', editableByClient: true, maxLength: 100 },
  primaryButton: { type: 'button', label: 'Botão principal', default: { label: 'Conheça nossa atuação', url: '#atuacao' }, editableByClient: true },
  secondaryButton: { type: 'button', label: 'Botão secundário', default: { label: 'Entre em contato', url: '#contato' }, editableByClient: true },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function HeroFront({ eyebrow, titleLead, titleAccent, subtitle, portraitImageId, portraitAlt, lawyerName, lawyerRole, primaryButton, secondaryButton, mediaUrls, mediaMeta }: Props) {
  return <section id="inicio" className={`${fullBleed} relative isolate min-h-[42rem] overflow-hidden bg-[var(--color-primary)] text-[var(--color-background)] lg:min-h-[44rem]`}>
    <SectionImage mediaId={portraitImageId} mediaUrls={mediaUrls} mediaMeta={mediaMeta} alt={portraitAlt} loading="eager" sizes="100vw" className="absolute inset-0 z-0 h-full w-full object-cover object-[68%_center] sm:object-[65%_center] lg:object-[60%_center]" />
    <div className="relative z-10 mx-auto flex min-h-[42rem] max-w-7xl items-center px-5 py-14 sm:px-8 sm:py-16 lg:min-h-[44rem] lg:px-12">
      <div className="max-w-xl lg:max-w-[54%] lg:py-8">
        <p className="flex items-center gap-3 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[var(--color-secondary)]"><span className="h-px w-8 bg-[var(--color-secondary)]" />{eyebrow}</p>
        <Reveal as="h1" className="mt-6 max-w-2xl font-normal text-[2.65rem] leading-[1.04] tracking-[-0.035em] sm:mt-7 sm:text-6xl lg:text-[4.4rem]" style={{ fontFamily: 'var(--font-heading)' }}>
          {titleLead}<br /><em className="mt-1 block font-normal text-[var(--color-secondary)]">{titleAccent}</em>
        </Reveal>
        <Reveal as="p" variant="fade" className="mt-6 max-w-xl whitespace-pre-wrap text-sm leading-7 text-white/75 sm:mt-7 sm:text-base sm:leading-8">{subtitle}</Reveal>
        <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-9">
          <a href={primaryButton.url} className="inline-flex min-h-12 items-center gap-3 bg-[var(--color-secondary)] px-5 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--color-primary)] transition-colors hover:brightness-110 motion-reduce:transition-none sm:px-6" style={{ borderRadius: 'var(--button-radius)' }}>{primaryButton.label}<ArrowRight size={15} /></a>
          <a href={secondaryButton.url} className="inline-flex min-h-12 items-center gap-2 border border-white/30 px-4 text-xs font-semibold uppercase tracking-[0.1em] text-white/90 transition-colors hover:border-[var(--color-secondary)] hover:text-[var(--color-secondary)] motion-reduce:transition-none" style={{ borderRadius: 'var(--button-radius)' }}><span className="grid h-7 w-7 place-items-center rounded-full border border-[var(--color-secondary)]"><ArrowUpRight size={13} /></span>{secondaryButton.label}</a>
        </div>
      </div>
    </div>
    <div className="absolute bottom-5 right-5 z-10 max-w-[45%] border-l border-[var(--color-secondary)] bg-[var(--color-primary)]/70 px-3 py-2 sm:bottom-8 sm:right-8 sm:px-4">
      <p className="break-words text-sm text-[var(--color-background)] sm:text-base" style={{ fontFamily: 'var(--font-heading)' }}>{lawyerName}</p><p className="mt-1 break-words text-[0.55rem] uppercase leading-relaxed tracking-[0.14em] text-white/75">{lawyerRole}</p>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-hero', label: 'Vasconcelos · Hero principal', slots, Component: HeroFront, clientCanHide: false });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
