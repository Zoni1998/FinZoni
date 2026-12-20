/** Progressive React islands on existing native controls. No financial data or app state is copied. */
import {useLayoutEffect,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {createRoot, type Root} from 'react-dom/client';
import {GlassButton} from './components/liquid-glass/glass-button';
import {GlassBadge} from './components/liquid-glass/glass-badge';
import {GlassLens} from './components/liquid-glass/glass-lens';
import {Switch} from './components/liquid-glass/controls/Switch';
import {getGlassEngine} from './components/liquid-glass/engine';
import './live.css';

const SELECTOR='.auth-entry .auth-primary-button,.fab-ia:not(.fz-live-zoni),#fzPrivacy,.fz-paid-tag';
const preference=matchMedia('(prefers-reduced-motion: reduce),(prefers-reduced-transparency: reduce),(prefers-contrast: more),(forced-colors: active)');
const roots=new Map<HTMLElement,{slot:HTMLElement,root:Root}>();
function theme(){return document.documentElement.classList.contains('theme-light')?'light':'dark';}
function watchTheme(cb:()=>void){
 const observer=new MutationObserver(cb);observer.observe(document.documentElement,{attributeFilter:['class']});
 return ()=>observer.disconnect();
}
function privacy(){return document.body.classList.contains('fz-masked');}
function watchPrivacy(cb:()=>void){
 document.addEventListener('fz-privacy',cb);return ()=>document.removeEventListener('fz-privacy',cb);
}
function Ready({source}:{source:HTMLElement}) {
 // One tab stop at a time; original remains available if React or WebGL doesn't load.
 useLayoutEffect(()=>{source.setAttribute('data-fz-live-replaced','');return()=>source.removeAttribute('data-fz-live-replaced');},[source]);return null;
}
function PrivacyControl({source}:{source:HTMLElement}){
 const currentTheme=useSyncExternalStore(watchTheme,theme,theme);
 const hidden=useSyncExternalStore(watchPrivacy,privacy,privacy);
 return <span className="fz-live-switch" data-theme={currentTheme}>
  <Switch label="Ocultar valores" checked={hidden} size="md" color="#586bef" theme={currentTheme}
   onChange={next=>{if(next!==privacy()) (document.getElementById('btnPrivacy') as HTMLButtonElement|null)?.click();}}/>
  <Ready source={source}/>
 </span>;
}
function LiveControl({source}:{source:HTMLElement}){
 if(source.id==='fzPrivacy') return <PrivacyControl source={source}/>;
 if(source.matches('.fz-paid-tag'))return <>
  <GlassBadge className="fz-live-paid-native" speed={0} tint={1} dotColor="transparent">Pago</GlassBadge>
  <span className="fz-live-paid-copy" aria-hidden="true">✓ Pago</span><Ready source={source}/>
 </>;
 if(source.matches('.fab-ia'))return <>
  <GlassButton material="tinted" pull={false} className="fab-ia fz-live-zoni rounded-full" aria-label="Abrir assistente financeiro" title="Abrir assistente financeiro" onClick={()=>source.click()}>
   <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><use href="#fz-zoni-glyph"/></svg><span aria-hidden="true">Zoni</span>
  </GlassButton><Ready source={source}/>
 </>;
 // It is a real native submit rendered by GlassButton. Keep validation, form events, errors and password managers.
 return <><GlassButton type="submit" material="tinted" pull={false} size="lg" className={source.className+' rounded-xl'}>{source.textContent?.trim()}</GlassButton><Ready source={source}/></>;
}

function mount(source:HTMLElement){
 if(roots.has(source)||source===document.activeElement||!source.isConnected)return;
 const slot=document.createElement('span');
 slot.className=source.matches('.fz-paid-tag')?'fz-live-slot fz-live-paid':'fz-live-slot';
 source.after(slot);const root=createRoot(slot);roots.set(source,{root,slot});root.render(<LiveControl source={source}/>);
}
function remove(source:HTMLElement){const v=roots.get(source);if(v){v.root.unmount();v.slot.remove();roots.delete(source);}}

function enable(){
 if(!getGlassEngine()||!window.IntersectionObserver||!window.ResizeObserver)return ()=>{};
 const observed=new Set<HTMLElement>();
 const intersection=new IntersectionObserver(events=>{for(const {target,isIntersecting} of events){
  const h=target as HTMLElement;
  if(isIntersecting&&!h.hasAttribute('data-fz-live-replaced')) mount(h);
 }});
 // Keep observed nodes in the registry until recycled by a table render. For paid tags the official
 // engine already pauses invisible lenses; don't observe a hidden native button after replacement.
 function scan(){document.querySelectorAll<HTMLElement>(SELECTOR).forEach(h=>{if(h.closest('.fz-live-slot')||observed.has(h))return;observed.add(h);intersection.observe(h);});
  for(const h of observed)if(!h.isConnected){intersection.unobserve(h);observed.delete(h);remove(h);}
 }
 let token=0;const queue=()=>{if(!token)token=requestAnimationFrame(()=>{token=0;scan();});};
 const updates=new MutationObserver(queue);updates.observe(document.body,{childList:true,subtree:true});
 const onFocusOut=(e:FocusEvent)=>{const h=e.target;if(h instanceof HTMLElement&&h.matches(SELECTOR)&&!h.closest('.fz-live-slot'))setTimeout(()=>{if(observed.has(h)&&h.getClientRects().length)mount(h);},0);};
 document.addEventListener('focusout',onFocusOut);
 const side=document.getElementById('sidebarTabList');let sideRoot:Root|undefined,sideMark:HTMLElement|undefined,sideObs:MutationObserver|undefined;
 if(side){
  // Portal gives the real lens its required immediate nav parent, without replacing navigation.
  sideRoot=createRoot(document.createElement('span'));
  const sync=()=>{
   const active=side.querySelector<HTMLElement>('.nav-item.active[data-tab]');
   if(sideMark?.parentElement!==active){sideMark?.remove();sideMark=undefined;if(active){sideMark=document.createElement('i');sideMark.className='fz-live-side-anchor';sideMark.dataset.glassHighlight='';sideMark.setAttribute('aria-hidden','true');active.append(sideMark);}}
   sideRoot?.render(createPortal(<GlassLens value={active?.dataset.tab??null} orientation="vertical"/>,side));
  };
  side.dataset.fzLiveSidebar='';sideObs=new MutationObserver(sync);sideObs.observe(side,{subtree:true,attributes:true,attributeFilter:['class']});sync();
 }
 scan();
 return ()=>{
  updates.disconnect();intersection.disconnect();cancelAnimationFrame(token);document.removeEventListener('focusout',onFocusOut);
  for(const h of roots.keys())remove(h);
  sideObs?.disconnect();sideRoot?.unmount();sideMark?.remove();if(side)delete side.dataset.fzLiveSidebar;
 };
}
let stop=()=>{};
function start(){
 stop();stop=()=>{};
 if(!preference.matches)try{stop=enable();}catch{/* Original accessible controls remain available. */}
}
preference.addEventListener('change',start);
if('requestIdleCallback' in window)window.requestIdleCallback(start,{timeout:1400});else setTimeout(start,0);
