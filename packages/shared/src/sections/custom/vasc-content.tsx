import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { SectionImage } from '../section-image.js';
import { ArrowUpRight, fullBleed, SectionKicker } from '../vasconcelos-ui.js';
import { Reveal } from '../reveal.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Conteúdos jurídicos', editableByClient: true, maxLength: 70 },
  title: { type: 'text', label: 'Título', default: 'Leituras sobre temas jurídicos', editableByClient: true, maxLength: 140 },
  subtitle: { type: 'richText', label: 'Introdução', default: 'Textos informativos sobre contratos, relações empresariais e documentos.', editableByClient: true, maxLength: 360 },
  articles: { type: 'list', label: 'Artigos', itemLabel: 'Artigo', default: [
    { category: 'Direito Civil', title: 'Contratos: pontos para analisar', summary: 'Cláusulas, prazos e obrigações ajudam a contextualizar a relação descrita em um contrato.', imageId: null, href: '#contato', ctaLabel: 'Converse sobre o tema' },
    { category: 'Direito Empresarial', title: 'Relações jurídicas na atividade empresarial', summary: 'Contratos e documentos podem ser analisados conforme a atividade e a situação apresentada.', imageId: null, href: '#contato', ctaLabel: 'Converse sobre o tema' },
    { category: 'Família e Sucessões', title: 'Organização de informações e documentos', summary: 'A documentação relevante varia de acordo com o assunto e as circunstâncias de cada caso.', imageId: null, href: '#contato', ctaLabel: 'Converse sobre o tema' },
  ], min: 2, max: 6, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true, editableByClient: true,
  item: {
    category: { type: 'text', label: 'Categoria', default: 'Conteúdo', editableByClient: true, maxLength: 50 },
    title: { type: 'text', label: 'Título do artigo', default: 'Título do artigo', editableByClient: true, minLength: 1, maxLength: 120 },
    summary: { type: 'richText', label: 'Resumo', default: 'Resumo informativo do conteúdo.', editableByClient: true, maxLength: 240 },
    imageId: { type: 'image', label: 'Imagem de capa', default: null, editableByClient: true },
    href: { type: 'link', label: 'Link do artigo', default: '#contato', editableByClient: true },
    ctaLabel: { type: 'text', label: 'Texto do botão', default: 'Leia mais', editableByClient: true, maxLength: 40 },
  } },
  disclaimer: { type: 'text', label: 'Aviso informativo', default: 'Conteúdo de caráter informativo. A análise jurídica depende das circunstâncias de cada caso.', editableByClient: true, maxLength: 220 },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function ContentFront({ eyebrow, title, subtitle, articles, disclaimer, mediaUrls, mediaMeta }: Props) {
  return <section id="conteudos" className={`${fullBleed} bg-[var(--color-surface)] py-16 sm:py-20`}>
    <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8"><div className="max-w-2xl"><SectionKicker>{eyebrow}</SectionKicker><Reveal as="h2" className="mt-5 text-3xl leading-[1.12] tracking-[-0.025em] text-[var(--color-primary)] sm:text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>{title}</Reveal><Reveal as="p" variant="fade" className="mt-5 max-w-xl text-sm leading-7 text-[var(--color-text-muted)] sm:leading-8">{subtitle}</Reveal></div>
        <p className="max-w-xs text-xs leading-5 text-[var(--color-text-muted)] sm:text-right">{disclaimer}</p></div>
      <Reveal variant="stagger" className="mt-10 grid gap-5 sm:mt-12 md:grid-cols-3 md:gap-4 lg:mt-14">
        {articles.map((article) => <article key={article.id} className="group overflow-hidden border border-[var(--color-primary)]/10 bg-[var(--color-background)] shadow-sm transition-shadow duration-300 motion-reduce:transition-none hover:shadow-md">
          <div className="relative isolate min-h-32 overflow-hidden bg-[var(--color-primary)]/10"><SectionImage mediaId={article.imageId} mediaUrls={mediaUrls} mediaMeta={mediaMeta} alt="" sizes="(max-width: 768px) 100vw, 33vw" className="aspect-[16/9] w-full object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.02]" /><span className="absolute bottom-2 left-2 right-2 z-10 block w-fit max-w-[calc(100%-1rem)] whitespace-normal break-words bg-[var(--color-background)] px-3 py-2 text-[0.62rem] font-semibold uppercase leading-snug tracking-[0.08em] text-[var(--color-primary)] sm:bottom-3 sm:left-3 sm:right-3 sm:px-3 sm:py-1.5 sm:text-[0.65rem]">{article.category}</span></div>
          <div className="p-5 sm:p-6"><h3 className="text-xl leading-snug text-[var(--color-primary)]" style={{ fontFamily: 'var(--font-heading)' }}>{article.title}</h3><p className="mt-3 min-h-14 text-xs leading-6 text-[var(--color-text-muted)] sm:leading-7">{article.summary}</p><a href={article.href} className="mt-5 inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-[var(--color-primary)] transition-colors hover:text-[var(--color-secondary)] motion-reduce:transition-none">{article.ctaLabel}<ArrowUpRight size={14} /></a></div>
        </article>)}
      </Reveal>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-content', label: 'Vasconcelos · Conteúdos', slots, Component: ContentFront, clientCanHide: true });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
