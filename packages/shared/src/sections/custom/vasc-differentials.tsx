import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { LegalIcon, fullBleed, legalIconNames, SectionKicker } from '../vasconcelos-ui.js';
import { Reveal } from '../reveal.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Nosso compromisso', editableByClient: true, maxLength: 70 },
  title: { type: 'text', label: 'Título', default: 'Como o escritório conduz cada atendimento', editableByClient: true, maxLength: 140 },
  subtitle: { type: 'richText', label: 'Introdução', default: 'A análise considera as informações e os documentos apresentados em cada situação.', editableByClient: true, maxLength: 400 },
  items: { type: 'list', label: 'Diferenciais', itemLabel: 'Diferencial', default: [
    { icon: 'users', title: 'Atendimento personalizado', description: 'Escuta e orientação alinhadas ao contexto de cada cliente.' },
    { icon: 'search', title: 'Análise criteriosa', description: 'Avaliação responsável das informações e dos caminhos possíveis.' },
    { icon: 'message', title: 'Comunicação transparente', description: 'Explicações diretas, sem complicar o que precisa ser compreendido.' },
    { icon: 'target', title: 'Estratégia adequada', description: 'Planejamento jurídico construído de acordo com cada demanda.' },
  ], min: 3, max: 6, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true, editableByClient: true,
  item: {
    icon: { type: 'select', label: 'Ícone', default: 'users', options: legalIconNames, editableByClient: true },
    title: { type: 'text', label: 'Título', default: 'Novo diferencial', editableByClient: true, minLength: 1, maxLength: 70 },
    description: { type: 'richText', label: 'Descrição', default: 'Explique este compromisso de atendimento.', editableByClient: true, maxLength: 200 },
  } },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function DifferentialsFront({ eyebrow, title, subtitle, items }: Props) {
  return <section id="diferenciais" className={`${fullBleed} bg-[var(--color-primary)] py-16 text-[var(--color-background)] sm:py-20`}>
    <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-2xl text-center"><SectionKicker light>{eyebrow}</SectionKicker><Reveal as="h2" className="mt-5 text-3xl leading-[1.12] sm:text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>{title}</Reveal><Reveal as="p" variant="fade" className="mt-5 text-sm leading-7 text-white/70 sm:leading-8">{subtitle}</Reveal></div>
      <Reveal variant="stagger" className="mt-11 grid gap-0 sm:mt-14 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
        {items.map((item, index) => <article key={item.id} className={`flex gap-4 border-white/15 py-5 ${index < items.length - 1 ? 'border-b lg:border-b-0 lg:border-r' : ''} sm:px-5 lg:flex-col lg:px-7 lg:py-3`}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--color-secondary)]/70 text-[var(--color-secondary)]"><LegalIcon name={item.icon} size={20} /></span>
          <div><h3 className="font-[var(--font-heading)] text-lg">{item.title}</h3><p className="mt-2 text-xs leading-6 text-white/65">{item.description}</p></div>
        </article>)}
      </Reveal>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-differentials', label: 'Vasconcelos · Diferenciais', slots, Component: DifferentialsFront, clientCanHide: true });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
