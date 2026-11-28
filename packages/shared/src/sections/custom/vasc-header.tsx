import { useState } from 'react';
import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { ArrowRight, Menu, X, fullBleed } from '../vasconcelos-ui.js';

const slots = {
  brand: { type: 'text', label: 'Marca', default: 'VASCONCELOS', editableByClient: true, maxLength: 50 },
  descriptor: { type: 'text', label: 'Assinatura da marca', default: 'ADVOCACIA', editableByClient: true, maxLength: 50 },
  links: { type: 'list', label: 'Navegação', itemLabel: 'Link', default: [
    { label: 'Início', href: '#inicio' }, { label: 'Sobre', href: '#sobre' }, { label: 'Áreas de atuação', href: '#atuacao' },
    { label: 'Diferenciais', href: '#diferenciais' }, { label: 'Conteúdos', href: '#conteudos' }, { label: 'Contato', href: '#contato' },
  ], min: 3, max: 8, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true, editableByClient: true,
  item: {
    label: { type: 'text', label: 'Texto', default: 'Nova página', editableByClient: true, minLength: 1, maxLength: 50 },
    href: { type: 'link', label: 'Destino', default: '#contato', editableByClient: true },
  } },
  callToAction: { type: 'button', label: 'Botão de destaque', default: { label: 'Agendar atendimento', url: '#contato' }, editableByClient: true },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function HeaderFront({ brand, descriptor, links, callToAction }: Props) {
  const [open, setOpen] = useState(false);
  return <header className={`${fullBleed} sticky top-0 z-40 border-b border-white/10 bg-[var(--color-primary)] text-[var(--color-background)] shadow-md`}>
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-3.5 sm:px-8 lg:px-12">
      <a href="#inicio" className="shrink-0 leading-none" aria-label={`${brand} ${descriptor}`}>
        <span className="block font-[var(--font-heading)] text-lg tracking-[0.12em] text-[var(--color-secondary)] sm:text-xl">{brand}</span>
        <span className="mt-1 block text-[0.55rem] tracking-[0.28em] text-white/65">{descriptor}</span>
      </a>
      <nav aria-label="Navegação principal" className="hidden items-center gap-5 lg:flex xl:gap-7">
        {links.map((link) => <a key={link.id} href={link.href} className="text-[0.62rem] font-medium uppercase tracking-[0.13em] text-white/75 motion-reduce:transition-none transition hover:text-[var(--color-secondary)]">{link.label}</a>)}
      </nav>
      <a href={callToAction.url} className="hidden items-center gap-2 border border-[var(--color-secondary)] px-4 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-[var(--color-secondary)] motion-reduce:transition-none transition hover:bg-[var(--color-secondary)] hover:text-[var(--color-primary)] lg:inline-flex" style={{ borderRadius: 'var(--button-radius)' }}>
        {callToAction.label}<ArrowRight size={13} />
      </a>
      <button type="button" aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open} onClick={() => setOpen((value) => !value)} className="inline-flex rounded border border-white/20 p-2 text-[var(--color-secondary)] lg:hidden">
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
    </div>
    {open && <nav aria-label="Navegação móvel" className="absolute inset-x-0 top-full border-t border-white/10 bg-[var(--color-primary)] px-5 py-4 shadow-lg lg:hidden">
      <div className="mx-auto grid max-w-7xl gap-1 sm:px-3">{links.map((link) => <a key={link.id} href={link.href} onClick={() => setOpen(false)} className="py-3 text-xs uppercase tracking-[0.14em] text-white/80">{link.label}</a>)}
        <a href={callToAction.url} onClick={() => setOpen(false)} className="mt-2 inline-flex items-center justify-center gap-2 bg-[var(--color-secondary)] px-4 py-3 text-xs font-semibold uppercase tracking-widest text-[var(--color-primary)]">{callToAction.label}<ArrowRight size={14} /></a>
      </div>
    </nav>}
  </header>;
}

const definition = defineSection({ type: 'vasc-header', label: 'Vasconcelos · Cabeçalho', slots, Component: HeaderFront, clientCanHide: false });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
