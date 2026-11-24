import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { ArrowUpRight, Clock3, LegalContactForm, Mail, MapPin, Phone, fullBleed, SectionKicker } from '../vasconcelos-ui.js';

const slots = {
  eyebrow: { type: 'text', label: 'Chamada superior', default: 'Contato', editableByClient: true, maxLength: 70 },
  title: { type: 'text', label: 'Título', default: 'Vamos conversar sobre sua necessidade jurídica?', editableByClient: true, maxLength: 150 },
  subtitle: { type: 'richText', label: 'Introdução', default: 'Conte brevemente o que você precisa. A equipe retornará para entender como pode orientar você.', editableByClient: true, maxLength: 400 },
  contactEmail: { type: 'text', label: 'E-mail do escritório', default: 'E-mail a configurar', editableByClient: true, maxLength: 150 },
  contactPhone: { type: 'text', label: 'Telefone do escritório', default: 'Telefone a configurar', editableByClient: true, maxLength: 60 },
  address: { type: 'text', label: 'Endereço do escritório', default: 'Endereço fictício — substituir antes da divulgação', editableByClient: true, maxLength: 180 },
  hours: { type: 'text', label: 'Horário de atendimento', default: 'Atendimento com horário agendado', editableByClient: true, maxLength: 120 },
  whatsappButton: { type: 'button', label: 'Botão de WhatsApp', default: { label: 'Solicitar contato via WhatsApp', url: '#contato' }, editableByClient: true, help: 'Substitua o link pelo endereço wa.me do escritório quando o número estiver configurado.' },
  formTitle: { type: 'text', label: 'Título do formulário', default: 'Envie uma mensagem', editableByClient: true, maxLength: 100 },
  formNote: { type: 'text', label: 'Nota do formulário', default: 'As informações serão utilizadas para retorno deste contato.', editableByClient: true, maxLength: 180 },
  consentText: { type: 'richText', label: 'Texto de consentimento', default: 'Autorizo o uso dos dados enviados para retorno deste contato.', editableByClient: true, maxLength: 250 },
  submitLabel: { type: 'text', label: 'Texto do botão de envio', default: 'Enviar mensagem', editableByClient: true, maxLength: 50 },
  sendingLabel: { type: 'text', label: 'Texto durante envio', default: 'Enviando...', editableByClient: true, maxLength: 50 },
  unavailableMessage: { type: 'text', label: 'Aviso quando formulário não configurado', default: 'Formulário aguardando configuração no painel.', editableByClient: true, maxLength: 180 },
  sendErrorMessage: { type: 'text', label: 'Mensagem de falha no envio', default: 'Não foi possível enviar sua mensagem. Tente novamente.', editableByClient: true, maxLength: 180 },
  detailsTitle: { type: 'text', label: 'Título dos dados de contato', default: 'Informações do escritório', editableByClient: true, maxLength: 100 },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function ContactFront({ eyebrow, title, subtitle, contactEmail, contactPhone, address, hours, whatsappButton, formTitle, formNote, consentText, submitLabel, sendingLabel, unavailableMessage, sendErrorMessage, detailsTitle, contactForm }: Props) {
  return <section id="contato" className={`${fullBleed} overflow-hidden rounded-t-[1.5rem] bg-[var(--color-surface)] py-14 sm:rounded-t-[2rem] sm:py-20`}>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.16]" style={{ backgroundImage: 'repeating-radial-gradient(ellipse at 15% 35%, transparent 0 18px, var(--color-secondary) 19px 20px, transparent 21px 36px)' }} />
    <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-3xl text-center"><SectionKicker>{eyebrow}</SectionKicker><h2 className="mt-4 font-serif text-3xl leading-tight text-[var(--color-primary)] sm:text-4xl lg:text-5xl">{title}</h2><p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[var(--color-text-muted)]">{subtitle}</p></div>
      <div className="mx-auto mt-9 grid max-w-6xl gap-0 overflow-hidden rounded-lg bg-[var(--color-background)] shadow-md lg:mt-12 lg:grid-cols-[1.1fr_.9fr]">
        <div className="p-5 sm:p-8 lg:p-10"><h3 className="font-serif text-2xl text-[var(--color-primary)]">{formTitle}</h3><p className="mt-2 text-xs text-[var(--color-text-muted)]">{formNote}</p><div className="mt-6"><LegalContactForm form={contactForm} consentText={consentText} submitLabel={submitLabel} sendingLabel={sendingLabel} unavailableMessage={unavailableMessage} sendErrorMessage={sendErrorMessage} /></div></div>
        <aside className="border-t border-[var(--color-secondary)]/20 bg-[var(--color-primary)] p-5 text-[var(--color-background)] sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
          <h3 className="font-serif text-2xl">{detailsTitle}</h3>
          <ul className="mt-7 space-y-5 text-sm">
            <li className="flex gap-3"><span className="text-[var(--color-secondary)]"><Phone size={17} /></span><span>{contactPhone}</span></li>
            <li className="flex gap-3"><span className="text-[var(--color-secondary)]"><Mail size={17} /></span><span>{contactEmail}</span></li>
            <li className="flex gap-3"><span className="text-[var(--color-secondary)]"><MapPin size={17} /></span><span>{address}</span></li>
            <li className="flex gap-3"><span className="text-[var(--color-secondary)]"><Clock3 size={17} /></span><span>{hours}</span></li>
          </ul>
          <a href={whatsappButton.url} className="mt-8 inline-flex min-h-11 items-center gap-3 border border-[var(--color-secondary)] px-4 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--color-secondary)] transition hover:bg-[var(--color-secondary)] hover:text-[var(--color-primary)]" style={{ borderRadius: 'var(--button-radius)' }}>{whatsappButton.label}<ArrowUpRight size={15} /></a>
        </aside>
      </div>
    </div>
  </section>;
}

const definition = defineSection({ type: 'vasc-contact', label: 'Vasconcelos · Contato', schemaVersion: 2, slots, Component: ContactFront, clientCanHide: false });
export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
