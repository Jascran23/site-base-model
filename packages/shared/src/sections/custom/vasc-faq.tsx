import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { ChevronDown, fullBleed, SectionKicker } from '../vasconcelos-ui.js';
import { Reveal } from '../reveal.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Dúvidas frequentes', editableByClient: true, maxLength: 70 },
  title: { type: 'text', label: 'Título', default: 'O que você gostaria de saber?', editableByClient: true, maxLength: 120 },
  items: { type: 'list', label: 'Perguntas e respostas', itemLabel: 'Pergunta', default: [
    { question: 'Como funciona o primeiro atendimento?', answer: 'A conversa inicial busca compreender sua necessidade, reunir informações relevantes e explicar os próximos passos possíveis.' },
    { question: 'Quais documentos devo levar?', answer: 'Se possível, reúna documentos relacionados ao assunto, contratos, comunicações e prazos. A lista pode variar conforme cada situação.' },
    { question: 'Como são definidos os honorários?', answer: 'Os valores e condições são apresentados com transparência após a compreensão do serviço necessário e antes de sua contratação.' },
    { question: 'Como acompanho o andamento do meu caso?', answer: 'A forma de comunicação e atualização é alinhada no início do atendimento, respeitando as particularidades da demanda.' },
  ], min: 3, max: 8, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true, editableByClient: true,
  item: {
    question: { type: 'text', label: 'Pergunta', default: 'Nova pergunta', editableByClient: true, minLength: 1, maxLength: 160 },
    answer: { type: 'richText', label: 'Resposta', default: 'Escreva uma resposta objetiva e informativa.', editableByClient: true, maxLength: 500 },
  } },
  closing: { type: 'text', label: 'Texto de encerramento', default: 'Ainda tem dúvidas? Estamos à disposição para ouvir você.', editableByClient: true, maxLength: 150 },
  button: { type: 'button', label: 'Botão de contato', default: { label: 'Fale com o escritório', url: '#contato' }, editableByClient: true },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function FaqFront({ eyebrow, title, items, closing, button }: Props) {
  return <section id="faq" className={`${fullBleed} bg-[var(--color-background)] py-16 sm:py-20`}>
    <div className="mx-auto grid max-w-7xl gap-9 px-5 sm:px-8 lg:grid-cols-[.75fr_1.25fr] lg:gap-16 lg:px-12">
      <div><SectionKicker>{eyebrow}</SectionKicker><Reveal as="h2" className="mt-4 font-[var(--font-heading)] text-3xl leading-tight text-[var(--color-primary)] sm:text-4xl">{title}</Reveal><Reveal as="p" variant="fade" className="mt-5 text-sm leading-7 text-[var(--color-text-muted)]">{closing}</Reveal><a href={button.url} className="mt-6 inline-flex items-center gap-2 border-b border-[var(--color-secondary)] pb-2 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--color-primary)]">{button.label}<ChevronDown className="-rotate-90" size={14} /></a></div>
      <Reveal variant="stagger" className="divide-y divide-[var(--color-primary)]/10 border-y border-[var(--color-primary)]/10">
        {items.map((item, index) => <details key={item.id} open={index === 0} className="group py-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-4 font-[var(--font-heading)] text-base text-[var(--color-primary)] marker:hidden sm:py-5 sm:text-lg">{item.question}<span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--color-secondary)]/50 text-[var(--color-secondary)] motion-reduce:transition-none transition group-open:rotate-180"><ChevronDown size={16} /></span></summary>
          <p className="max-w-2xl pb-5 pr-12 text-xs leading-6 text-[var(--color-text-muted)]">{item.answer}</p>
        </details>)}
      </Reveal>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-faq', label: 'Vasconcelos · Perguntas frequentes', slots, Component: FaqFront, clientCanHide: true });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
