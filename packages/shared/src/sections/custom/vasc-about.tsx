import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { SectionImage } from '../section-image.js';
import { ArrowUpRight, fullBleed, SectionKicker } from '../vasconcelos-ui.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Sobre o escritório', editableByClient: true, maxLength: 70 },
  title: { type: 'text', label: 'Título', default: 'Conhecimento jurídico.', editableByClient: true, maxLength: 120 },
  accentTitle: { type: 'text', label: 'Complemento em destaque', default: 'Visão estratégica. Compromisso com você.', editableByClient: true, maxLength: 150 },
  body: { type: 'richText', label: 'Apresentação', default: 'O Dr. Gabriel Vasconcelos é advogado e consultor jurídico. Seu trabalho combina análise criteriosa, comunicação clara e atenção às particularidades de cada pessoa e negócio.\n\nCada demanda é conduzida com responsabilidade, ética e proximidade, desde a primeira conversa até o acompanhamento dos próximos passos.', editableByClient: true, maxLength: 1200 },
  imageId: { type: 'image', label: 'Fotografia em ambiente profissional', default: null, editableByClient: true },
  imageAlt: { type: 'text', label: 'Descrição da imagem', default: 'Imagem provisória do ambiente profissional; substituir por fotografia autorizada do advogado', editableByClient: true, maxLength: 180 },
  signature: { type: 'text', label: 'Assinatura', default: 'Gabriel Vasconcelos', editableByClient: true, maxLength: 100 },
  role: { type: 'text', label: 'Identificação profissional', default: 'Advogado e Consultor Jurídico', editableByClient: true, maxLength: 100 },
  principles: { type: 'list', label: 'Princípios de atuação', itemLabel: 'Princípio', default: [
    { title: 'Clareza estratégica', description: 'Orientações objetivas para compreender cenários e possibilidades.' },
    { title: 'Relação transparente', description: 'Comunicação acessível em cada etapa do atendimento.' },
    { title: 'Atendimento próximo', description: 'Escuta atenta às necessidades e ao contexto de cada cliente.' },
  ], min: 2, max: 4, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true, editableByClient: true,
  item: {
    title: { type: 'text', label: 'Título', default: 'Novo princípio', editableByClient: true, minLength: 1, maxLength: 60 },
    description: { type: 'richText', label: 'Descrição', default: 'Descreva este princípio.', editableByClient: true, maxLength: 180 },
  } },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function AboutFront({ eyebrow, title, accentTitle, body, imageId, imageAlt, signature, role, principles, mediaUrls, mediaMeta }: Props) {
  return <section id="sobre" className={`${fullBleed} bg-[var(--color-background)] py-16 sm:py-20 lg:py-24`}>
    <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[.95fr_1.05fr] lg:items-center lg:gap-16 lg:px-12">
      <div className="relative mx-auto w-full max-w-xl lg:mx-0">
        <div aria-hidden="true" className="absolute -bottom-3 -left-3 h-2/3 w-2/3 border-b border-l border-[var(--color-secondary)]" />
        <SectionImage mediaId={imageId} mediaUrls={mediaUrls} mediaMeta={mediaMeta} alt={imageAlt} sizes="(max-width: 768px) 92vw, 44vw" className="relative aspect-[4/3] w-full rounded-sm object-cover shadow-md" />
        <div className="absolute bottom-4 left-4 flex max-w-[calc(100%-2rem)] items-stretch bg-[#292929] text-white shadow-md sm:bottom-6 sm:left-6">
          <div className="min-w-0 px-4 py-2.5 sm:px-5"><p className="truncate font-serif text-sm italic text-white sm:text-base">{signature}</p><p className="mt-1 truncate text-[0.5rem] uppercase tracking-[0.16em] text-white/70">{role}</p></div>
          <span aria-hidden="true" className="w-2 shrink-0 -skew-x-12 bg-[var(--color-secondary)]" />
        </div>
      </div>
      <div>
        <SectionKicker>{eyebrow}</SectionKicker>
        <h2 className="mt-5 max-w-2xl font-serif text-3xl leading-tight tracking-[-0.025em] text-[var(--color-primary)] sm:text-4xl lg:text-[3.2rem]">{title}<br /><em className="font-normal text-[var(--color-secondary)]">{accentTitle}</em></h2>
        <p className="mt-6 whitespace-pre-line text-sm leading-7 text-[var(--color-text-muted)] sm:text-[0.95rem] sm:leading-8">{body}</p>
        <ul className="mt-7 divide-y divide-[var(--color-secondary)]/20 border-y border-[var(--color-secondary)]/20">
          {principles.map((principle) => <li key={principle.id} className="flex gap-4 py-4">
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--color-secondary)]/50 text-[var(--color-secondary)]"><ArrowUpRight size={16} /></span>
            <div><h3 className="font-serif text-base text-[var(--color-primary)]">{principle.title}</h3><p className="mt-1 text-xs leading-5 text-[var(--color-text-muted)]">{principle.description}</p></div>
          </li>)}
        </ul>
      </div>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-about', label: 'Vasconcelos · Sobre', slots, Component: AboutFront, clientCanHide: true });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
