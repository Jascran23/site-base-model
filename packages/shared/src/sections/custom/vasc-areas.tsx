import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { ArrowUpRight, LegalIcon, fullBleed, legalIconNames, SectionKicker } from '../vasconcelos-ui.js';
import { Reveal } from '../reveal.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Áreas de atuação', editableByClient: true, maxLength: 70 },
  title: { type: 'text', label: 'Título', default: 'Áreas de atuação', editableByClient: true, maxLength: 150 },
  subtitle: { type: 'richText', label: 'Introdução', default: 'Conheça os temas atendidos pelo escritório. O enquadramento depende dos fatos e documentos de cada situação.', editableByClient: true, maxLength: 400 },
  items: { type: 'list', label: 'Áreas', itemLabel: 'Área', default: [
    { icon: 'scale', title: 'Direito Civil', description: 'Orientação em contratos, responsabilidades, relações de consumo e questões patrimoniais.', href: '#contato' },
    { icon: 'briefcase', title: 'Direito Empresarial', description: 'Apoio jurídico para decisões, contratos e relações que fazem parte da atividade empresarial.', href: '#contato' },
    { icon: 'users', title: 'Direito do Trabalho', description: 'Atuação consultiva e contenciosa em relações individuais e empresariais de trabalho.', href: '#contato' },
    { icon: 'landmark', title: 'Família e Sucessões', description: 'Acompanhamento cuidadoso em questões familiares, patrimoniais e sucessórias.', href: '#contato' },
    { icon: 'building', title: 'Direito Imobiliário', description: 'Análise jurídica de contratos, negociações e relações ligadas a imóveis.', href: '#contato' },
    { icon: 'clipboard', title: 'Consultoria Jurídica', description: 'Orientação preventiva para avaliar riscos e apoiar decisões com mais clareza.', href: '#contato' },
  ], min: 4, max: 8, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true, editableByClient: true,
  item: {
    icon: { type: 'select', label: 'Ícone', default: 'scale', options: legalIconNames, editableByClient: true },
    title: { type: 'text', label: 'Nome da área', default: 'Nova área', editableByClient: true, minLength: 1, maxLength: 90 },
    description: { type: 'richText', label: 'Descrição', default: 'Explique como esta área atende às necessidades do cliente.', editableByClient: true, maxLength: 260 },
    href: { type: 'link', label: 'Link', default: '#contato', editableByClient: true },
  } },
  moreLabel: { type: 'text', label: 'Texto do link', default: 'Converse sobre seu caso', editableByClient: true, maxLength: 70 },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function AreasFront({ eyebrow, title, subtitle, items, moreLabel }: Props) {
  return <section id="atuacao" className={`${fullBleed} bg-[var(--color-surface)] py-16 sm:py-20`}>
    <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-2xl text-center"><SectionKicker>{eyebrow}</SectionKicker><Reveal as="h2" className="mt-5 text-3xl leading-[1.12] tracking-[-0.025em] text-[var(--color-primary)] sm:text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>{title}</Reveal><Reveal as="p" variant="fade" className="mt-5 text-sm leading-7 text-[var(--color-text-muted)] sm:leading-8">{subtitle}</Reveal></div>
      <Reveal variant="stagger" className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-5">
        {items.map((item) => <article key={item.id} className="group flex min-h-52 flex-col border border-[var(--color-secondary)]/20 bg-[var(--color-background)] p-5 shadow-sm transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none hover:border-[var(--color-secondary)]/60 hover:shadow-md sm:p-6">
          <div className="grid h-11 w-11 place-items-center rounded-full border border-[var(--color-secondary)]/45 text-[var(--color-secondary)]"><LegalIcon name={item.icon} size={21} /></div>
          <h3 className="mt-5 text-lg text-[var(--color-primary)]" style={{ fontFamily: 'var(--font-heading)' }}>{item.title}</h3><p className="mt-2 flex-1 text-xs leading-6 text-[var(--color-text-muted)]">{item.description}</p>
          <a href={item.href} className="mt-4 inline-flex min-h-10 w-fit items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-[var(--color-primary)] transition-colors group-hover:text-[var(--color-secondary)] motion-reduce:transition-none">{moreLabel}<ArrowUpRight size={13} /></a>
        </article>)}
      </Reveal>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-areas', label: 'Vasconcelos · Áreas de atuação', slots, Component: AreasFront, clientCanHide: true });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
