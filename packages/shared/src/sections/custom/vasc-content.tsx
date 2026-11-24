import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { SectionImage } from '../section-image.js';
import { ArrowUpRight, fullBleed, SectionKicker } from '../vasconcelos-ui.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Conteúdos jurídicos', editableByClient: true, maxLength: 70 },
  title: { type: 'text', label: 'Título', default: 'Informação para decisões mais conscientes', editableByClient: true, maxLength: 140 },
  subtitle: { type: 'richText', label: 'Introdução', default: 'Materiais informativos para aproximar temas jurídicos do dia a dia.', editableByClient: true, maxLength: 360 },
  articles: { type: 'list', label: 'Artigos', itemLabel: 'Artigo', default: [
    { category: 'Direito Civil', title: 'O que observar antes de assinar um contrato?', summary: 'Pontos de atenção para compreender obrigações, prazos e responsabilidades em um contrato.', imageId: null, href: '#contato', ctaLabel: 'Leia mais' },
    { category: 'Direito Empresarial', title: 'Organização jurídica também faz parte do planejamento', summary: 'Como a revisão periódica de documentos pode apoiar decisões empresariais mais informadas.', imageId: null, href: '#contato', ctaLabel: 'Leia mais' },
    { category: 'Família e Sucessões', title: 'Documentos importantes em uma conversa jurídica', summary: 'Uma preparação inicial ajuda a tornar o atendimento mais claro e produtivo.', imageId: null, href: '#contato', ctaLabel: 'Leia mais' },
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div className="max-w-2xl"><SectionKicker>{eyebrow}</SectionKicker><h2 className="mt-4 font-serif text-3xl leading-tight text-[var(--color-primary)] sm:text-4xl">{title}</h2><p className="mt-4 text-sm leading-7 text-[var(--color-text-muted)]">{subtitle}</p></div>
        <p className="max-w-xs text-xs leading-5 text-[var(--color-text-muted)] sm:text-right">{disclaimer}</p></div>
      <div className="mt-8 grid gap-4 md:grid-cols-3 lg:mt-10">
        {articles.map((article) => <article key={article.id} className="group overflow-hidden border border-[var(--color-primary)]/10 bg-[var(--color-background)] shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="relative overflow-hidden bg-[var(--color-primary)]/10"><SectionImage mediaId={article.imageId} mediaUrls={mediaUrls} mediaMeta={mediaMeta} alt="" sizes="(max-width: 768px) 100vw, 33vw" className="aspect-[16/9] w-full object-cover transition duration-500 group-hover:scale-[1.03]" /><span className="absolute bottom-3 left-3 bg-[var(--color-background)] px-3 py-1.5 text-[0.55rem] font-semibold uppercase tracking-[0.13em] text-[var(--color-primary)]">{article.category}</span></div>
          <div className="p-5 sm:p-6"><h3 className="font-serif text-xl leading-snug text-[var(--color-primary)]">{article.title}</h3><p className="mt-3 min-h-14 text-xs leading-6 text-[var(--color-text-muted)]">{article.summary}</p><a href={article.href} className="mt-5 inline-flex items-center gap-2 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-[var(--color-primary)] hover:text-[var(--color-secondary)]">{article.ctaLabel}<ArrowUpRight size={14} /></a></div>
        </article>)}
      </div>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-content', label: 'Vasconcelos · Conteúdos', slots, Component: ContentFront, clientCanHide: true });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
