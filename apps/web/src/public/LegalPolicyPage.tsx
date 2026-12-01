import { useEffect } from 'react';
import type { FormField, ThemeTokens } from '@cms/shared';
import { themeToCssVars } from '@cms/shared';
import type { CSSProperties } from 'react';
import { CookiePreferencesLink, TrackingConsent } from './TrackingConsent';

type SiteData={theme:ThemeTokens;business:Record<string,unknown>;privacy:Record<string,unknown>;tracking:{enabled:boolean;googleAnalyticsId:string;metaPixelId:string};forms:{id:number;name:string;fields:FormField[];successMessage:string}[]};
type Kind='privacy'|'cookies';
const text=(value:unknown,fallback='Não informado')=>typeof value==='string'&&value.trim()?value.trim():fallback;

export function LegalPolicyPage({site,kind}:{site:SiteData;kind:Kind}){
  const isPrivacy=kind==='privacy';const businessName=text(site.business.name,'Identificação do responsável pendente');
  const legalName=text(site.privacy.legalName,businessName);const taxId=text(site.privacy.taxId);const registration=text(site.privacy.professionalRegistration);
  const privacyContact=text(site.privacy.privacyChannel,'Canal de privacidade não configurado');const officer=text(site.privacy.privacyOfficerName,'Não informado');
  const retention=(site.privacy.retentionPeriods&&typeof site.privacy.retentionPeriods==='object'?site.privacy.retentionPeriods:{}) as Record<string,unknown>;
  const trackers=[...(site.tracking.enabled&&site.tracking.googleAnalyticsId?[`Google Analytics 4 (${site.tracking.googleAnalyticsId})`]:[]),...(site.tracking.enabled&&site.tracking.metaPixelId?[`Meta Pixel (${site.tracking.metaPixelId})`]:[])];
  const formFields=[...new Set(site.forms.flatMap((form)=>form.fields.map((field)=>field.label)))];
  useEffect(()=>{document.title=`${isPrivacy?'Política de Privacidade':'Política de Cookies'} · ${businessName}`;},[isPrivacy,businessName]);
  const css=themeToCssVars(site.theme) as CSSProperties;
  return <main className="min-h-screen px-5 py-10 sm:px-8 sm:py-16" style={{...css,backgroundColor:site.theme.colors.background,color:site.theme.colors.text,fontFamily:site.theme.typography.bodyFont}}>
    <article className="mx-auto max-w-3xl space-y-6">
      <a className="text-sm underline" href="/">← Voltar ao site</a>
      <p className="w-fit rounded bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-950">Modelo — revisar por advogado antes de publicar</p>
      <header><p className="text-sm uppercase tracking-widest" style={{color:site.theme.colors.secondary}}>{businessName}</p><h1 className="mt-2 text-3xl sm:text-4xl" style={{fontFamily:site.theme.typography.headingFont,color:site.theme.colors.primary}}>{isPrivacy?'Política de Privacidade':'Política de Cookies'}</h1><p className="mt-3 text-sm" style={{color:site.theme.colors.textMuted}}>Este documento é um modelo preenchido com as configurações desta instalação e precisa de revisão jurídica antes da publicação.</p></header>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Responsável pelo site</h2><dl className="grid gap-2 text-sm sm:grid-cols-2"><div><dt className="font-semibold">Nome / razão social</dt><dd>{legalName}</dd></div><div><dt className="font-semibold">CPF / CNPJ</dt><dd>{text(site.privacy.taxId)}</dd></div><div><dt className="font-semibold">Registro profissional</dt><dd>{registration}</dd></div><div><dt className="font-semibold">Encarregado</dt><dd>{officer}</dd></div><div className="sm:col-span-2"><dt className="font-semibold">Canal de privacidade</dt><dd>{privacyContact}</dd></div></dl></section>
      {isPrivacy?<>
        <section className="space-y-3"><h2 className="text-xl font-semibold">Dados tratados neste site</h2><p className="text-sm leading-7">Os formulários podem solicitar: {formFields.length?formFields.join(', '):'nenhum campo de formulário está configurado no momento'}. As mensagens são usadas para responder ao contato e ficam sujeitas aos prazos abaixo.</p><p className="text-sm leading-7">A escolha de cookies opcionais é registrada separadamente, com um identificador aleatório, as categorias escolhidas, a versão desta política, a data e um hash do endereço IP.</p></section>
        <section className="space-y-3"><h2 className="text-xl font-semibold">Rastreamento opcional</h2><p className="text-sm leading-7">{trackers.length?<>Quando autorizado na categoria correspondente, este site carrega: {trackers.join(' e ')}. A escolha pode ser alterada em <CookiePreferencesLink/>.</>:'Nenhum rastreador de analytics ou marketing está ativo nesta instalação.'}</p><p className="text-sm leading-7">Os scripts não recebem valores digitados nos formulários. O Google Analytics é configurado com anonimização de IP; o Meta Pixel não usa advanced matching.</p></section>
      </>:<section className="space-y-3"><h2 className="text-xl font-semibold">Cookies usados</h2><p className="text-sm leading-7">Cookies essenciais mantêm as funções necessárias do site. Cookies de analytics e marketing ficam desligados até a escolha expressa nas preferências; fechar o aviso não registra consentimento.</p><ul className="list-disc space-y-2 pl-6 text-sm">{trackers.length?trackers.map((tracker)=><li key={tracker}>{tracker}, carregado somente após consentimento da categoria correspondente.</li>):<li>Nenhum rastreador opcional está ativo.</li>}</ul><p className="text-sm leading-7">Você pode aceitar, recusar ou revogar os cookies opcionais pelo link <CookiePreferencesLink/> no rodapé.</p></section>}
      <section className="space-y-3"><h2 className="text-xl font-semibold">Prazos de retenção configurados</h2><ul className="list-disc space-y-1 pl-6 text-sm"><li>Mensagens dos formulários: {String(retention.formMessagesDays??365)} dias.</li><li>Registros de consentimento: {String(retention.consentLogsDays??365)} dias.</li><li>Logs de auditoria: {String(retention.auditLogsDays??365)} dias.</li></ul><p className="text-sm leading-7">Para solicitações relativas a dados enviados pelos formulários, use o canal de privacidade informado acima.</p></section>
      <footer className="border-t pt-5 text-sm" style={{borderColor:site.theme.colors.surface,color:site.theme.colors.textMuted}}>© {businessName} · Documento modelo pendente de revisão.</footer>
    </article>
    <TrackingConsent tracking={site.tracking}/>
  </main>;
}
