// Progressive material for existing controls, never a replacement for their DOM or gestures.
const materials = '.fz-engine-tab';
const plain = matchMedia('(forced-colors: active), (prefers-reduced-transparency: reduce), (prefers-reduced-motion: reduce), (prefers-contrast: more)');
let dispose, generation = 0;
async function configure() {
  const current = ++generation;
  dispose?.(); dispose = undefined;
  if (plain.matches || !window.ResizeObserver || !window.IntersectionObserver) return;
  const {getGlassEngine} = await import('./assets/vendor/liquid-glass/engine.mjs?v=eb79ea7');
  if (current !== generation || plain.matches) return;
  const engine = getGlassEngine();
  if (!engine) return;
  const nav = document.querySelector('.fz-bottom-nav'), tab = document.createElement('i');
  tab.className='fz-engine-tab'; tab.setAttribute('aria-hidden','true'); nav?.append(tab);
  const known = new Set(), views = new Map();
  function remove(host) {
    const v=views.get(host); if (!v) return;
    engine.remove(v); ro.unobserve(host); v.canvas.remove(); views.delete(host);
  }
  function mount(host) {
    if (views.has(host)) return;
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    if (!ctx) return;
    const paid=host.matches('.fz-paid-tag');
    canvas.className='fz-engine-canvas'; canvas.setAttribute('aria-hidden','true');
    const v={ canvas,ctx,visible:true,dirty:true,step:()=>false,
      lens() {
        const w=host.clientWidth, h=host.clientHeight;
        if (!w || !h) return null;
        const box=host.getBoundingClientRect(), radius=Math.min(w/2,h/2,parseFloat(getComputedStyle(host).borderTopLeftRadius)||14);
        return { left:0,top:0,width:w,height:h,unit:h/120,cx:w/2,cy:h/2,hx:w/2,hy:h/2,radius,bodyX:0,
          bevel:11,shadow:0,shadowSoftness:0,shadowOffset:0,strength:.9,
          color:paid?[.28,.72,.55]:[.52,.53,.92],surface:paid?[.17,.42,.34]:[.29,.29,.53],
          edgeClear:.6,borderAlpha:.38,borderWidth:.65,cursorLight:!paid,pointerLight:!paid,screenX:box.left+w/2,screenY:box.top+h/2,
          // Only a procedural swatch is refracted. The page behind it stays visible via native backdrop-filter.
          refraction:{paint(back) {
            const g=back.createLinearGradient(0,h,w,0);
            const colors=paid?['#126343','#78d3a6','#2c8969']:['#454878','#ab9deb','#527aaf'];
            colors.forEach((c,i)=>g.addColorStop(i/2,c)); back.fillStyle=g;back.fillRect(0,0,w,h);
          },refract:5,magnify:.04,dispersion:.12,blurCenter:0,blurEdge:0,frost:.1,
          bezel:{depth:Math.min(7,h/4),bend:4,zoom:1.04,split:.12,shine:.75}} };
      }, drawn(){canvas.toggleAttribute('data-drawn',true);},lost(){canvas.removeAttribute('data-drawn');}
    };
    views.set(host,v); host.append(canvas); ro.observe(host);engine.add(v);
  }
  const ro=new ResizeObserver(entries=>{ for(const {target} of entries){const v=views.get(target);if(v)v.dirty=true;}engine.wake();});
  const io=new IntersectionObserver(entries=>{for(const e of entries) if(known.has(e.target)) {
    if(e.isIntersecting) mount(e.target); else remove(e.target);
  }});
  function each(node,fn) {
    if(node.nodeType!==1 || node.tagName==='CANVAS') return;
    if(node.matches(materials)) fn(node);
    node.querySelectorAll(materials).forEach(fn);
  }
  function observe(h){if(!known.has(h)){known.add(h);io.observe(h);}}
  const mo=new MutationObserver(records=>{for(const r of records){
    for(const node of r.removedNodes)each(node,h=>{if(!h.isConnected){known.delete(h);io.unobserve(h);remove(h);}});
    for(const node of r.addedNodes)each(node,observe);
  }});
  mo.observe(document.body,{subtree:true,childList:true});each(document.body,observe);
  dispose=()=>{mo.disconnect();io.disconnect();ro.disconnect();for(const h of views.keys())remove(h);known.clear();tab.remove();};
}
function start(){configure().catch(()=>{/* Existing CSS is the fallback, including if cached assets are unavailable. */});}
plain.addEventListener('change',start);
if ('requestIdleCallback' in window) requestIdleCallback(start,{timeout:1600}); else setTimeout(start,0);

// Load the official component island after the native controls are already interactive.
function enhanceControls(){ if (!plain.matches) import("./finzoni-glass-live/controls.js?v=10").catch(()=>{}); }
plain.addEventListener("change",enhanceControls);
if ("requestIdleCallback" in window) requestIdleCallback(enhanceControls,{timeout:1000}); else setTimeout(enhanceControls,0);
