import { useState, type FormEvent } from 'react';
import {
  ArrowRight, ArrowUpRight, Building2, BriefcaseBusiness, ChevronDown, ClipboardCheck,
  Clock3, Landmark, Mail, MapPin, Menu, MessageCircle, Phone, Scale, SearchCheck,
  ShieldCheck, Target, UsersRound, X, type LucideIcon,
} from 'lucide-react';
import type { SectionFormData } from './types.js';

export const legalIconNames = ['scale', 'briefcase', 'users', 'building', 'landmark', 'clipboard', 'target', 'message', 'search', 'shield'] as const;
export type LegalIconName = typeof legalIconNames[number];

const icons: Record<LegalIconName, LucideIcon> = {
  scale: Scale, briefcase: BriefcaseBusiness, users: UsersRound, building: Building2, landmark: Landmark,
  clipboard: ClipboardCheck, target: Target, message: MessageCircle, search: SearchCheck, shield: ShieldCheck,
};

export function LegalIcon({ name, size = 22, className = '' }: { name: LegalIconName; size?: number; className?: string }) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" size={size} className={className} strokeWidth={1.5} />;
}

export const fullBleed = 'section-full-bleed';

export function Instagram({ size = 16 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
  </svg>;
}

export function SectionKicker({ children, light = false }: { children: string; light?: boolean }) {
  return <p className={`flex items-center gap-3 text-[0.65rem] font-semibold uppercase tracking-[0.24em] ${light ? 'text-[var(--color-secondary)]' : 'text-[var(--color-secondary)]'}`}>
    <span className="h-px w-7 bg-[var(--color-secondary)]" />{children}
  </p>;
}

export function LegalContactForm({ form, consentText, submitLabel, sendingLabel, unavailableMessage, sendErrorMessage }: {
  form?: SectionFormData; consentText: string; submitLabel: string; sendingLabel: string; unavailableMessage: string; sendErrorMessage: string;
}) {
  const [message, setMessage] = useState(''); const [sending, setSending] = useState(false); const [done, setDone] = useState(false);
  if (!form) return <p className="rounded-lg border border-[var(--color-secondary)]/30 p-4 text-sm text-[var(--color-text-muted)]">{unavailableMessage}</p>;
  const activeForm = form;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const element = event.currentTarget; const values = new FormData(element); setSending(true); setDone(false); setMessage('');
    const fields = Object.fromEntries(activeForm.fields.map((field) => [field.name, String(values.get(field.name) ?? '')]));
    try {
      const response = await fetch(`/api/public/forms/${activeForm.id}/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields, consent: values.get('consent') === 'on', consentText, website: String(values.get('website') ?? '') }) });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível enviar sua mensagem.');
      setMessage(result.message || activeForm.successMessage); setDone(true); element.reset();
    } catch (error) { setMessage(error instanceof Error ? error.message : sendErrorMessage); }
    finally { setSending(false); }
  }
  return <form onSubmit={submit} className="space-y-3 text-left" aria-label={activeForm.name}>
    <div className="grid gap-3 sm:grid-cols-2">
      {activeForm.fields.map((field) => <label key={field.name} className={`block ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
        <span className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">{field.label}{field.required ? ' *' : ''}</span>
        {field.type === 'textarea'
          ? <textarea className="min-h-28 w-full rounded-md border border-[var(--color-text)]/10 bg-white/70 px-3 py-2.5 text-sm outline-none transition focus:border-[var(--color-secondary)]" name={field.name} maxLength={field.maxLength} required={field.required} />
          : <input className="w-full rounded-md border border-[var(--color-text)]/10 bg-white/70 px-3 py-2.5 text-sm outline-none transition focus:border-[var(--color-secondary)]" type={field.type === 'tel' ? 'tel' : field.type} name={field.name} maxLength={field.maxLength} required={field.required} />}
      </label>)}
    </div>
    <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden"><label>Não preencha<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <label className="flex items-start gap-2 text-xs leading-relaxed text-[var(--color-text-muted)]"><input className="mt-0.5 accent-[var(--color-primary)]" type="checkbox" name="consent" required /><span>{consentText}</span></label>
    {message && <p role={done ? 'status' : 'alert'} className="text-sm">{message}</p>}
    <button type="submit" disabled={sending} className="inline-flex min-h-11 items-center gap-3 px-5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-background)] transition hover:opacity-90 disabled:opacity-60" style={{ backgroundColor: 'var(--color-secondary)', borderRadius: 'var(--button-radius)' }}>
      {sending ? sendingLabel : submitLabel} <ArrowRight size={15} />
    </button>
  </form>;
}

export { ArrowRight, ArrowUpRight, ChevronDown, Clock3, Mail, MapPin, Menu, MessageCircle, Phone, X };
