import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { ArrowUpRight, Instagram, fullBleed } from '../vasconcelos-ui.js';
import { Reveal } from '../reveal.js';

const slots = {
  brand: { type: 'text', label: 'Marca', default: 'VASCONCELOS', editableByClient: true, maxLength: 50 },
  descriptor: { type: 'text', label: 'Assinatura da marca', default: 'ADVOCACIA', editableByClient: true, maxLength: 50 },
  summary: { type: 'richText', label: 'Apresentação do escritório', default: 'Orientação jurídica responsável, com estratégia, clareza e proximidade.', editableByClient: true, maxLength: 300 },
  navLinks: { type: 'list', label: 'Links de navegação', itemLabel: 'Link', default: [
    { label: 'Início', href: '#inicio' }, { label: 'Sobre', href: '#sobre' }, { label: 'Áreas de atuação', href: '#atuacao' }, { label: 'Contato', href: '#contato' },
  ], min: 2, max: 8, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true, editableByClient: true,
  item: { label: { type: 'text', label: 'Texto', default: 'Link', editableByClient: true, maxLength: 50 }, href: { type: 'link', label: 'Destino', default: '#inicio', editableByClient: true } } },
  areas: { type: 'list', label: 'Áreas de atuação', itemLabel: 'Área', default: [
    { label: 'Direito Civil', href: '#atuacao' }, { label: 'Direito Empresarial', href: '#atuacao' }, { label: 'Família e Sucessões', href: '#atuacao' },
  ], min: 2, max: 6, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true, editableByClient: true,
  item: { label: { type: 'text', label: 'Nome da área', default: 'Área jurídica', editableByClient: true, maxLength: 60 }, href: { type: 'link', label: 'Destino', default: '#atuacao', editableByClient: true } } },
  email: { type: 'text', label: 'E-mail', default: 'E-mail a configurar', editableByClient: true, maxLength: 150 },
  phone: { type: 'text', label: 'Telefone', default: 'Telefone a configurar', editableByClient: true, maxLength: 60 },
  socialLink: { type: 'link', label: 'Link do Instagram', default: '', editableByClient: true, help: 'Deixe vazio até configurar o perfil oficial.' },
  socialLabel: { type: 'text', label: 'Texto do Instagram', default: 'Instagram', editableByClient: true, maxLength: 40 },
  privacyLabel: { type: 'text', label: 'Link de privacidade', default: 'Política de privacidade', editableByClient: true, maxLength: 60 },
  privacyHref: { type: 'link', label: 'Destino da política', default: '#aviso-legal', editableByClient: true },
  navHeading: { type: 'text', label: 'Título dos links de navegação', default: 'Navegação', editableByClient: true, maxLength: 50 },
  areasHeading: { type: 'text', label: 'Título das áreas', default: 'Áreas de atuação', editableByClient: true, maxLength: 60 },
  contactHeading: { type: 'text', label: 'Título dos contatos', default: 'Contato', editableByClient: true, maxLength: 50 },
  noticeHeading: { type: 'text', label: 'Título do aviso', default: 'Aviso institucional', editableByClient: true, maxLength: 60 },
  footerTagline: { type: 'text', label: 'Assinatura final', default: 'Advocacia · Ética · Transparência', editableByClient: true, maxLength: 100 },
  disclaimer: { type: 'richText', label: 'Aviso institucional', default: 'O conteúdo deste site é informativo e não constitui orientação jurídica para um caso concreto. A análise e as medidas cabíveis dependem das circunstâncias de cada situação.', editableByClient: true, maxLength: 500 },
  copyright: { type: 'text', label: 'Créditos e copyright', default: '© Vasconcelos Advocacia. Todos os direitos reservados.', editableByClient: true, maxLength: 120 },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function FooterFront({ brand, descriptor, summary, navLinks, areas, email, phone, socialLink, socialLabel, privacyLabel, privacyHref, navHeading, areasHeading, contactHeading, noticeHeading, footerTagline, disclaimer, copyright }: Props) {
  return <footer className={`${fullBleed} bg-[var(--color-primary)] text-[var(--color-background)]`}>
    <div className="mx-auto max-w-7xl px-5 pb-6 pt-12 sm:px-8 sm:pt-16 lg:px-12">
      <Reveal variant="stagger" className="grid gap-9 border-b border-white/15 pb-10 md:grid-cols-2 lg:grid-cols-[1.25fr_.8fr_.8fr_1fr] lg:gap-10">
        <div><a href="#inicio" className="inline-block leading-none"><span className="block font-[var(--font-heading)] text-2xl tracking-[0.12em] text-[var(--color-secondary)]">{brand}</span><span className="mt-1.5 block text-[0.6rem] tracking-[0.3em] text-white/60">{descriptor}</span></a><p className="mt-5 max-w-xs text-xs leading-6 text-white/65">{summary}</p>
          {socialLink && <a href={socialLink} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-xs text-[var(--color-secondary)]"><Instagram size={15} />{socialLabel}<ArrowUpRight size={13} /></a>}
        </div>
        <div><h2 className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[var(--color-secondary)]">{navHeading}</h2><ul className="mt-4 space-y-3">{navLinks.map((link) => <li key={link.id}><a href={link.href} className="text-xs text-white/70 motion-reduce:transition-none transition hover:text-[var(--color-secondary)]">{link.label}</a></li>)}</ul></div>
        <div><h2 className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[var(--color-secondary)]">{areasHeading}</h2><ul className="mt-4 space-y-3">{areas.map((area) => <li key={area.id}><a href={area.href} className="text-xs text-white/70 motion-reduce:transition-none transition hover:text-[var(--color-secondary)]">{area.label}</a></li>)}</ul></div>
        <div><h2 className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[var(--color-secondary)]">{contactHeading}</h2><p className="mt-4 break-words text-xs text-white/70">{email}</p><p className="mt-2 text-xs text-white/70">{phone}</p><a href={privacyHref} className="mt-5 inline-block text-xs text-[var(--color-secondary)] underline underline-offset-4">{privacyLabel}</a></div>
      </Reveal>
      <Reveal id="aviso-legal" className="grid gap-3 border-b border-white/15 py-5 md:grid-cols-[auto_1fr] md:gap-6"><span className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-[var(--color-secondary)]">{noticeHeading}</span><p className="max-w-4xl text-[0.65rem] leading-5 text-white/55">{disclaimer}</p></Reveal>
      <div className="flex flex-col gap-2 pt-5 text-[0.58rem] uppercase tracking-[0.08em] text-white/45 sm:flex-row sm:items-center sm:justify-between"><span>{copyright}</span><span>{footerTagline}</span></div>
    </div>
  </footer>;
}

const definition = defineSection({ type: 'vasc-footer', label: 'Vasconcelos · Rodapé', schemaVersion: 2, slots, Component: FooterFront, clientCanHide: false });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
