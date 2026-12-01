import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';

type Tracking = { enabled:boolean; googleAnalyticsId:string; metaPixelId:string };
type Choices = { analytics:boolean; marketing:boolean; policyVersion:string };
type Saved = { analytics:boolean; marketing:boolean };
type Props = { tracking:Tracking };

function removeTrackerScripts(){
  const win=window as unknown as Window & { [key:string]:unknown; gtag?: (...args:unknown[])=>void; fbq?: (...args:unknown[])=>void; _fbq?: (...args:unknown[])=>void };
  document.querySelectorAll<HTMLScriptElement>('[data-site-tracker]').forEach((script)=>{if(script.dataset.trackerId)win[`ga-disable-${script.dataset.trackerId}`]=true;script.remove();});
  if(win.gtag){win.gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});}
  if(win.fbq){win.fbq('consent','revoke');}
  delete win.fbq;delete win._fbq;
}

function loadAnalytics(id:string){
  const win=window as unknown as Window & { dataLayer?:unknown[]; gtag?: (...args:unknown[])=>void; [key:string]:unknown };
  win[`ga-disable-${id}`]=false;
  win.dataLayer=win.dataLayer??[];
  win.gtag=win.gtag??function(){win.dataLayer!.push(arguments);};
  win.gtag('js',new Date());
  win.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  win.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  win.gtag('config',id,{anonymize_ip:true,page_location:`${window.location.origin}${window.location.pathname}`});
  if(!document.querySelector('[data-site-tracker="analytics"]')){
    const script=document.createElement('script');script.async=true;script.dataset.siteTracker='analytics';script.dataset.trackerId=id;script.src=`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;document.head.append(script);
  }
}

function loadPixel(id:string){
  const win=window as unknown as Window & { fbq?: ((...args:unknown[])=>void)&{queue?:unknown[][];loaded?:boolean;version?:string;push?: (...args:unknown[])=>void}; _fbq?: (...args:unknown[])=>void };
  if(!win.fbq){
    const fbq=((...args:unknown[])=>{fbq.queue.push(args);}) as ((...args:unknown[])=>void)&{queue:unknown[][];loaded:boolean;version:string;push:(...args:unknown[])=>void};
    fbq.queue=[];fbq.loaded=true;fbq.version='2.0';fbq.push=fbq;win.fbq=fbq;win._fbq=fbq;
  }
  win.fbq('consent','grant');
  win.fbq('init',id);
  win.fbq('track','PageView');
  if(!document.querySelector('[data-site-tracker="marketing"]')){
    const script=document.createElement('script');script.async=true;script.dataset.siteTracker='marketing';script.src='https://connect.facebook.net/en_US/fbevents.js';document.head.append(script);
  }
}

export function TrackingConsent({tracking}:Props){
  const active=tracking.enabled&&Boolean(tracking.googleAnalyticsId||tracking.metaPixelId);
  const [ready,setReady]=useState(false);const [visible,setVisible]=useState(false);const [manage,setManage]=useState(false);const [choices,setChoices]=useState<Saved>({analytics:false,marketing:false});const [draft,setDraft]=useState<Saved>({analytics:false,marketing:false});const [error,setError]=useState('');
  useEffect(()=>{
    if(!active){removeTrackerScripts();setReady(true);return;}
    let mounted=true;
    api<{consent:Choices|null}>('/public/tracking/consent').then(({consent})=>{
      if(!mounted)return;const current=consent?.policyVersion==='1'?consent:null;const saved={analytics:current?.analytics??false,marketing:current?.marketing??false};setChoices(saved);setDraft(saved);setVisible(!current);setReady(true);
    }).catch(()=>{if(mounted){setVisible(true);setReady(true);}});
    return()=>{mounted=false;};
  },[active]);

  useEffect(()=>{
    if(!active)return;
    const open=()=>{setDraft(choices);setManage(true);setVisible(true);};window.addEventListener('site:cookie-preferences',open);
    return()=>window.removeEventListener('site:cookie-preferences',open);
  },[active,choices]);

  useEffect(()=>{
    if(!active||!ready){removeTrackerScripts();return;}
    if(choices.analytics&&tracking.googleAnalyticsId)loadAnalytics(tracking.googleAnalyticsId);
    if(choices.marketing&&tracking.metaPixelId)loadPixel(tracking.metaPixelId);
    return()=>removeTrackerScripts();
  },[active,ready,choices.analytics,choices.marketing,tracking.googleAnalyticsId,tracking.metaPixelId]);

  const save=useCallback(async(next:Saved)=>{
    setError('');
    try{await api('/public/tracking/consent',{method:'POST',body:{analytics:next.analytics,marketing:next.marketing}});setChoices(next);setDraft(next);setVisible(false);setManage(false);}
    catch(e){setError(e instanceof Error?e.message:'Não foi possível salvar suas preferências.');}
  },[]);

  if(!active||!ready||!visible)return null;
  const accepts:Saved={analytics:Boolean(tracking.googleAnalyticsId),marketing:Boolean(tracking.metaPixelId)};
  const buttonClass='btn-primary min-h-11 flex-1 whitespace-normal text-center';
  return <>
    <section role="dialog" aria-modal="false" aria-labelledby="cookie-title" className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-4xl rounded-lg border border-ink-200 bg-white p-4 text-ink-900 shadow-xl sm:inset-x-6 sm:bottom-6 sm:p-6">
      <button type="button" className="absolute right-3 top-3 rounded p-2 text-lg leading-none text-ink-500 hover:bg-ink-50" aria-label="Fechar aviso; isso não salva consentimento" onClick={()=>{setVisible(false);setManage(false);}}>×</button>
      <h2 id="cookie-title" className="pr-10 text-lg font-semibold">Preferências de cookies</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-600">Usamos cookies essenciais para o funcionamento do site. Com sua autorização, também podemos usar analytics para medir acessos e marketing para mensurar campanhas. Você pode mudar sua escolha depois.</p>
      {!manage?<div className="mt-4 flex flex-col gap-2 sm:flex-row"><button className={buttonClass} onClick={()=>void save(accepts)}>Aceitar todos os cookies</button><button className={buttonClass} onClick={()=>void save({analytics:false,marketing:false})}>Recusar cookies que não são necessários</button><button className={buttonClass} onClick={()=>{setDraft(choices);setManage(true);}}>Gerenciar</button></div>:<div className="mt-4 space-y-3">
        {tracking.googleAnalyticsId&&<label className="flex items-start gap-3 rounded border border-ink-100 p-3"><input className="mt-1" type="checkbox" checked={draft.analytics} onChange={(e)=>setDraft((old)=>({...old,analytics:e.target.checked}))}/><span><strong>Analytics</strong><span className="mt-1 block text-sm text-ink-600">Permite medir visitas e uso das páginas. O Google Analytics é configurado com anonimização de IP e não recebe dados dos campos do formulário.</span></span></label>}
        {tracking.metaPixelId&&<label className="flex items-start gap-3 rounded border border-ink-100 p-3"><input className="mt-1" type="checkbox" checked={draft.marketing} onChange={(e)=>setDraft((old)=>({...old,marketing:e.target.checked}))}/><span><strong>Marketing</strong><span className="mt-1 block text-sm text-ink-600">Permite mensurar campanhas com o Meta Pixel. O Pixel não recebe e-mail, telefone ou conteúdo dos formulários.</span></span></label>}
        <div className="flex flex-col gap-2 sm:flex-row"><button className={buttonClass} onClick={()=>void save(draft)}>Salvar preferências</button><button className={buttonClass} onClick={()=>void save({analytics:false,marketing:false})}>Revogar e recusar opcionais</button><button className={buttonClass} onClick={()=>{setDraft(choices);setManage(false);}}>Voltar</button></div>
      </div>}
      {error&&<p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      <p className="mt-3 text-xs text-ink-500">Consulte a <a className="underline" href="/privacidade">Política de Privacidade</a> e a <a className="underline" href="/cookies">Política de Cookies</a>.</p>
    </section>
  </>;
}

export function CookiePreferencesLink(){
  return <button type="button" className="underline underline-offset-2" onClick={()=>window.dispatchEvent(new Event('site:cookie-preferences'))}>Preferências de cookies</button>;
}
