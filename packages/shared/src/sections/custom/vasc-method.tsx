import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { fullBleed, SectionKicker } from '../vasconcelos-ui.js';
import { Reveal } from '../reveal.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Como trabalhamos', editableByClient: true, maxLength: 70 },
  title: { type: 'text', label: 'Título', default: 'Um caminho claro, etapa por etapa', editableByClient: true, maxLength: 130 },
  subtitle: { type: 'richText', label: 'Introdução', default: 'Acompanhamento próximo e comunicação transparente do primeiro contato à condução jurídica.', editableByClient: true, maxLength: 360 },
  steps: { type: 'list', label: 'Etapas', itemLabel: 'Etapa', default: [
    { title: 'Primeiro contato', description: 'Entendemos sua necessidade e ouvimos o contexto.' },
    { title: 'Análise do caso', description: 'Organizamos as informações e avaliamos os aspectos jurídicos.' },
    { title: 'Definição da estratégia', description: 'Apresentamos caminhos possíveis e alinhamos os próximos passos.' },
    { title: 'Acompanhamento jurídico', description: 'Mantemos você informado sobre a condução da demanda.' },
  ], min: 4, max: 4, clientCanAdd: false, clientCanRemove: false, clientCanReorder: true, editableByClient: true,
  item: {
    title: { type: 'text', label: 'Título da etapa', default: 'Nova etapa', editableByClient: true, minLength: 1, maxLength: 70 },
    description: { type: 'richText', label: 'Descrição', default: 'Descreva esta etapa.', editableByClient: true, maxLength: 180 },
  } },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function MethodFront({ eyebrow, title, subtitle, steps }: Props) {
  return <section id="metodologia" className={`${fullBleed} bg-[var(--color-background)] py-16 sm:py-20`}>
    <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-2xl text-center"><SectionKicker>{eyebrow}</SectionKicker><Reveal as="h2" className="mt-4 font-[var(--font-heading)] text-3xl leading-tight text-[var(--color-primary)] sm:text-4xl">{title}</Reveal><Reveal as="p" variant="fade" className="mt-4 text-sm leading-7 text-[var(--color-text-muted)]">{subtitle}</Reveal></div>
      <Reveal variant="stagger" className="relative mt-10 grid gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4 lg:gap-0">
        <div aria-hidden="true" className="absolute left-[12%] right-[12%] top-7 hidden h-px bg-[var(--color-secondary)]/40 lg:block" />
        {steps.map((step, index) => <article key={step.id} className="relative text-center lg:px-5">
          <div className="relative z-10 mx-auto grid h-14 w-14 place-items-center rounded-full border border-[var(--color-secondary)] bg-[var(--color-background)] font-[var(--font-heading)] text-lg text-[var(--color-secondary)] shadow-sm">0{index + 1}</div>
          <h3 className="mt-5 font-[var(--font-heading)] text-lg text-[var(--color-primary)]">{step.title}</h3><p className="mx-auto mt-2 max-w-xs text-xs leading-6 text-[var(--color-text-muted)]">{step.description}</p>
        </article>)}
      </Reveal>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-method', label: 'Vasconcelos · Metodologia', slots, Component: MethodFront, clientCanHide: true });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
