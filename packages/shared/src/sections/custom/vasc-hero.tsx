import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { SectionImage } from '../section-image.js';
import { ArrowRight, ArrowUpRight, fullBleed } from '../vasconcelos-ui.js';
import { Reveal } from '../reveal.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Advocacia · orientação jurídica', editableByClient: true, maxLength: 90 },
  titleLead: { type: 'text', label: 'Título · primeira parte', default: 'Direito com clareza,', editableByClient: true, minLength: 1, maxLength: 100, trim: true },
  titleAccent: { type: 'text', label: 'Título · destaque', default: 'caso a caso.', editableByClient: true, minLength: 1, maxLength: 100, trim: true },
  subtitle: { type: 'richText', label: 'Texto de apresentação', default: 'Conheça as áreas de atuação e os canais de contato do escritório. Cada situação exige análise própria.', editableByClient: true, maxLength: 500 },
  portraitImageId: { type: 'image', label: 'Imagem horizontal do banner (1900 × 750)', default: null, editableByClient: true, help: 'Envie a versão horizontal em 1900 × 750 px. Ela preenche o fundo da hero em telas médias e grandes.' },
  portraitMobileImageId: { type: 'image', label: 'Imagem vertical do banner (750 × 1900)', default: null, editableByClient: true, help: 'Envie a versão vertical em 750 × 1900 px, com a área limpa para o texto e o advogado posicionado fora dela. Essa arte cobre todo o fundo do banner no mobile.' },
  portraitAlt: { type: 'text', label: 'Descrição da fotografia', default: 'Fotografia do advogado no ambiente profissional', editableByClient: true, maxLength: 180 },
  lawyerName: { type: 'text', label: 'Nome apresentado na imagem', default: 'Dr. Gabriel Vasconcelos', editableByClient: true, maxLength: 100 },
  lawyerRole: { type: 'text', label: 'Atuação apresentada na imagem', default: 'Advogado e Consultor Jurídico', editableByClient: true, maxLength: 100 },
  primaryButton: { type: 'button', label: 'Botão principal', default: { label: 'Conheça nossa atuação', url: '#atuacao' }, editableByClient: true },
  secondaryButton: { type: 'button', label: 'Botão secundário', default: { label: 'Entre em contato', url: '#contato' }, editableByClient: true },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function LawyerCaption({ lawyerName, lawyerRole, className }: { lawyerName: string; lawyerRole: string; className: string }) {
  return <div className={`z-10 max-w-[calc(100%-2rem)] border-l border-[var(--color-secondary)] bg-[var(--color-primary)]/85 px-3 py-2 sm:px-4 ${className}`}>
    <p className="break-words text-sm text-[var(--color-background)] sm:text-base" style={{ fontFamily: 'var(--font-heading)' }}>{lawyerName}</p>
    <p className="mt-1 break-words text-[0.55rem] uppercase leading-relaxed tracking-[0.14em] text-white/75">{lawyerRole}</p>
  </div>;
}

function HeroFront({ eyebrow, titleLead, titleAccent, subtitle, portraitImageId, portraitMobileImageId, portraitAlt, lawyerName, lawyerRole, primaryButton, secondaryButton, mediaUrls, mediaMeta }: Props) {
  return <section id="inicio" className={`${fullBleed} relative isolate min-h-[253.333vw] overflow-hidden bg-[var(--color-primary)] text-[var(--color-background)] md:min-h-[46.875rem]`}>
    {portraitImageId && <SectionImage mediaId={portraitImageId} mediaUrls={mediaUrls} mediaMeta={mediaMeta} alt={portraitAlt} loading="eager" sizes="100vw" className="absolute inset-0 z-0 hidden h-full w-full object-cover object-[center_42%] md:block" />}
    {portraitMobileImageId && <SectionImage mediaId={portraitMobileImageId} mediaUrls={mediaUrls} mediaMeta={mediaMeta} alt={portraitAlt} loading="eager" sizes="100vw" className="absolute inset-0 z-0 h-full w-full object-cover object-top md:hidden" />}
    <div className="relative z-10 mx-auto flex min-h-[inherit] w-full max-w-7xl flex-col justify-start px-5 py-10 sm:px-8 sm:py-12 md:w-[min(100%,80rem)] md:justify-center md:px-12 md:py-16">
      <div className="w-full max-w-[88%] sm:max-w-[72%] md:max-w-[46%]">
        <p className="flex items-center gap-3 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[var(--color-secondary)]"><span className="h-px w-8 bg-[var(--color-secondary)]" />{eyebrow}</p>
        <Reveal as="h1" className="mt-5 max-w-2xl text-[clamp(2.2rem,9.5vw,3.5rem)] font-normal leading-[1.02] tracking-[-0.04em] sm:mt-7 sm:text-6xl md:text-[3.25rem] lg:text-[4.4rem]" style={{ fontFamily: 'var(--font-heading)' }}>
          {titleLead}<br /><em className="mt-1 block font-normal text-[var(--color-secondary)]">{titleAccent}</em>
        </Reveal>
        <Reveal as="p" variant="fade" className="mt-5 max-w-xl whitespace-pre-wrap text-sm leading-6 text-white/75 sm:mt-7 sm:text-base sm:leading-8">{subtitle}</Reveal>
        <div className="mt-6 flex flex-col items-stretch gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center">
          <a href={primaryButton.url} className="inline-flex min-h-12 w-full items-center justify-center gap-3 bg-[var(--color-secondary)] px-4 text-[0.68rem] font-semibold uppercase tracking-[0.09em] text-[var(--color-primary)] transition-colors hover:brightness-110 motion-reduce:transition-none sm:w-fit sm:px-6 sm:text-xs sm:tracking-[0.1em]" style={{ borderRadius: 'var(--button-radius)' }}>{primaryButton.label}<ArrowRight size={15} /></a>
          <a href={secondaryButton.url} className="inline-flex min-h-12 w-full items-center justify-center gap-2 border border-white/30 px-4 text-[0.68rem] font-semibold uppercase tracking-[0.09em] text-white/90 transition-colors hover:border-[var(--color-secondary)] hover:text-[var(--color-secondary)] motion-reduce:transition-none sm:w-fit sm:text-xs sm:tracking-[0.1em]" style={{ borderRadius: 'var(--button-radius)' }}><span className="grid h-7 w-7 place-items-center rounded-full border border-[var(--color-secondary)]"><ArrowUpRight size={13} /></span>{secondaryButton.label}</a>
        </div>
      </div>
    </div>
    {portraitMobileImageId && <LawyerCaption lawyerName={lawyerName} lawyerRole={lawyerRole} className="absolute bottom-4 left-5 md:hidden" />}
    {portraitImageId && <LawyerCaption lawyerName={lawyerName} lawyerRole={lawyerRole} className="absolute bottom-6 right-8 hidden md:block lg:bottom-8 lg:right-12" />}
  </section>;
}

const definition = defineSection({ type: 'vasc-hero', label: 'Vasconcelos · Hero principal', schemaVersion: 2, slots, Component: HeroFront, clientCanHide: false });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
