/** Progressive React islands on existing native controls. No financial data or app state is copied. */
import {useLayoutEffect,useRef,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {createRoot, type Root} from 'react-dom/client';
import {GlassButton} from './components/liquid-glass/glass-button';
import {GlassBadge} from './components/liquid-glass/glass-badge';
import {GlassLens} from './components/liquid-glass/glass-lens';
import {GlassTabs} from './components/liquid-glass/glass-tabs';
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
function SafeOptics(){
 // Move only a decorative, text-free strip behind this button. The original sensitive layers
 // stay data-glass-skip. The kit samples its own local DOM; no image or data leaves the browser.
 const anchor=useRef<HTMLSpanElement>(null);
 useLayoutEffect(()=>{
  const origin=anchor.current,button=origin?.previousElementSibling;
  if(!origin||!(button instanceof HTMLElement))return;
  const art=document.createElement('i');art.className='fz-live-optics';art.setAttribute('aria-hidden','true');
  art.append(document.createElement('b'),document.createElement('b'),document.createElement('b'));document.body.prepend(art);
  const update=()=>{const r=button.getBoundingClientRect();Object.assign(art.style,{display:r.width&&r.height?'block':'none',left:r.left-8+'px',top:r.top-8+'px',width:r.width+16+'px',height:r.height+16+'px'});};
  const ro=new ResizeObserver(update);ro.observe(button);addEventListener('scroll',update,{passive:true,capture:true});addEventListener('resize',update,{passive:true});update();
  return()=>{ro.disconnect();removeEventListener('scroll',update,{capture:true});removeEventListener('resize',update);art.remove();};
 },[]);
 return <span hidden ref={anchor}/>;
}
function LiveControl({source}:{source:HTMLElement}){
 if(source.id==='fzPrivacy') return <PrivacyControl source={source}/>;
 if(source.matches('.fz-paid-tag'))return <>
  <GlassBadge className="fz-live-paid-native" speed={0.13} tint={0.86}>Pago</GlassBadge><Ready source={source}/>
 </>;
 if(source.matches('.fab-ia'))return <>
  <GlassButton id="fzLiveZoni" material="clear" tint={0.26} className="fab-ia fz-live-zoni rounded-full" aria-label="Abrir assistente financeiro" title="Abrir assistente financeiro" onClick={()=>source.click()}>
   <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><use href="#fz-zoni-glyph"/></svg><span aria-hidden="true">Zoni</span>
  </GlassButton><SafeOptics/><Ready source={source}/>
 </>;
 // It is a real native submit rendered by GlassButton. Keep validation, form events, errors and password managers.
 return <><GlassButton type="submit" material="clear" tint={0.32} size="lg" className={source.className+' rounded-xl'}>{source.textContent?.trim()}</GlassButton><SafeOptics/><Ready source={source}/></>;
}

function mount(source:HTMLElement){
 if(roots.has(source)||source===document.activeElement||!source.isConnected)return;
 const slot=document.createElement('span');
 slot.className=source.matches('.fz-paid-tag')?'fz-live-slot fz-live-paid':'fz-live-slot';
 source.after(slot);const root=createRoot(slot);roots.set(source,{root,slot});root.render(<LiveControl source={source}/>);
}
function remove(source:HTMLElement){const v=roots.get(source);if(v){v.root.unmount();v.slot.remove();roots.delete(source);}}

const tabArt:Record<string,string>={
 dashboard:'m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 21v-7h6v7',
 despesas:'M7 17 17 7M8 7h9v9', receitas:'M17 7 7 17M16 17H7V8',
 investimentos:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10',
 cartoes:'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2m-2 5h20m-16 5h4',
 movimentacoes:'M6 3h8l4 4v14H6zM14 3v5h4m-9 5h6m-6 4h6'
};
function LiveTabs({nav,buttons}:{nav:HTMLElement,buttons:HTMLButtonElement[]}){
 const value=useSyncExternalStore(cb=>{
  const mo=new MutationObserver(cb);mo.observe(document.body,{attributeFilter:['data-active-tab']});return()=>mo.disconnect();
 },()=>document.body.dataset.activeTab||'dashboard');
 const values=buttons.map(button=>{
  const id=button.dataset.fzTab!;
  return {value:id,'aria-label':button.getAttribute('aria-label')||id,label:<span className="fz-live-tab-label">
   <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={tabArt[id]}/></svg>
   {button.querySelector('span')?.textContent||id}</span>};
 });
 useLayoutEffect(()=>{nav.dataset.fzLiveTabs='';return()=>delete nav.dataset.fzLiveTabs;},[nav]);
 return <GlassTabs options={values} value={values.some(x=>x.value===value)?value:null}
  onValueChange={next=>{if(next!==document.body.dataset.activeTab)buttons.find(x=>x.dataset.fzTab===next)?.click();}}
  size="lg" aria-label="Seções do FinZoni" className="fz-live-tabs rounded-[23px]"
  highlightClassName="fz-live-tab-fill"/>;
}
function enableTabs(){
 const nav=document.querySelector<HTMLElement>('.fz-bottom-nav');
 if(!nav)return ()=>{};
 const buttons=[...nav.querySelectorAll<HTMLButtonElement>('.fz-bottom-item[data-fz-tab]')];
 const compact=matchMedia('(max-width:768px)');
 const slot=document.createElement('div');slot.className='fz-live-tabs-slot';nav.append(slot);
 let root:Root|undefined, start:{x:number,y:number,id:number}|undefined, dragged=false;
 const down=(e:PointerEvent)=>{if(!e.isPrimary)return;start={x:e.clientX,y:e.clientY,id:e.pointerId};dragged=false;};
 const move=(e:PointerEvent)=>{if(start?.id===e.pointerId){const dx=Math.abs(e.clientX-start.x),dy=Math.abs(e.clientY-start.y);if(dx>8&&dx>dy*1.25)dragged=true;}};
 const guard=(e:MouseEvent)=>{if(dragged&&e.detail>0){e.preventDefault();e.stopImmediatePropagation();}};
 slot.addEventListener('pointerdown',down);window.addEventListener('pointermove',move,{passive:true});slot.addEventListener('click',guard,true);
 function update(){
  if(compact.matches){if(!root){root=createRoot(slot);root.render(<LiveTabs nav={nav} buttons={buttons}/>);}}
  else{root?.unmount();root=undefined;}
 }
 compact.addEventListener('change',update);update();
 return()=>{compact.removeEventListener('change',update);window.removeEventListener('pointermove',move);root?.unmount();slot.remove();};
}
function enable(){
 if(!getGlassEngine()||!window.IntersectionObserver||!window.ResizeObserver)return ()=>{};
 const stopTabs=enableTabs();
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
  stopTabs();updates.disconnect();intersection.disconnect();cancelAnimationFrame(token);document.removeEventListener('focusout',onFocusOut);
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
