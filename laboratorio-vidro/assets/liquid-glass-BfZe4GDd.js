import{r as e}from"./rolldown-runtime-XKyaHtl9.js";import"./glass-button-DNB7mB5y.js";import{i as t,n,r}from"./index-CzdoL-xY.js";import{a as i,d as a,i as o,n as s,o as c,r as l,t as u,u as d}from"./glass-layer-Dp0U0vX_.js";import{C as f,T as p,_ as m,h,p as g,v as _,w as v,x as y,y as b}from"./engine-DQru_c9T.js";import{i as x,n as S,r as C,s as w,t as T}from"./collection-CTr2eCzj.js";import{S as E,b as D,f as O,h as k,l as A,n as j,s as M,t as N,u as P,v as ee,w as F}from"./form-DLi7zRgA.js";import{B as I,F as L,Y as R,f as z,n as B,nt as V,p as H,y as U}from"./use-primitive-FC2T0aZ5.js";import{n as te,t as W}from"./roving-focus-QJtdkIT5.js";import{t as G}from"./elements-BoAwhtBh.js";import{n as K,t as q}from"./selects-Cg03YxRs.js";import{a as ne,n as re,t as J}from"./field-context-Vp8ccsBj.js";import"./glass-card-C9w6FAn6.js";import{t as ie}from"./bound-keys-D8KstjPa.js";import{a as Y,i as ae,n as oe,r as se,t as ce}from"./button-gjDFhR1E.js";import{r as le}from"./env-CvcjRQM6.js";import{n as ue,t as de}from"./glass-popup-B8AGhnvw.js";import"./glass-counter-B4kqZkg_.js";var X=e(t(),1),fe=r(),Z={span:420,reach:1.15,in:360,release:220,run:1100,ramp:140,ringIn:120,peek:.08,tight:28,pull:.16,falloff:.45,haze:16,crest:22,trough:8,wake:14,split:2},pe=120,me=`#version 300 es
in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,he=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uPage;
uniform vec2  uRes;     // the field, CSS px
uniform float uDpr;
uniform vec2  uO;       // the point, CSS px from the field's top left
uniform float uSpan;    // the length the lean is measured by, CSS px
uniform float uReach;   // where the field ends, CSS px from the point
uniform float uScale;   // 0..1, how hard the page moves, by the span
uniform float uGather;  // 0..1, pull towards the point (a lean its caller drives: up to 2)
uniform float uHaze;    // 0..1, how much the gather softens
uniform float uFront;   // the crest, CSS px from the point
uniform float uWidth;   // crest half-width, CSS px
uniform float uRing;    // 0..1, ripple strength (fades as it travels)
uniform vec2  uLean;    // the pull at the point, and the share of the span it fades over
uniform vec4  uWave;    // the haze, the crest, the trough and the wake, CSS px
uniform float uSplit;   // how far apart the colours are read at the crest, CSS px
uniform vec4  uKeep;    // what is left as it is: its centre and its half size, CSS px (no size: nothing is)
uniform float uKeepR;   // its corner radius, CSS px
uniform float uKeepSoft; // how far in from its edge the picture fades out, CSS px (0: at the edge)

vec4 page(vec2 p, float lod) {
  return textureLod(uPage, clamp(p / uRes, vec2(0.0), vec2(1.0)), lod);
}

vec4 soft(vec2 p, float r) {
  if (r < 0.4) return page(p, 0.0);
  float lod = max(0.0, log2(r * uDpr / 5.0));
  vec4 acc = page(p, lod);
  for (int i = 1; i < 16; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    acc += page(p + vec2(cos(a), sin(a)) * sqrt(fi / 16.0) * r, lod);
  }
  return acc / 16.0;
}

void main() {
  vec2 px = vUV * uRes;
  vec2 d = px - uO;
  float dist = length(d);
  vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
  // The field ends where nothing is moved any more: past it the page itself shows.
  float within = 1.0 - smoothstep(0.6 * uReach, uReach, dist);

  // Gather: read further out near the point, so the page there is drawn in towards it. The
  // softening rings it: the point is where something is about to stand, and the blur comes in around it.
  float near = exp(-dist / (uLean.y * uSpan));
  vec2 move = d * uGather * uLean.x * near;
  float blur = uHaze * uWave.x * uScale * near * near * smoothstep(48.0, 48.0 + 0.22 * uSpan, dist);

  // The crest pushes the page on as it passes and a weaker trough behind it pulls back, so the
  // surface ripples and springs flat. It runs out of the point, every way alike.
  float u = (dist - uFront) / uWidth;
  float crest = exp(-u * u);
  float trough = exp(-pow(abs((u + 2.6) / 1.4), 2.0));
  move -= dir * (crest * uWave.y - trough * uWave.z) * uRing * uScale;
  // Heaviest just behind the crest, easing out ahead of it and over a longer run behind.
  blur += uWave.w * uScale * uRing * exp(-pow(abs((u * 0.5 + 0.2) / 0.9), 2.0));

  move *= within;
  blur *= within;

  // The picture shows only where it differs from the page under it.
  float shown = smoothstep(0.2, 1.2, length(move) + blur);
  // What was pressed is left as it is, live: the page leans in around it.
  if (uKeep.z > 0.0) {
    vec2 q = abs(px - uKeep.xy) - uKeep.zw + uKeepR;
    // (A box of room around what was pressed lets the picture go softly, over its room: light
    // that reaches past the glass, a lit thumb's halo, fades there and is not cut off on a line.)
    shown *= smoothstep(-0.5 - uKeepSoft, 0.5, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uKeepR);
  }
  // Where it does not show, the picture is not read at all. (Only this: the lines above stay as
  // they are written. Keeping the ripple's own lines for when a ripple runs would spare three
  // exponentials a pixel, and the compiler then rounds one value in two million another way.)
  if (shown <= 0.0) {
    outColor = vec4(0.0);
    return;
  }

  vec2 sp = px + move;
  vec4 col = soft(sp, blur);

  // A hairline of colour either side of the crest, as soft as the page around it.
  float split = crest * uRing * uSplit * uScale * within;
  if (split > 0.3) {
    float lod = max(0.0, log2(blur * uDpr / 5.0));
    col.r = page(sp + dir * split, lod).r;
    col.b = page(sp - dir * split, lod).b;
  }

  outColor = vec4(col.rgb * shown, shown);
}`,Q=.19;function ge(e,t,n,r){let i=r=>r*e*Math.exp(-r/n)+t*Math.exp(-2*r/n);if(e*n/Math.E+t*Math.exp(-96/n)<Q)return 0;if(i(r)>=Q)return r;let a=Math.min(n,r);if(i(a)<Q)return a;let o=r;for(let e=0;e<24;e++){let e=(a+o)/2;i(e)>=Q?a=e:o=e}return o}var _e;function ve(){if(_e!==void 0)return _e;_e=null;let e=document.createElement(`canvas`),t=e.getContext(`webgl2`,{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1}),n=document.createElement(`canvas`),r=n.getContext(`2d`);if(!t||!r)return null;let i=(e,n)=>{let r=t.createShader(e);return r?(t.shaderSource(r,n),t.compileShader(r),r):null},a=i(t.VERTEX_SHADER,me),o=i(t.FRAGMENT_SHADER,he),s=t.createProgram();if(!a||!o||!s)return null;if(t.attachShader(s,a),t.attachShader(s,o),t.linkProgram(s),!t.getProgramParameter(s,t.LINK_STATUS)){for(let e of[a,o])t.getShaderParameter(e,t.COMPILE_STATUS)||console.warn(`[liquid-glass] gather shader failed to compile`,t.getShaderInfoLog(e));return null}t.useProgram(s),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let c=t.getAttribLocation(s,`aPos`);t.enableVertexAttribArray(c),t.vertexAttribPointer(c,2,t.FLOAT,!1,0,0),t.uniform1i(t.getUniformLocation(s,`uPage`),0);let l={};for(let e of[`uRes`,`uDpr`,`uO`,`uSpan`,`uReach`,`uScale`,`uGather`,`uHaze`,`uFront`,`uWidth`,`uRing`,`uLean`,`uWave`,`uSplit`,`uKeep`,`uKeepR`,`uKeepSoft`])l[e]=t.getUniformLocation(s,e);return e.setAttribute(`aria-hidden`,`true`),e.setAttribute(`data-glass-skip`,``),e.setAttribute(`data-glass-gather`,``),e.style.cssText=`position:fixed;z-index:2147482999;pointer-events:none;margin:0`,e.addEventListener(`webglcontextlost`,()=>{ye?.end(),_e=null}),_e={canvas:e,gl:t,at:l,tex:null,tw:0,th:0,picture:n,ctx:r},_e}var ye=null,be=e=>e*e*(3-2*e);function xe(e,t,n,r){if(!Se())return null;let i=m(),o=ve();if(!i||!o)return null;let{canvas:s,gl:c,at:l,picture:u,ctx:d}=o,f=Math.max(120,t.span??Z.span),g=f*Z.reach,_=Math.max(0,Math.floor(e.x-g)),v=Math.max(0,Math.ceil(t.above??0),Math.floor(e.y-g)),y=Math.min(innerWidth,Math.ceil(e.x+g)),b=Math.min(innerHeight,Math.ceil(e.y+g)),x=y-_,S=b-v;if(x<8||S<8)return null;let C=Math.min(2,devicePixelRatio||1),w=ye?.gather??0;ye?.end();let T=e=>e.hasAttribute(`data-glass-skip`)||!!t.skip?.(e),E=!1,D=()=>{E=!1,d.setTransform(C,0,0,C,0,0),d.fillStyle=p(document.body),d.fillRect(0,0,x,S),a(d,document.body,{origin:{left:_,top:v},region:{left:_,top:v,right:y,bottom:b},skip:T,onStale:()=>void(E=!0)}),c.texSubImage2D(c.TEXTURE_2D,0,0,0,c.RGBA,c.UNSIGNED_BYTE,u),c.generateMipmap(c.TEXTURE_2D)},O=()=>document.getAnimations().some(e=>{if(e.playState!==`running`)return!1;let t=e.effect?.target;if(!t)return!1;for(let e=t;e;e=e.parentElement)if(T(e))return!1;let n=t.getBoundingClientRect();return n.width>0&&n.height>0&&n.right>_&&n.left<y&&n.bottom>v&&n.top<b});u.width=Math.round(x*C),u.height=Math.round(S*C),s.width=u.width,s.height=u.height,s.style.left=`${_}px`,s.style.top=`${v}px`,s.style.width=`${x}px`,s.style.height=`${S}px`,c.viewport(0,0,s.width,s.height),c.activeTexture(c.TEXTURE0),!o.tex||o.tw!==u.width||o.th!==u.height?(o.tex&&c.deleteTexture(o.tex),o.tex=c.createTexture(),c.bindTexture(c.TEXTURE_2D,o.tex),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR_MIPMAP_LINEAR),c.texStorage2D(c.TEXTURE_2D,Math.floor(Math.log2(Math.max(u.width,u.height)))+1,c.RGBA8,u.width,u.height),o.tw=u.width,o.th=u.height):c.bindTexture(c.TEXTURE_2D,o.tex),D();let k=performance.now(),A=h(f/600,.25,1),j=.5*g/Math.sqrt(Z.tight);c.uniform2f(l.uRes,x,S),c.uniform1f(l.uDpr,C),c.uniform2f(l.uO,e.x-_,e.y-v),c.uniform1f(l.uSpan,f),c.uniform1f(l.uReach,g),c.uniform1f(l.uScale,A),c.uniform1f(l.uWidth,j);let M=Z.pull,N=Z.falloff*f,P=(t.haze??Z.haze)*A;c.uniform2f(l.uLean,M,Z.falloff),c.uniform4f(l.uWave,t.haze??Z.haze,Z.crest,Z.trough,Z.wake),c.uniform1f(l.uSplit,Z.split);let ee=t.keep&&parseFloat(getComputedStyle(t.keep).borderTopLeftRadius)||0,F=Math.max(0,t.soft??0),I=``,L=()=>{let e=t.keep?.getBoundingClientRect(),n=e?`${e.left},${e.top},${e.width},${e.height}`:``;if(!e||n===I)return;I=n,c.uniform4f(l.uKeep,e.left+e.width/2-_,e.top+e.height/2-v,e.width/2,e.height/2),c.uniform1f(l.uKeepR,Math.min(e.width/2,e.height/2,ee));let r=t.keep instanceof HTMLElement&&t.keep.offsetWidth?e.width/t.keep.offsetWidth:1;c.uniform1f(l.uKeepSoft,F*r)};c.uniform4f(l.uKeep,0,0,0,0),c.uniform1f(l.uKeepR,0),c.uniform1f(l.uKeepSoft,0),L();let R=performance.now(),z=!1,B=()=>{},V=()=>{z||(z=!0,B(),removeEventListener(`scroll`,H,{capture:!0}),removeEventListener(`resize`,V),s.remove(),ye===U&&(ye=null))},H=()=>{r?.()||V()},U={end:V,gather:w};ye=U;let te=!0;return addEventListener(`scroll`,H,{capture:!0,passive:!0}),addEventListener(`resize`,V),c.clearColor(0,0,0,0),c.clear(c.COLOR_BUFFER_BIT),document.body.appendChild(s),B=i.drive(()=>{if(z)return!1;let i=performance.now();r?.()||(E?D():i-k>=pe&&(k=i,O()&&D())),t.keep?.isConnected&&!r?.()&&L();let a=n(i-R,w,g);if(!a)return V(),!1;U.gather=a.gather;let o=a.ring>0?g:ge(Math.abs(a.gather)*M,Math.abs(a.haze)*P,N,g);if(o<=0)return te||(te=!0,c.clearColor(0,0,0,0),c.clear(c.COLOR_BUFFER_BIT)),!0;te=!1,c.uniform1f(l.uGather,a.gather),c.uniform1f(l.uHaze,a.haze),c.uniform1f(l.uFront,a.front),c.uniform1f(l.uRing,a.ring),c.clearColor(0,0,0,0),c.clear(c.COLOR_BUFFER_BIT);let u=Math.max(0,Math.floor((e.x-_-o-1)*C)),d=Math.min(s.width,Math.ceil((e.x-_+o+1)*C)),f=Math.max(0,Math.floor((e.y-v-o-1)*C)),p=Math.min(s.height,Math.ceil((e.y-v+o+1)*C)),m=d-u<s.width||p-f<s.height;return m&&(c.enable(c.SCISSOR_TEST),c.scissor(u,s.height-p,Math.max(0,d-u),Math.max(0,p-f))),c.drawArrays(c.TRIANGLES,0,3),m&&c.disable(c.SCISSOR_TEST),!0}),{end:V,canvas:s}}function Se(){return typeof window>`u`||document.hidden||matchMedia(`(prefers-reduced-motion: reduce)`).matches?!1:!!m()&&!!ve()}function Ce(e,t={}){let n=1,r=xe(e,t,(e,t,r)=>{if(e<Z.in){let r=e/Z.in;return n=t+(1-t)*be(r)*r,{gather:n,haze:n,front:0,ring:0}}let i=e-Z.in,a=h(i/Z.run);if(a>=1)return null;let o=n*Math.max(0,1-i/Z.release)**2;return{gather:o,haze:o,front:(Z.peek+(1-Z.peek)*(1-(1-a)**2.4))*r,ring:(1-a)**1.2*be(h(i/Z.ramp))*be(h(i/Z.ringIn))}});return r&&r.end}var we=2;function Te(e,t={}){let n=0,r=0,i=0,a=0,o=!1,s=xe(e,t,(e,t,o)=>({gather:n,haze:r,front:i*o,ring:a}),()=>o);return s&&{lean:(e,t=e)=>{n=h(e,0,we),r=h(t)},ripple:(e,t)=>{i=h(e),a=h(t,0,we)},still:()=>void(o=!0),end:s.end,canvas:s.canvas}}var Ee={colorful:{colors:[[255,201,21],[126,196,255],[180,40,230],[235,100,160],[255,176,122],[154,160,255],[127,217,238]],ahead:[255,122,182],behind:[90,190,255]},green:{colors:[[53,186,0],[140,235,90],[0,196,110],[190,250,130],[40,160,60],[110,225,160],[90,210,40]],ahead:[196,255,120],behind:[0,150,70]},ocean:{colors:[[40,120,255],[90,200,255],[20,80,200],[120,230,240],[60,150,255],[150,180,255],[0,180,220]],ahead:[150,230,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[255,200,80],[240,70,90],[255,170,120],[220,90,200],[255,120,80]],ahead:[255,220,120],behind:[200,60,160]},mono:{colors:[[240,240,245],[200,205,215],[255,255,255],[170,175,190],[225,228,235],[190,195,205],[245,245,250]],ahead:[255,255,255],behind:[160,165,180]}},De={colorful:{colors:[[255,186,0],[70,160,255],[180,40,230],[235,90,150],[255,140,80],[120,110,255],[40,190,220]],ahead:[235,90,150],behind:[70,160,255]},green:{colors:[[53,186,0],[40,160,60],[0,196,110],[90,210,40],[0,150,70],[60,200,120],[70,180,20]],ahead:[53,186,0],behind:[0,150,70]},ocean:{colors:[[40,120,255],[20,80,200],[60,150,255],[0,140,220],[30,70,220],[90,130,255],[0,160,230]],ahead:[60,150,255],behind:[30,70,220]},sunset:{colors:[[255,140,60],[255,90,120],[240,150,40],[240,70,90],[255,120,80],[220,90,200],[235,100,60]],ahead:[255,140,60],behind:[200,60,160]},mono:{colors:[[150,154,162],[120,124,134],[175,178,186],[105,109,118],[140,144,152],[165,168,176],[128,132,140]],ahead:[175,178,186],behind:[100,104,112]}};function Oe(e){for(let t in Ee)if(Ee[t]===e)return De[t];return e}var ke={colour:.6,blur:.35,trail:.5};function Ae(e){let t={...e};return t.strength*=ke.colour,t.rimStrength*=ke.colour,t.hairlineOpacity*=ke.colour,t.gatherGlow*=ke.colour,t.blur*=ke.blur,t.blurBehind*=ke.trail,(e.palette===Ee.mono||e.palette===De.mono)&&(t.hairlineOpacity=0),t.palette=Oe(e.palette),t}function je(e){let t={type:e,anticipation:.5,travel:2.28,launchGap:0,linger:-.35,rimFade:3.03,returnSpeed:1.45,pull:24,inhale:56,gatherGlow:.33,gatherDots:1,amplitude:34,lensWidth:150,aberration:.78,swell:22,blur:18,blurAhead:90,blurBehind:240,lead:130,tail:300,strength:.92,rimWidth:14,rimUnevenness:1,rimStrength:.82,rimSoftness:343,cornerRadius:62,rimPulse:.6,hairlineWidth:1.5,hairlineOpacity:.9,hairlineWhite:.95,hairlineLinger:.47,hairlineFade:3,orientation:.5,particleCount:64,particleSize:1.8,particleReach:150,particleFlight:30,particleGap:24,particleLife:2.19,particleSpread:1,palette:Ee.colorful};return e===`center`?{...t,anticipation:.25,travel:3.43,rimFade:2.51,hairlineLinger:.96,strength:.6,rimStrength:.6,aberration:0,gatherGlow:0,gatherDots:0,particleCount:89,particleLife:3.93,particleSpread:.64,palette:Ee.green,cornerRadius:48,pull:14.4,inhale:33.6,amplitude:20.4,lensWidth:90,swell:13.2,blur:10.8,blurAhead:54,blurBehind:144,lead:78,tail:180,rimSoftness:205.8,particleReach:90,particleFlight:18,particleGap:11}:t}function Me(e){return e.anticipation+Math.max(e.travel*.6,e.linger+e.rimFade,e.linger+e.hairlineLinger+e.hairlineFade,e.particleLife)}function Ne(e,t,n,r){let i=(e,t,n)=>{let r=1-e;return 3*r*r*e*t+3*r*e*e*n+e*e*e};return a=>{if(a<=0)return 0;if(a>=1)return 1;let o=0,s=1;for(let t=0;t<24;t++){let t=(o+s)/2;i(t,e,n)<a?o=t:s=t}return i((o+s)/2,t,r)}}var Pe=Ne(.22,1,.36,1),Fe=[.22,1,.36,1],Ie=Pe;function Le(e){let t=e.easeX1??.22,n=e.easeY1??1,r=e.easeX2??.36,i=e.easeY2??1;return t===.22&&n===1&&r===.36&&i===1?Pe:((t!==Fe[0]||n!==Fe[1]||r!==Fe[2]||i!==Fe[3])&&(Fe=[t,n,r,i],Ie=Ne(Math.min(Math.max(t,0),1),n,Math.min(Math.max(r,0),1),i)),Ie)}var Re=Ne(.42,0,.58,1),ze=(e,t,n)=>{let r=Math.min(Math.max((n-e)/(t-e),0),1);return r*r*(3-2*r)};function Be(){return{ox:0,oy:0,tilt:0,spine:0,radius:0,moved:0,squash:1,time:0,energy:0,swell:0,width:0,height:0,gravity:0,glow:0,clearRadius:0,hairClearRadius:0,rim:0,sparkle:0,flying:0,launched:!1,hasCleared:!1,ring:!1,sideways:!1,hold:0}}var Ve=1.4,He=.22,Ue=.5,We=100,Ge=.45,Ke=.2,qe=.55;function Je(e,t,n,r,i,a,o){let s=Me(i),c=Math.min(Math.max(e,0),1)*s,l=c-i.anticipation,u=ze(0,Math.max(i.anticipation,.001),c),d=Math.min(Math.max(l/i.travel,0),1),f=Le(i)(d),p=i.type===`center`,m=i.type===`horizontal`,h=p?1:Ve,g=t.x+t.w/2,_=t.y+t.h/2,v=Math.min(t.w,t.h)/2,y=m?t.h:t.w,b=p?0:Math.max(0,y/2-v),x=m?Math.PI/2:0,S=Math.cos(x),C=Math.sin(x),w=0;if(!p&&a){let e=m?a.y-_:a.x-g;w=Math.min(Math.max(e/Math.max(y/2,1),-1),1)}let T=w*y/2*i.orientation,E=w*i.orientation*Ge,D=x+E,O=ze(0,.45,f),k=Math.cos(D),A=Math.sin(D),j=0;for(let e=0;e<4;e++){let t=(e&1?n:0)-g-T*S,i=(e&2?r:0)-_-T*C;j=Math.max(j,Math.hypot((k*t+A*i)*h,-A*t+k*i))}let M=j+(i.swell+60)*h,N=1-ze(Ke,qe,d),P=v+Math.max(i.launchGap,0),ee=l<0?P+i.inhale*(1-u):P+(M+We-P)*f,F=Math.min(Ue*Math.max(i.gatherGlow,0),1),I=v-i.rimSoftness,L=j+(i.rimSoftness+i.swell)*h,R=o??Be(),z=ze(0,.1,f);return R.ox=g+T*z*S,R.oy=_+T*z*C,R.tilt=x+E*z,R.spine=b*(1-O),R.radius=ee,R.moved=f,R.squash=1+(h-1)*ze(0,.5,f),R.time=c,R.energy=ze(0,.05,d)*N,R.swell=i.swell*ze(0,.3,f),R.width=n,R.height=r,R.gravity=i.pull*u*(1-ze(0,He,l)),R.glow=l<0?F*u:(F+(1-F)*ze(0,.07,d))*N,R.clearRadius=I+(L-I)*Re((l-i.linger)/Math.max(i.rimFade,.01)),R.hairClearRadius=I+(L-I)*Re((l-i.linger-i.hairlineLinger)/Math.max(i.hairlineFade,.01)),R.rim=i.rimStrength*ze(0,.1,d)*(1-ze(.9,1,c/s)),R.sparkle=ze(0,Math.max(i.anticipation,.001)*.35,c),R.flying=Math.max(l,0),R.launched=l>0,R.hasCleared=ee>M,R.ring=p,R.sideways=m,R.hold=p?v:0,R}var Ye=new Float32Array(21),Xe=(e,t,n)=>{let r=Math.sin(e*t+n)*43758.5453;return r-Math.floor(r)};function Ze(e,t,n,r,i){let a=4*(Math.max(t/2-r,0)+Math.max(n/2-r,0)+.5*Math.PI*r),o=Ye;for(let t=0;t<7;t++){let n=Xe(t,12.9898,1.3),r=Xe(t,78.233,4.1),s=Xe(t,39.425,2.7),c=a*(t+.35*n)/7+e*(-22+44*r)*(1+2*i),l=a/7*(.2+.25*s),u=(.25+.3*i)*Math.sin(e*(1.1+1.2*n)*(1+i)+t*2.4);o[t*3]=c,o[t*3+1]=l,o[t*3+2]=(.2+2.6*r)*(1+u)}return o}var Qe=.22,$e=.3,et=(e,t,n)=>{let r=Math.sin(e*12.9898+t*78.233+n*37.719)*43758.5453;return r-Math.floor(r)};function tt(e){let t=[];for(let n=0;n<Math.round(e.particleCount);n++){let r=n+1,i=e=>r*e%1,a=i(.5497004779);t.push({index:r,column:(i(.7548776662)*2-1)*.92,heading:i(.7548776662)*2*Math.PI,pace:.35+.72*Math.sqrt(i(.8191725134)),drift:15+50*i(.6710436067),sway:3+11*i(.4142135624),swayRate:2.5+3.5*i(.7320508076),twinkleRate:8+12*i(.2360679775),phase:i(.6180339887)*2*Math.PI,life:e.particleLife*(.4+.6*i(.6457513111)),size:e.particleSize*(.55+.45*a*a),brightness:.3+.7*i(.6055512755),hop:.16+.14*i(.1231056256),hopOffset:i(.472135955)})}return t}function nt(e,t,n,r,i={x:0,y:0,a:0}){let a=.5+.5*Math.sin(t.time*e.twinkleRate+e.phase),o=e.brightness*(.7+.3*a),s=Math.min(Math.max(r.particleSpread,0),1),c=n.x+n.w/2,l=n.y+n.h/2;if(!t.launched){let a=t.time/e.hop+e.hopOffset,s=Math.floor(a),u=a-s,d=ze(0,.25,u)*(1-ze(.55,1,u)),f=1-ze(r.anticipation*.75,r.anticipation,t.time),p=t.sparkle*d*f*o*r.gatherDots;if(t.ring){let t=et(e.index,s,1)*2*Math.PI,a=Math.min(n.w,n.h)/2+r.particleGap+r.particleFlight,o=a+Math.max(r.particleReach-a,0)*et(e.index,s,2)-r.particleFlight*u*u;return i.x=c+Math.cos(t)*o,i.y=l+Math.sin(t)*o,i.a=p,i}let m=(t.sideways?n.h:n.w)/2,h=(t.sideways?n.w:n.h)/2,g=(et(e.index,s,1)*2-1)*(m+24),_=r.particleGap+r.particleFlight,v=_+Math.max(r.particleReach-_,0)*et(e.index,s,2),y=Math.min(n.w,n.h)/2,b=h+v,x=Math.min(Math.max(g,-m+y),m-y),S=t.sideways?c+b:c+g,C=t.sideways?l+g:l-b,w=(t.sideways?c+h:c+x)-S,T=(t.sideways?l+x:l-h)-C,E=Math.max(Math.hypot(w,T),1),D=r.particleFlight*u*u;return i.x=S+w/E*D,i.y=C+T/E*D,i.a=p,i}let u=(1-ze(e.life*.55,e.life,t.flying))*o,d=e.sway*Math.sin(e.swayRate*t.flying+e.phase)*Math.min(t.flying/.25,1);if(t.ring){let r=Math.min(n.w,n.h)/2,a=r+((t.radius-r)*e.pace+e.drift*t.flying)*s,o=Math.cos(e.heading),c=Math.sin(e.heading);return i.x=t.ox+o*a-c*d,i.y=t.oy+c*a+o*d,i.a=u,i}let f=Math.min(n.w,n.h)/2,p=1+Qe*t.moved*e.pace*s,m=e.column*(t.sideways?n.h:n.w)/2*p+d,h=(f+(t.radius-f)*e.pace*s)*(1-$e*e.column*e.column)+e.drift*t.flying*s,g=Math.cos(t.tilt),_=Math.sin(t.tilt);return i.x=t.ox+g*m+_*h,i.y=t.oy+_*m-g*h,i.a=u,i}function rt(e){let t=e=>{let t=e/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4},[n,r,i]=[t(e[0]),t(e[1]),t(e[2])],a=Math.cbrt(.4122214708*n+.5363325363*r+.0514459929*i),o=Math.cbrt(.2119034982*n+.6806995451*r+.1073969566*i),s=Math.cbrt(.0883024619*n+.2817188376*r+.6299787005*i);return[.2104542553*a+.793617785*o-.0040720468*s,1.9779984951*a-2.428592205*o+.4505937099*s,.0259040371*a+.7827717662*o-.808675766*s]}var it=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,at=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uSigma;
out vec4 outColor;
void main() {
  float r = ceil(uSigma * 3.0);
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (float i = -48.0; i <= 48.0; i += 1.0) {
    if (abs(i) > r) continue;
    float w = exp(-0.5 * i * i / (uSigma * uSigma));
    acc += texture(uTex, vUv + uStep * i) * w;
    wsum += w;
  }
  outColor = acc / wsum;
}`,ot=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uLod;
out vec4 outColor;
void main() { outColor = textureLod(uTex, vUv, uLod); }`,st=`#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uPx;
uniform float uF[19];
uniform sampler2D uC0;
uniform sampler2D uC1;
uniform sampler2D uC2;
uniform sampler2D uR0;
uniform sampler2D uR1;
uniform sampler2D uR2;
uniform int uContent;
uniform int uRevealed;
uniform int uLens;
uniform int uLive;
uniform int uSame;
uniform int uRound;
uniform float uFloor;
uniform float uRelease;
uniform float uAmplitude;
uniform float uLensWidth;
uniform float uAberration;
uniform float uBlur;
uniform float uBlurAhead;
uniform float uBlurBehind;
uniform float uNear;
uniform vec3 uPal[9];
uniform int uPalCount;
uniform vec3 uAhead;
uniform vec3 uBehind;
uniform float uLead;
uniform float uTail;
uniform float uStrength;
uniform float uRimWidth;
uniform float uRimSoftness;
uniform float uCorner;
uniform float uUneven;
uniform float uPulse;
uniform float uHairW;
uniform float uHairO;
uniform float uHairWhite;
uniform float uLight;
uniform vec3 uLumps[7];
out vec4 outColor;

const float coverZone = ${60 .toFixed(1)};
const float PI = 3.14159265;

struct Field { float d; vec2 n; vec2 q; vec2 raw; float g; };

float heldAt(vec2 p) {
  if (uF[16] <= 0.0) return 1.0;
  return smoothstep(uF[16] * 0.9, uF[16] * 1.8, length(p - vec2(uF[0], uF[1])));
}

Field fieldAt(vec2 p) {
  vec2 raw = p - vec2(uF[0], uF[1]);
  float cs = cos(uF[14]), sn = sin(uF[14]);
  vec2 q = vec2(cs * raw.x + sn * raw.y, -sn * raw.x + cs * raw.y);
  float spine = uF[2], radius = uF[3], squash = uF[4], time = uF[5], swell = uF[7];
  float mx = q.x * squash;
  vec2 v = vec2(max(abs(mx) - spine, 0.0), q.y);
  float l = max(length(v), 1e-3);
  vec2 grad = vec2(v.x * sign(q.x) * squash, v.y) / l;
  float g = max(length(grad), 1e-3);
  float bend;
  if (uF[15] > 0.5) {
    float a = atan(q.y, q.x);
    bend = 0.62 * sin(2.0 * a + time * 1.1) + 0.38 * sin(3.0 * a - time * 1.5 + 1.7);
  } else {
    float s = mx * 0.0058;
    bend = 0.62 * sin(s + time * 1.1) + 0.38 * sin(s * 2.1 - time * 1.5 + 1.7);
  }
  vec2 n = grad / g;
  Field o;
  o.d = (l - radius) / g + swell * bend;
  o.n = vec2(cs * n.x - sn * n.y, sn * n.x + cs * n.y);
  o.q = q;
  o.raw = raw;
  o.g = g;
  return o;
}

/* The progressive blur, as the stacked blurred copies: near over sharp, far
   over that, each taking over where the last ends.

   Every read names its level. These calls sit inside branches that differ
   from one pixel to the next, where the derivatives a plain texture() picks
   its mip level from are undefined: along each branch's boundary it would
   read a far smaller level, and draw the boundary as a thin dotted line. */
vec3 side(sampler2D a, sampler2D b, sampler2D c, vec2 s, float tn, float tf) {
  vec2 uv = clamp(s, vec2(0.5), uSize - 0.5) / uSize;
  vec3 col = textureLod(a, uv, 0.0).rgb;
  if (tn > 0.0) col = mix(col, textureLod(b, uv, 0.0).rgb, tn);
  if (tf > 0.0) col = mix(col, textureLod(c, uv, 0.0).rgb, tf);
  return col;
}

const vec3 spectrum[5] = vec3[5](
  vec3(0.571, 0.0, 0.0), vec3(0.343, 0.206, 0.0), vec3(0.086, 0.588, 0.086), vec3(0.0, 0.206, 0.343), vec3(0.0, 0.0, 0.571)
);

vec3 lensed(int which, vec2 s, vec2 split, float tn, float tf) {
  if (dot(split, split) < 0.0625) {
    return which == 0 ? side(uC0, uC1, uC2, s, tn, tf) : side(uR0, uR1, uR2, s, tn, tf);
  }
  vec3 o = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float along = float(i) / 4.0 * 2.0 - 1.0;
    vec3 c = which == 0 ? side(uC0, uC1, uC2, s + split * along, tn, tf) : side(uR0, uR1, uR2, s + split * along, tn, tf);
    o += c * spectrum[i];
  }
  return o;
}

float continuousRectSDF(vec2 p, vec2 halfSize, float radius) {
  float a = min(radius * 1.528665, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - a);
  if (q.x <= 0.0 || q.y <= 0.0) return max(abs(p.x) - halfSize.x, abs(p.y) - halfSize.y);
  const float n = 3.26;
  vec2 u = q / a;
  float norm = pow(pow(u.x, n) + pow(u.y, n), 1.0 / n);
  vec2 gg = pow(u / max(norm, 1e-4), vec2(n - 1.0));
  return (norm - 1.0) * a / max(length(gg), 1e-3);
}

/* The area's edge: the continuous corners of an iOS screen, or the circular
   ones CSS draws. */
float edgeSDF(vec2 p, vec2 halfSize, float radius) {
  if (uRound == 0) return continuousRectSDF(p, halfSize, radius);
  float r = min(radius, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 perimeterAt(vec2 p, vec2 halfSize, float r) {
  float ex = max(halfSize.x - r, 0.0);
  float ey = max(halfSize.y - r, 0.0);
  float arc = 0.5 * PI * r;
  float P = 4.0 * (ex + ey + arc);
  float ax = abs(p.x), ay = abs(p.y);
  if (ax > ex && ay > ey) {
    vec2 v = p - vec2(sign(p.x) * ex, sign(p.y) * ey);
    float a, base;
    if (p.x >= 0.0 && p.y < 0.0) { a = atan(v.x, -v.y); base = ex; }
    else if (p.x >= 0.0) { a = atan(v.y, v.x); base = ex + arc + 2.0 * ey; }
    else if (p.y >= 0.0) { a = atan(-v.x, v.y); base = 3.0 * ex + 2.0 * arc + 2.0 * ey; }
    else { a = atan(-v.y, -v.x); base = 3.0 * ex + 3.0 * arc + 4.0 * ey; }
    return vec2(base + r * clamp(a, 0.0, 0.5 * PI), P);
  }
  bool sideHit = ax > ex ? true : (ay > ey ? false : (halfSize.x - ax) < (halfSize.y - ay));
  if (sideHit) return vec2(p.x >= 0.0 ? ex + arc + (p.y + ey) : 3.0 * ex + 3.0 * arc + 2.0 * ey + (ey - p.y), P);
  return vec2(p.y < 0.0 ? (p.x >= 0.0 ? p.x : P + p.x) : ex + 2.0 * arc + 2.0 * ey + (ex - p.x), P);
}

float rimThickness(float s, float P) {
  float t = 0.08;
  for (int i = 0; i < 7; i++) {
    float ds = s - uLumps[i].x;
    ds -= P * floor(ds / P + 0.5);
    float k = ds / uLumps[i].y;
    t += uLumps[i].z * exp(-k * k);
  }
  return t / 1.0498;
}

float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }

vec3 paletteAt(float u) {
  float x = fract(u) * float(uPalCount);
  int i = min(int(x), uPalCount - 1);
  int j = i + 1 == uPalCount ? 0 : i + 1;
  float m = fract(x);
  m = m * m * (3.0 - 2.0 * m);
  return mix(uPal[i], uPal[j], m);
}

vec3 oklabToSRGB(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  vec3 lin = clamp(vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ), 0.0, 1.0);
  return mix(12.92 * lin, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), lin));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * (uSize.x / uPx.x);

  if (uLive == 0) {
    outColor = vec4(uRevealed == 1 ? textureLod(uR0, p / uSize, 0.0).rgb : textureLod(uC0, p / uSize, 0.0).rgb, 1.0);
    return;
  }

  Field w = fieldAt(p);
  float energy = uF[6], gravity = uF[10];
  float held = heldAt(p);

  // ─── The two screens, through the swell (waveLens) ───
  vec2 s = p;
  vec2 split = vec2(0.0);
  if (uLens == 1) {
    float u = w.d / (uLensWidth * (w.d > 0.0 ? 0.85 : 1.5));
    float lift = exp(-u * u);
    float r = max(length(w.raw), 1.0);
    vec2 swollen = w.n * energy * uAmplitude * lift * held;
    vec2 inward = w.raw / r;
    s = p - swollen + inward * gravity * exp(-r / 900.0) * held;
    split = (swollen - inward * gravity * exp(-r / 240.0) * held) * uAberration;
  }
  // The progressive blur, read where the pixel is (waveBlurMask).
  float bu = w.d / (w.d > 0.0 ? uBlurAhead : uBlurBehind);
  float radius = energy * uBlur * exp(-bu * bu) * held;
  float tn = clamp(radius / max(uNear, 1e-3), 0.0, 1.0);
  tn = tn * tn * (3.0 - 2.0 * tn);
  float tf = clamp((radius - uNear) / max(uBlur - uNear, 1e-3), 0.0, 1.0);
  tf = tf * tf * (3.0 - 2.0 * tf);

  float cover = 1.0;
  if (uContent == 1 && uF[17] > 0.5) cover = smoothstep(-coverZone, coverZone, w.d);
  if (uContent == 0) cover = 0.0;

  // How much of this pixel the canvas owns. All of it when opaque; over a
  // page, only what the wave changes: where the lens moves, splits or blurs
  // the screen, and where the revealed screen has taken over from the
  // content the page is still showing. Each reaches 1 well before its
  // effect can be seen, so the hand-over to the page has no seam.
  float own = uFloor;
  if (own < 1.0) {
    float moved = max(smoothstep(0.03, 0.4, length(s - p)), smoothstep(0.03, 0.4, length(split)));
    own = max(own, max(moved, smoothstep(0.0, 0.6, radius)));
    // (Ours, for a whole page: behind the front the page itself is the revealed screen already, so
    // the canvas lets go of it uRelease points behind the front. 0: it keeps all of it, as the package does.)
    float kept = uRelease > 0.0 ? smoothstep(-uRelease - 40.0, -uRelease, w.d) : 1.0;
    if (uSame == 0 && uContent == 1) own = max(own, (1.0 - smoothstep(0.9, 1.0, cover)) * kept);
  }

  vec3 col = vec3(0.0);
  if (own > 0.0) {
    if (uSame == 1) {
      col = lensed(0, s, split, tn, tf);
    } else {
      bool showRevealed = uRevealed == 1 && w.d <= coverZone + 6.0 && cover < 1.0;
      if (showRevealed) col = lensed(1, s, split, tn, tf);
      if (cover > 0.0) col = mix(col, lensed(0, s, split, tn, tf), cover);
    }
  }

  // ─── The colour (waveBand) ───
  float d = w.d, time = uF[5], glow = uF[11], rim = uF[13];
  vec2 c = p - uSize * 0.5;
  float inset = max(-edgeSDF(c, uSize * 0.5, uCorner), 0.0);
  bool nearEdge = rim > 0.0 && inset < max(uRimWidth * 2.2 * (1.0 + 1.9 * uUneven), uHairW * 0.5 + 0.75);
  if (glow <= 0.0 && !nearEdge) {
    outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own);
    return;
  }
  bool ring = uF[15] > 0.5;
  float turn = atan(w.q.y, w.q.x);
  float along = w.q.x * 0.0068;
  float lobes = ring
    ? 0.5 + 0.5 * sin(2.0 * turn + time * 1.4) * cos(turn - time * 0.7 + 1.2)
    : 0.5 + 0.5 * sin(along * 1.3 + time * 1.4) * cos(along * 0.6 - time * 0.7 + 1.2);
  float bandA = 0.0;
  if (glow > 0.0 && d < uLead) {
    if (d >= 0.0) {
      float k = 1.0 - d / uLead;
      bandA = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    } else {
      bandA = pow(1.0 - clamp(-d / (uTail * mix(0.6, 1.3, lobes)), 0.0, 1.0), 2.3);
    }
    bandA *= glow * uStrength * mix(0.6, 1.0, exp(-inset / 140.0)) * held;
  }
  float aroundA = atan(c.y / uSize.y, c.x / uSize.x);
  float rimA = 0.0;
  float hairA = 0.0;
  float shimmer = 0.5;
  if (nearEdge) {
    vec2 edge = perimeterAt(c, uSize * 0.5, uCorner);
    float thickness = 1.0;
    if (uUneven > 0.0) thickness = max(1.0 + (rimThickness(edge.x, edge.y) - 1.0) * uUneven, 0.04);
    float hk = inset / (uRimWidth * thickness);
    float hug = exp(-hk * hk);
    float reached = 1.0 - smoothstep(-uLead * 0.7, uLead * 0.5, d);
    float kept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[12]) / w.g);
    shimmer = 0.5 + 0.5 * sin(time * 3.4 - edge.x / edge.y * 4.0 * PI);
    rimA = hug * reached * kept * rim * mix(1.0, 0.7 + 0.3 * shimmer, uPulse);
    if (uHairW > 0.0) {
      float line = 1.0 - smoothstep(uHairW * 0.5, uHairW * 0.5 + 0.75, inset);
      float hairKept = smoothstep(-uRimSoftness, uRimSoftness, d + (uF[3] - uF[18]) / w.g);
      hairA = line * reached * hairKept * rim * uHairO
        * mix(0.5, 1.0, smoothstep(0.1, 1.5, thickness))
        * mix(1.0, 0.55 + 0.45 * shimmer, uPulse);
    }
  }
  float a = 1.0 - (1.0 - bandA) * (1.0 - rimA);
  float total = 1.0 - (1.0 - a) * (1.0 - hairA);
  if (total <= 0.0005) {
    outColor = vec4((col + dither(gl_FragCoord.xy) / 255.0) * own, own);
    return;
  }
  float flow = 0.62 + (ring ? turn / (2.0 * PI) : along * 0.2) + time * 0.13 + d * 0.0015 + (ring ? 0.0 : 0.05 * sin(w.q.y * 0.009 + time));
  vec3 lab = paletteAt(flow);
  lab = mix(lab, uAhead, 0.5 * exp(-pow(abs((d - 30.0) / 50.0), 2.0)));
  lab = mix(lab, uBehind, 0.5 * exp(-pow(abs((d + 84.0) / 72.0), 2.0)));
  lab.yz *= 1.22;
  // the near-white core just behind the front: a glow on a dark screen, a milky ring on a light one
  lab = mix(lab, vec3(0.99, 0.0, 0.0), 0.7 * (1.0 - uLight) * exp(-pow(abs((d + 8.0) / 26.0), 2.0)));
  vec3 rimLab = paletteAt(aroundA / (2.0 * PI) + time * (0.12 + 0.25 * uPulse) + inset * 0.0012);
  rimLab.yz *= 1.1;
  lab = mix(lab, rimLab, rimA / (rimA + bandA + 1e-4));
  vec3 rgb = oklabToSRGB(lab);
  if (hairA > 0.0) {
    // the edge line leans to white on a dark surface, to near-black on a light one
    vec3 hair = mix(oklabToSRGB(rimLab), mix(vec3(1.0), vec3(0.05), uLight), uHairWhite * (0.5 + 0.5 * shimmer));
    rgb = (rgb * a * (1.0 - hairA) + hair * hairA) / total;
  }
  float noise = dither(gl_FragCoord.xy) * 2.0 / 255.0;
  // The colour over the screens, as the band view over the transition —
  // premultiplied, so it lies as well over the page where the canvas is clear.
  float over = clamp(total + noise, 0.0, 1.0);
  outColor = vec4(col * own * (1.0 - over) + clamp(rgb + noise, 0.0, 1.0) * over, 1.0 - (1.0 - own) * (1.0 - over));
}`,ct=`#version 300 es
in vec3 aDot;
uniform vec2 uSize;
uniform float uPoint;
out float vA;
void main() {
  vec2 clip = vec2(aDot.x / uSize.x * 2.0 - 1.0, 1.0 - aDot.y / uSize.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = uPoint;
  vA = aDot.z;
}`,lt=`#version 300 es
precision highp float;
in float vA;
uniform float uScale;
uniform float uPoint;
uniform float uLight;
out vec4 outColor;
void main() {
  float a = fract(vA);
  float size = floor(vA) / 10.0;
  float r = length(gl_PointCoord - 0.5) * uPoint;
  float edge = size * uScale * 0.5;
  float cov = clamp(edge - r + 0.5, 0.0, 1.0);
  // white particles on a dark surface, near-black on a light one
  outColor = vec4(mix(vec3(1.0), vec3(0.05), uLight) * a * cov, a * cov);
}`;function ut(e,t,n){let r=e.createShader(t);if(e.shaderSource(r,n),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS))throw Error(`${t===e.VERTEX_SHADER?`vertex`:`fragment`} shader: ${e.isContextLost()?`context lost`:e.getShaderInfoLog(r)}`);return r}function dt(e,t,n){let r=e.createProgram();if(e.attachShader(r,ut(e,e.VERTEX_SHADER,t)),e.attachShader(r,ut(e,e.FRAGMENT_SHADER,n)),e.bindAttribLocation(r,0,`aPos`),e.bindAttribLocation(r,0,`aDot`),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw Error(e.getProgramInfoLog(r)||`link`);let i=new Map;return{p:r,loc:t=>(i.has(t)||i.set(t,e.getUniformLocation(r,t)),i.get(t))}}var ft=[`uC0`,`uC1`,`uC2`,`uR0`,`uR1`,`uR2`],pt=7;function mt(e){let t=e;return{w:t.naturalWidth||t.videoWidth||t.displayWidth||t.width||1,h:t.naturalHeight||t.videoHeight||t.displayHeight||t.height||1}}var ht=class{canvas;gl;quad;dots;main;blur;copy;dot;screens={content:null,revealed:null};blank=null;sizePt={w:1,h:1};farBlur=-1;field=new Float32Array(19);dotsSize=0;pal=new Float32Array(27);palKey=null;ahead=new Float32Array(3);behind=new Float32Array(3);alpha;ok;constructor(e,t={}){this.canvas=e,this.alpha=!!t.alpha;let n=e.getContext(`webgl2`,{antialias:!1,premultipliedAlpha:!0,alpha:this.alpha,depth:!1,stencil:!1,preserveDrawingBuffer:!1});this.ok=!!n,this.gl=n,n?(this.main=dt(n,it,st),this.blur=dt(n,it,at),this.copy=dt(n,it,ot),this.dot=dt(n,ct,lt),this.quad=n.createBuffer(),n.bindBuffer(n.ARRAY_BUFFER,this.quad),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),n.STATIC_DRAW),this.dots=n.createBuffer()):(this.quad=this.dots=null,this.main=this.blur=this.copy=this.dot=null)}get lost(){return!this.ok||this.gl.isContextLost()}get maxTextureSize(){return this.ok?this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE):0}has(e){return!!this.screens[e]}texture(e,t,n,r=!1){let i=this.gl,a=i.createTexture();return i.bindTexture(i.TEXTURE_2D,a),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n?i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,n):i.texImage2D(i.TEXTURE_2D,0,i.RGBA,e,t,0,i.RGBA,i.UNSIGNED_BYTE,null),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,r?i.LINEAR_MIPMAP_LINEAR:i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),r&&i.generateMipmap(i.TEXTURE_2D),a}target(e,t){let n=this.gl,r=this.texture(e,t),i=n.createFramebuffer();return n.bindFramebuffer(n.FRAMEBUFFER,i),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,r,0),{tex:r,fb:i,w:e,h:t}}drop(e){e&&(this.gl.deleteTexture(e.tex),this.gl.deleteFramebuffer(e.fb))}quadDraw(e){let t=this.gl;t.useProgram(e.p),t.bindBuffer(t.ARRAY_BUFFER,this.quad),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.drawArrays(t.TRIANGLE_STRIP,0,4)}blurred(e,t,n,r,i){let a=this.gl,o=r*(t/this.sizePt.w),s=Math.max(1,Math.round(o/5)),c=Math.max(1,Math.round(t/s)),l=Math.max(1,Math.round(n/s)),u=i;u&&u.w===c&&u.h===l||(this.drop(u),u=this.target(c,l));let d=this.scratch(c,l);a.viewport(0,0,c,l),a.bindFramebuffer(a.FRAMEBUFFER,u.fb),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,e),a.useProgram(this.copy.p),a.uniform1i(this.copy.loc(`uTex`),0),a.uniform1f(this.copy.loc(`uLod`),Math.log2(s)),this.quadDraw(this.copy);let f=o/s;return a.useProgram(this.blur.p),a.uniform1i(this.blur.loc(`uTex`),0),a.uniform1f(this.blur.loc(`uSigma`),Math.max(f,.01)),a.bindFramebuffer(a.FRAMEBUFFER,d.fb),a.bindTexture(a.TEXTURE_2D,u.tex),a.uniform2f(this.blur.loc(`uStep`),1/c,0),this.quadDraw(this.blur),a.bindFramebuffer(a.FRAMEBUFFER,u.fb),a.bindTexture(a.TEXTURE_2D,d.tex),a.uniform2f(this.blur.loc(`uStep`),0,1/l),this.quadDraw(this.blur),a.bindFramebuffer(a.FRAMEBUFFER,null),u}scratches=new Map;scratch(e,t){let n=`${e}x${t}`,r=this.scratches.get(n);return r||(r=this.target(e,t),this.scratches.set(n,r)),r}setScreen(e,t,n,r,i=`content`){if(!this.ok)return;let a=this.gl,{w:o,h:s}=mt(e);this.sizePt.w=t,this.sizePt.h=n;let c=this.screens[i];c&&(c.w!==o||c.h!==s)&&(this.dropScreen(c),c=null),c?(a.bindTexture(a.TEXTURE_2D,c.sharp),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,e),a.generateMipmap(a.TEXTURE_2D)):c={sharp:this.texture(o,s,e,!0),near:null,far:null,w:o,h:s},c.near=this.blurred(c.sharp,c.w,c.h,pt,c.near),c.far=this.blurred(c.sharp,c.w,c.h,Math.max(r,pt),c.far),this.screens[i]=c,this.farBlur=r}setSize(e,t){this.sizePt.w=Math.max(e,1),this.sizePt.h=Math.max(t,1)}clearScreen(e){this.ok&&(this.dropScreen(this.screens[e]),this.screens[e]=null)}dropScreen(e){e&&(this.gl.deleteTexture(e.sharp),this.drop(e.near),this.drop(e.far))}patchScreen(e,t,n,r){if(!this.ok)return;let i=this.screens[e];if(!i)return;let{w:a,h:o}=mt(t);if(n<0||r<0||n+a>i.w||r+o>i.h)return;let s=this.gl;s.bindTexture(s.TEXTURE_2D,i.sharp),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.texSubImage2D(s.TEXTURE_2D,0,n,r,s.RGBA,s.UNSIGNED_BYTE,t),s.generateMipmap(s.TEXTURE_2D)}reblur(e){if(!this.ok)return;let t=this.screens[e];t&&(t.near=this.blurred(t.sharp,t.w,t.h,pt,t.near),t.far=this.blurred(t.sharp,t.w,t.h,Math.max(this.farBlur,pt),t.far))}setBlur(e){if(this.ok&&e!==this.farBlur){this.farBlur=e;for(let t of[this.screens.content,this.screens.revealed])t&&(t.far=this.blurred(t.sharp,t.w,t.h,Math.max(e,pt),t.far))}}clear(){if(!this.ok)return;let e=this.gl;e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,this.canvas.width,this.canvas.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT)}blankTexture(){if(!this.blank){let e=this.gl;this.blank=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.blank),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST)}return this.blank}render(e,t,n,r,i={}){if(!this.ok)return;let a=this.screens.content;if(!a&&!this.alpha)return;if(!e&&this.alpha){this.clear();return}let o=i.same?a:this.screens.revealed??a,s=this.gl,c=this.canvas.width,l=this.canvas.height;s.bindFramebuffer(s.FRAMEBUFFER,null),s.viewport(0,0,c,l),s.disable(s.BLEND);let u=this.main;s.useProgram(u.p);let d=a?null:this.blankTexture();for(let e=0;e<6;e++){let t=e<3?a:o,n=t?e%3==0?t.sharp:e%3==1?t.near.tex:t.far.tex:d;s.activeTexture(s.TEXTURE0+e),s.bindTexture(s.TEXTURE_2D,n),s.uniform1i(u.loc(ft[e]),e)}s.uniform2f(u.loc(`uSize`),this.sizePt.w,this.sizePt.h),s.uniform2f(u.loc(`uPx`),c,l);let f=!!e;if(s.uniform1i(u.loc(`uLive`),+!!f),!e){s.uniform1i(u.loc(`uRevealed`),0),this.quadDraw(u);return}let p=a?Math.min(Math.max(i.gain??1,0),1):0,m=e.energy*p,h=e.gravity*p,g=this.field;g[0]=e.ox,g[1]=e.oy,g[2]=e.spine,g[3]=e.radius,g[4]=e.squash,g[5]=e.time,g[6]=m,g[7]=e.swell,g[8]=e.width,g[9]=e.height,g[10]=h,g[11]=e.glow,g[12]=e.clearRadius,g[13]=e.rim,g[14]=e.tilt,g[15]=+!!e.ring,g[16]=e.hold,g[17]=+!!e.launched,g[18]=e.hairClearRadius,s.uniform1fv(u.loc(`uF`),g);let _=m>0;s.uniform1i(u.loc(`uContent`),+!e.hasCleared),s.uniform1i(u.loc(`uRevealed`),+!!e.launched),s.uniform1i(u.loc(`uLens`),_||h>0?1:0),s.uniform1i(u.loc(`uSame`),i.same||o===a?1:0),s.uniform1i(u.loc(`uRound`),+!!i.round),s.uniform1f(u.loc(`uFloor`),Math.min(Math.max(i.floor??+!this.alpha,0),1)),s.uniform1f(u.loc(`uRelease`),Math.max(i.release??0,0)),s.uniform1f(u.loc(`uAmplitude`),t.amplitude),s.uniform1f(u.loc(`uLensWidth`),t.lensWidth),s.uniform1f(u.loc(`uAberration`),t.aberration),s.uniform1f(u.loc(`uBlur`),_?Math.max(t.blur,pt):0),s.uniform1f(u.loc(`uBlurAhead`),t.blurAhead),s.uniform1f(u.loc(`uBlurBehind`),t.blurBehind),s.uniform1f(u.loc(`uNear`),pt);let v=Math.min(t.palette.colors.length,9);if(this.palKey!==t.palette){this.palKey=t.palette;for(let e=0;e<v;e++)this.pal.set(rt(t.palette.colors[e]),e*3);this.ahead.set(rt(t.palette.ahead)),this.behind.set(rt(t.palette.behind))}if(s.uniform3fv(u.loc(`uPal`),this.pal),s.uniform1i(u.loc(`uPalCount`),Math.max(v,1)),s.uniform3fv(u.loc(`uAhead`),this.ahead),s.uniform3fv(u.loc(`uBehind`),this.behind),s.uniform1f(u.loc(`uLead`),t.lead),s.uniform1f(u.loc(`uTail`),t.tail),s.uniform1f(u.loc(`uStrength`),t.strength),s.uniform1f(u.loc(`uRimWidth`),t.rimWidth),s.uniform1f(u.loc(`uRimSoftness`),t.rimSoftness),s.uniform1f(u.loc(`uCorner`),t.cornerRadius),s.uniform1f(u.loc(`uUneven`),t.rimUnevenness),s.uniform1f(u.loc(`uPulse`),t.rimPulse),s.uniform1f(u.loc(`uHairW`),t.hairlineWidth),s.uniform1f(u.loc(`uHairO`),t.hairlineOpacity),s.uniform1f(u.loc(`uHairWhite`),t.hairlineWhite),s.uniform1f(u.loc(`uLight`),+!!i.light),s.uniform3fv(u.loc(`uLumps`),n),this.quadDraw(u),r&&r.count>0){let e=this.dot;s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE_MINUS_SRC_ALPHA),s.useProgram(e.p),s.uniform2f(e.loc(`uSize`),this.sizePt.w,this.sizePt.h);let n=c/this.sizePt.w;s.uniform1f(e.loc(`uScale`),n),s.uniform1f(e.loc(`uLight`),+!!i.light),s.uniform1f(e.loc(`uPoint`),Math.ceil((t.particleSize+1)*n)+2),s.bindBuffer(s.ARRAY_BUFFER,this.dots),this.dotsSize<r.data.length&&(s.bufferData(s.ARRAY_BUFFER,r.data.byteLength,s.DYNAMIC_DRAW),this.dotsSize=r.data.length),s.bufferSubData(s.ARRAY_BUFFER,0,r.data,0,r.count*3),s.enableVertexAttribArray(0),s.vertexAttribPointer(0,3,s.FLOAT,!1,0,0),s.drawArrays(s.POINTS,0,r.count),s.disable(s.BLEND)}}prime(e,t,n,r,i={}){if(!this.ok)return;let a=this.gl;a.enable(a.SCISSOR_TEST),a.scissor(0,0,1,1),this.render(e,t,n,r,i),a.disable(a.SCISSOR_TEST),this.clear()}dispose(){if(!this.ok)return;let e=this.gl;this.dropScreen(this.screens.content),this.dropScreen(this.screens.revealed),this.screens={content:null,revealed:null},this.blank&&e.deleteTexture(this.blank),this.blank=null;for(let e of this.scratches.values())this.drop(e);this.scratches.clear();for(let t of[this.main,this.blur,this.copy,this.dot])e.deleteProgram(t.p);e.deleteBuffer(this.quad),e.deleteBuffer(this.dots)}},gt=[`top`,`bottom`,`left`,`right`,`center`],_t={look:`wave`,wave:{},letGo:240,from:`top`,colors:null,edge:0,tones:1,soft:0,dusk:0,wake:600,line:30,dots:.5,linger:.5,drag:.2,dragCurve:3,dragHaze:1,warm:3e3,gather:1500,hold:1.35,strike:1.8,sink:0,beat:0,snap:700,ripple:1,rippleRun:900,release:1200,run:1700,ramp:140,peek:.08,tight:15,curve:.4,alpha:1.1,brightness:1.8,dim:1.8,swell:.3,palette:{a:[.3868,.4775,.9051],b:[.3987,.2431,.0931],c:[.5,.5,.5],d:[.4333,.0268,.7671]}},vt=`
html[data-sweep] { view-transition-name: root !important; }
html[data-sweep] [data-sweep-unnamed] { view-transition-name: none !important; }
html[data-sweep] [data-glass-gather] { view-transition-name: sweep-lean !important; }
html[data-sweep] [data-sweep-band] { view-transition-name: sweep-band !important; }
html[data-sweep] [data-sweep-kept] { view-transition-name: sweep-keep !important; }
@keyframes sweep-hold { from { opacity: 1; } to { opacity: 1; } }
html[data-sweep]::view-transition { pointer-events: none; }
html[data-sweep]::view-transition-group(*) { animation: sweep-hold 86400s linear both; }
html[data-sweep]::view-transition-image-pair(*) { isolation: auto; }
html[data-sweep]::view-transition-old(*),
html[data-sweep]::view-transition-new(*) { animation: none; mix-blend-mode: normal; opacity: 1; }
html[data-sweep]::view-transition-old(root) { z-index: 2; }
html[data-sweep]::view-transition-new(root) { z-index: 1; }
html[data-sweep]::view-transition-group(sweep-lean) { z-index: 2147483645; }
html[data-sweep]::view-transition-group(sweep-band) { z-index: 2147483646; }
html[data-sweep]::view-transition-group(sweep-keep) { z-index: 2147483647; }
html[data-sweep]::view-transition-old(sweep-lean),
html[data-sweep]::view-transition-old(sweep-band),
html[data-sweep]::view-transition-old(sweep-keep) { display: none; }
html[data-sweep]::view-transition-old(sweep-keep):only-child { display: block; }
`,yt=200,bt=[`pointerdown`,`wheel`,`keydown`],xt=`
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`,St=`
precision mediump float;
uniform vec2  uRes;
uniform float uTime;
uniform float uProgress;    // 0..1 along the travel
uniform float uAlpha;
uniform float uTight;
uniform vec2  uTravel;      // where the crest starts and ends, in screens from the side it leaves
uniform float uFrom;        // 0 top, 1 bottom, 2 left, 3 right, 4 a ring from uOrigin
uniform vec2  uOrigin;      // where the ring opens, in pixels from the top left corner
uniform float uEdge;        // how far in from the edges its colour is left, in pixels (0: none)
uniform float uWake;        // how long the wake behind the front is, in pixels (0: a crest)
uniform float uLine;        // how thick the pale line at the front is, in pixels
uniform float uDots;        // how many specks of light the wake carries, 0..1
uniform float uDpr;
uniform float uLinger;      // how far past an edge the front is when its colour has gone, in screens
uniform vec4  uUnder;       // what a ring comes out from under: its centre and half size, in pixels (no size: nothing)
uniform float uUnderR;      // its corner radius, in pixels
uniform float uUnderA;      // 0..1, how much of it is still kept clear of the band
uniform float uDusk;        // 0..1, how much the page away from uOrigin darkens (while it leans in)
uniform float uTones;       // how far the colours run across the band and along it
uniform float uStops;       // 1: four colours of its own, 0: the palette
uniform vec3  uC0;
uniform vec3  uC1;
uniform vec3  uC2;
uniform vec3  uC3;
uniform float uHue;
uniform float uBrightness;
uniform float uSwell;
uniform float uCurve;       // how far the ends trail the middle, in screen heights
uniform float uCenter;      // where the curve centres, 0..1 across
uniform vec3  uPalA;
uniform vec3  uPalB;
uniform vec3  uPalC;
uniform vec3  uPalD;

#define PI 3.14159265359

vec3 pal(float t) {
  if (uStops < 0.5) return uPalA + uPalB * cos(2.0 * PI * (uPalC * t + uPalD));
  // Four colours in a ring, each run into the next.
  float f = fract(t) * 4.0;
  float k = smoothstep(0.0, 1.0, fract(f));
  if (f < 1.0) return mix(uC0, uC1, k);
  if (f < 2.0) return mix(uC1, uC2, k);
  if (f < 3.0) return mix(uC2, uC3, k);
  return mix(uC3, uC0, k);
}

// The page under the band darkens a little while it leans in, least at the point it leans towards.
vec4 dusked(vec4 c) {
  if (uDusk <= 0.0) return c;
  vec2 at = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float near = exp(-distance(at, uOrigin) / (0.45 * min(uRes.x, uRes.y)));
  return vec4(c.rgb, c.a + (1.0 - c.a) * uDusk * (1.0 - near));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 s = vec2(uv.x, 1.0 - uv.y);   // from the top left corner
  // What a ring comes out from under is left clear: the band is drawn around it, not over it.
  float clear = 1.0;
  if (uUnder.z > 0.0) {
    vec2 q = abs(s * uRes - uUnder.xy) - uUnder.zw + uUnderR;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uUnderR;
    clear = mix(1.0, smoothstep(-0.5 * uDpr, 0.5 * uDpr, edge), uUnderA);
  }
  float pos = uTravel.x + uProgress * (uTravel.y - uTravel.x);
  float cross = s.x;
  float unit = uRes.y;   // what d is measured in, in pixels
  float d;
  if (uFrom > 3.5) {
    // A ring: how far out from where it opened, in screen heights.
    d = distance(s * uRes, uOrigin) / uRes.y - pos;
  } else {
    // A band: away from the side it leaves, down the screen from the top.
    bool sideways = uFrom > 1.5;
    float axis = sideways ? s.x : s.y;
    if (sideways) cross = s.y;
    if (mod(uFrom, 2.0) > 0.5) axis = 1.0 - axis;
    float shape = sideways ? uRes.x / uRes.y : uRes.y / uRes.x;
    if (sideways) unit = uRes.x;

    // The ends trail the middle on a parabola.
    float c = (cross - uCenter) / 0.5;
    float cc = clamp(c, -1.0, 1.0);
    d = axis - pos + uCurve * cc * cc;
    // Measured square to the band, not along its travel: its slanted ends would come out thinner.
    // Past the end of the curve (a band centred on something near a side of the screen runs
    // straight from there on) the measure is let go over a quarter of the screen, not at once:
    // the band would change its width along a line.
    float bend = 2.0 * uCurve * cc / 0.5 * (1.0 - smoothstep(1.0, 1.5, abs(c))) * shape;
    d /= sqrt(1.0 + bend * bend);
  }
  if (uWake > 0.5 && uStops > 0.5) {
    // A front with a wake. From the front back: a pale line, the light colour, the vivid one,
    // then the deep one thinning out; ahead of it, a faint dark haze.
    float far = d * unit;
    vec2 at = s * uRes;
    float turn = uFrom > 3.5 ? atan(at.y - uOrigin.y, at.x - uOrigin.x) / (2.0 * PI) : cross;
    float uneven = 1.0 + uTones * (sin(turn * 2.0 * PI * 3.0 + uTime * 0.6) * 0.18 + sin(turn * 2.0 * PI * 7.0 - uTime * 0.4) * 0.08);
    float b = max(-far, 0.0) / (uWake * uneven);
    float a = max(far, 0.0) / (uWake * 0.3);
    vec3 wakeCol = b < 0.07 ? mix(uC3, uC2, b / 0.07) : b < 0.22 ? mix(uC2, uC1, (b - 0.07) / 0.15) : mix(uC1, uC0, clamp((b - 0.22) / 0.4, 0.0, 1.0));
    float wakeA = step(far, 0.0) * min(0.9 * exp(-b * 4.5) + 0.35 * (1.0 - smoothstep(0.35, 1.0, b)), 1.0);
    float hazeA = step(0.0, far) * 0.45 * exp(-a * a * 1.6);
    vec3 rgb = uC0 * 0.45 * hazeA + wakeCol * wakeA;
    float alpha = hazeA + wakeA;

    // Specks of light in the wake, each in a cell of its own, coming and going.
    vec2 cell = floor(at / (16.0 * uDpr));
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    vec2 spot = (cell + 0.2 + 0.6 * vec2(fract(h * 17.0), fract(h * 71.0))) * 16.0 * uDpr;
    float speck = step(1.0 - uDots * 0.35, h) * (1.0 - smoothstep(0.5 * uDpr, 1.5 * uDpr, distance(at, spot)));
    speck *= (0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0)) * step(far, 0.0) * (1.0 - smoothstep(0.1, 1.0, b));
    rgb = rgb * (1.0 - speck) + vec3(speck);
    alpha = alpha * (1.0 - speck) + speck;

    // The colour it leaves on the edges of the screen: pale as it arrives, then vivid, then deep, then gone.
    float behindIt = max(-d, 0.0);
    float inset = min(min(at.x, uRes.x - at.x), min(at.y, uRes.y - at.y)) / max(uEdge, 1.0);
    float age = clamp(behindIt / uLinger, 0.0, 1.0);
    vec3 rimCol = age < 0.12 ? mix(uC3, uC2, age / 0.12) : age < 0.4 ? mix(uC2, uC1, (age - 0.12) / 0.28) : mix(uC1, uC0, (age - 0.4) / 0.6);
    rimCol = mix(rimCol, uC0, clamp(inset * 0.6, 0.0, 1.0));
    float rimA = exp(-inset * inset) * smoothstep(0.0, 0.04, behindIt) * (1.0 - smoothstep(0.55, 1.0, age)) * step(0.5, uEdge);
    rgb = rgb * (1.0 - rimA) + rimCol * rimA;
    alpha = alpha * (1.0 - rimA) + rimA;

    // The line at the front, over all of it.
    float line = 0.85 * exp(-far * far / (uLine * uLine));
    rgb = rgb * (1.0 - line) + mix(uC3, vec3(1.0), 0.6) * line;
    alpha = alpha * (1.0 - line) + line;

    float k = min(uAlpha, 1.0);
    gl_FragColor = dusked(vec4(rgb * uBrightness * k, alpha * k) * clear);
    return;
  }

  float band = exp(-d * d * uTight);

  // The slope of the crest, as if it stood up from the page: the colours turn with it.
  float slope = -2.0 * d * uTight * band;
  vec3 N = normalize(vec3(0.0, -slope * 0.18, 1.0));

  // A short, faint wake behind the crest, and a halo while it is mid-screen.
  float behind = max(-d, 0.0);
  float trail = smoothstep(0.0, 0.08, behind) * (1.0 - smoothstep(0.12, 0.65, behind)) * 0.10;
  float halo = exp(-d * d * 2.5) * 0.05 * 4.0 * uProgress * (1.0 - uProgress);
  // The colour it leaves on the edges of the screen, where it has passed.
  vec2 px = s * uRes;
  float inset = min(min(px.x, uRes.x - px.x), min(px.y, uRes.y - px.y)) / max(uEdge, 1.0);
  float rim = exp(-inset * inset) * smoothstep(0.0, 0.12, behind) * step(0.5, uEdge);
  float intensity = clamp(max(band, trail) + halo * (1.0 - band) + rim, 0.0, 1.0);

  float ripple = sin(cross * 12.0 + uv.y * 3.0 + uTime * 0.40) * 0.015;
  float t = N.y * 0.08 + uv.y * 0.90 + cross * 0.16 + ripple + uHue + uTime * 0.04;
  // Several tones at once: the colours run across the band, front to back, and drift along it.
  float along = uFrom > 3.5 ? atan(s.y * uRes.y - uOrigin.y, s.x * uRes.x - uOrigin.x) / (2.0 * PI) : cross;
  t += uTones * (d * 2.4 + sin(along * 2.0 * PI * 2.0 + uTime * 0.30) * 0.14 + sin(along * 2.0 * PI * 5.0 - uTime * 0.22) * 0.06);
  // Neighbouring hues run into one another instead of standing in lanes (less so with tones on: they would run into one).
  float near = mix(0.18, 0.05, clamp(uTones, 0.0, 1.0));
  vec3 col = (pal(t) * 0.50 + pal(t - near) * 0.25 + pal(t + near) * 0.25) * uBrightness;

  vec3 H = normalize(normalize(vec3(0.35, 0.55, 0.9)) + vec3(0.0, 0.0, 1.0));
  float fresnel = pow(1.0 - clamp(N.z, 0.0, 1.0), 3.0);
  float spec = pow(clamp(dot(N, H), 0.0, 1.0), 80.0);

  // Weaker as it comes on and as it leaves the screen.
  float entry = mix(0.2, 1.0, 4.0 * uProgress * (1.0 - uProgress));
  float bodyA = intensity * uAlpha * entry;
  float high = band * uAlpha * entry * uSwell;
  vec3 emit = (col * fresnel * 0.55 + vec3(spec) * 1.1) * high;
  gl_FragColor = dusked(vec4(col * bodyA + emit, min(bodyA + (fresnel * 0.4 + spec * 0.9) * high, 1.0)) * clear);
}`,Ct;function wt(){if(Ct!==void 0)return Ct;Ct=null;let e=document.createElement(`canvas`),t=e.getContext(`webgl`,{alpha:!0,antialias:!1,premultipliedAlpha:!0,depth:!1,stencil:!1});if(!t)return null;let n=(e,n)=>{let r=t.createShader(e);return r?(t.shaderSource(r,n),t.compileShader(r),r):null},r=n(t.VERTEX_SHADER,xt),i=n(t.FRAGMENT_SHADER,St),a=t.createProgram();if(!r||!i||!a)return null;if(t.attachShader(a,r),t.attachShader(a,i),t.linkProgram(a),!t.getProgramParameter(a,t.LINK_STATUS))return console.warn(`[sweep] the band shader failed to compile`,t.getShaderInfoLog(i)),null;t.useProgram(a),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);let o=t.getAttribLocation(a,`a`);t.enableVertexAttribArray(o),t.vertexAttribPointer(o,2,t.FLOAT,!1,0,0);let s={};for(let e of`uRes.uTime.uProgress.uAlpha.uTight.uTravel.uHue.uBrightness.uSwell.uCurve.uCenter.uFrom.uOrigin.uEdge.uWake.uLine.uDots.uDpr.uLinger.uUnder.uUnderR.uUnderA.uDusk.uTones.uStops.uC0.uC1.uC2.uC3.uPalA.uPalB.uPalC.uPalD`.split(`.`))s[e]=t.getUniformLocation(a,e);return e.setAttribute(`aria-hidden`,`true`),e.setAttribute(`data-glass-skip`,``),e.setAttribute(`data-sweep-band`,``),e.style.cssText=`position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0`,e.addEventListener(`webglcontextlost`,()=>{e.remove(),Ct=void 0}),Tt(),Ct={canvas:e,gl:t,at:s,hue:Math.random()*.4,born:performance.now()},Ct}function Tt(){if(document.querySelector(`style[data-sweep-css]`))return;let e=document.createElement(`style`);e.setAttribute(`data-sweep-css`,``),e.textContent=vt,document.head.appendChild(e)}function Et(e){let t=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_ELEMENT),n=t.nextNode();for(;n;){let r=!0;if(!e.has(n)&&!n.hasAttribute(`data-glass-gather`)&&!n.hasAttribute(`data-sweep-band`)){let t=getComputedStyle(n),i=t.getPropertyValue(`view-transition-name`);i&&i!==`none`&&(n.setAttribute(`data-sweep-unnamed`,``),e.add(n)),r=t.display!==`none`}n=r?t.nextNode():Dt(t)}}function Dt(e){do if(e.nextSibling())return e.currentNode;while(e.parentNode());return null}function Ot(e){for(let t of e)t.removeAttribute(`data-sweep-unnamed`);e.clear()}var kt,At=334836,jt=9e6,Mt={anticipation:0,pull:0,inhale:0,gatherGlow:0,gatherDots:0};function Nt(){if(kt!==void 0)return kt;kt=null;let e=document.createElement(`canvas`),t=new ht(e,{alpha:!0});if(!t.ok)return null;e.setAttribute(`aria-hidden`,`true`),e.setAttribute(`data-glass-skip`,``),e.setAttribute(`data-sweep-band`,``),e.style.cssText=`position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;margin:0`;let n=()=>{let e=document.createElement(`canvas`);return e.setAttribute(`aria-hidden`,`true`),e.setAttribute(`data-glass-skip`,``),e.style.cssText=`position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none`,e},r={canvas:e,renderer:t,pictures:[n(),n()],cut:null};e.addEventListener(`webglcontextlost`,()=>{e.remove();for(let e of r.pictures)e.remove();kt=void 0}),Tt();try{let e=document.createElement(`style`);e.setAttribute(`data-sweep-cut`,``),document.head.appendChild(e);let t=e.sheet;t&&(t.insertRule(`html[data-sweep]::view-transition-old(root) {}`,0),t.insertRule(`html[data-sweep]::view-transition-new(sweep-lean) {}`,1),r.cut=[t.cssRules[0],t.cssRules[1]])}catch{}return kt=r,r}var Pt=e=>{let[t,n,r]=Ht(e);return[t*255,n*255,r*255]},Ft=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n];function It(e,t){if(e){let[t,n,r,i]=[0,1,2,3].map(t=>Pt(e[t%e.length]));return{colors:[n,r,t,i,n,Ft(r,i,.5),Ft(n,t,.5)],ahead:i,behind:t}}let n=e=>[0,1,2].map(n=>h(t.a[n]+t.b[n]*Math.cos(2*Math.PI*(t.c[n]*e+t.d[n])))*255);return{colors:[0,1,2,3,4,5,6].map(e=>n(e/7)),ahead:Ft(n(.2),[255,255,255],.45),behind:Ft(n(.7),[0,0,0],.3)}}var Lt=null;function Rt(e){if(!Lt){let e=document.createElement(`canvas`);e.width=e.height=1,Lt=e.getContext(`2d`,{willReadFrequently:!0})}if(!Lt)return!1;Lt.clearRect(0,0,1,1),Lt.fillStyle=e,Lt.fillRect(0,0,1,1);let[t,n,r]=Lt.getImageData(0,0,1,1).data,i=e=>(e/=255)<=.04045?e/12.92:((e+.055)/1.055)**2.4;return .2126*i(t)+.7152*i(n)+.0722*i(r)>.3}function zt({point:e,keep:t,under:n,span:r,above:i,work:o,change:s,S:c,from:l,colors:u,taken:d,engine:f,w:m}){Kt=!0;let g=t instanceof HTMLElement?t:null,_=g?.contains(document.activeElement)?document.activeElement:null;g&&(g.inert=!0);let v=()=>{g&&g.inert&&(g.inert=!1,_?.isConnected&&document.activeElement===document.body&&_.focus({preventScroll:!0}))},{canvas:y,renderer:b,pictures:x}=m,S=document.documentElement,C=innerWidth,w=innerHeight,T=d?.lean.canvas.isConnected?d:null,E=!T,D=T?T.lean:E?null:Jt(e,r,t,i),O=T?.gather??0,k=T?.haze??0,A=Xt(t,e,c.sink,O),j=()=>c.beat>0?Ut(c.beat):void 0,M=l===`center`,N=M?`center`:l===`left`||l===`right`?`horizontal`:`vertical`,P=l===`right`,ee=l===`top`,F=h(Math.sqrt(C*w/At),.6,2.2),I=C/F,L=w/F,R=je(N),z=R;for(let[e,t]of Object.entries({...M&&!E?Mt:null,...c.wave}))typeof t==`number`&&Number.isFinite(t)&&(z[e]=t);R.palette=It(u,c.palette),R.cornerRadius=0,R.hairlineWidth/=Math.sqrt(F),R.particleSize/=Math.sqrt(F);let B=Rt(p(document.body)),V=B?Ae(R):R,H=Me(V),U=tt(V),te={data:new Float32Array(U.length*3),count:0},W=Be(),G={x:0,y:0,a:0},K=M&&n?.isConnected?n.getBoundingClientRect():null,q=P?C-e.x:e.x,ne=ee?w-e.y:e.y,re;if(M)re=K&&K.width>0?{x:K.left,y:K.top,w:K.width,h:K.height}:{x:q-29*F,y:ne-29*F,w:58*F,h:58*F};else if(N===`horizontal`){let e=w-48*F;re={x:-20*F,y:(w-e)/2,w:40*F,h:e}}else{let e=C-48*F;re={x:(C-e)/2,y:w-20*F,w:e,h:40*F}}let J={x:re.x/F,y:re.y/F,w:re.w/F,h:re.h/F},ie=Math.min(2,devicePixelRatio||1,Math.sqrt(jt/(C*w))),Y=Math.max(1,Math.round(C*ie)),ae=Math.max(1,Math.round(w*ie)),oe=e=>e.hasAttribute(`data-glass-skip`)||e===t,se=(e,t)=>{let n=x[e];n.isConnected||document.body.appendChild(n),(n.width!==Y||n.height!==ae)&&(n.width=Y,n.height=ae);let r=n.getContext(`2d`);return r?(r.setTransform(P?-ie:ie,0,0,ee?-ie:ie,P?Y:0,ee?ae:0),r.globalAlpha=1,r.fillStyle=p(document.body),r.fillRect(0,0,C,w),a(r,document.body,{origin:{left:0,top:0},region:{left:0,top:0,right:C,bottom:w},skip:oe}),b.setScreen(n,I,L,V.blur,t),!0):!1};y.width=Y,y.height=ae,y.style.width=`${C}px`,y.style.height=`${w}px`,y.style.transform=P||ee?`scale(${P?-1:1}, ${ee?-1:1})`:``,b.clear();let ce=(e=0,t=0)=>{let n=W.radius-60;if(n<=0)return`none`;let r=[],i=(n,i)=>r.push(`${(n-e).toFixed(1)}px ${(i-t).toFixed(1)}px`);for(let[e,t]of[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]])i(e*C,t*w);let a=Math.cos(W.tilt),o=Math.sin(W.tilt);for(let e=0;e<=56;e++){let t=e/56*Math.PI*2,r=((Math.cos(t)>=0?W.spine:-W.spine)+n*Math.cos(t))/W.squash,s=n*Math.sin(t),c=(W.ox+a*r-o*s)*F,l=(W.oy+o*r+a*s)*F;i(P?C-c:c,ee?w-l:l)}return`polygon(evenodd, ${r.join(`, `)})`},le=60+V.swell+12,ue=`waiting`,de=performance.now(),X=0,fe=0,Z=0,pe=1,me={gather:O,haze:k},he=!1,Q=null,ge=null,_e=new Set,ve=()=>{for(let e of m.cut??[])e.style.clipPath=``},ye=()=>{let e=!!Q&&!W.hasCleared;Q?.skipTransition(),D?.end(),D=null,v(),e&&he&&(he=!1,se(1,`content`))},be=e=>{ye(),e instanceof PointerEvent&&e.isPrimary&&e.button===0&&Wt(e)},xe=()=>{Q=null,ge?.cancel(),ge=null,ve();for(let e of bt)removeEventListener(e,be,!0);S.removeAttribute(`data-sweep`),Ot(_e),t?.removeAttribute(`data-sweep-kept`),ue===`run`&&ye()},Se=()=>{Z=performance.now(),pe=me.gather,ue=`run`},Ce=e=>e.catch(()=>{}).then(()=>{ye(),he=!1,se(0,`content`),requestAnimationFrame(Se)}),we=()=>{ue=`turn`,D?.still(),se(0,`content`),document.body.appendChild(y),Et(_e),S.setAttribute(`data-sweep`,``),K&&t?.setAttribute(`data-sweep-kept`,``);let e=Promise.resolve(),n=!1,r=document.startViewTransition(async()=>{e=Promise.resolve().then(s),n=!await Promise.race([e.then(()=>!0,()=>!0),Ut(yt).then(()=>!1)]),n||(he=se(1,`revealed`),Et(_e))});Q=r,r.finished.catch(()=>{}).then(xe),r.ready.then(()=>{if(n)r.skipTransition(),Ce(e);else{if(K)try{ge=S.animate({opacity:[1,0]},{duration:1e3,fill:`both`,easing:`linear`,pseudoElement:`::view-transition-old(sweep-keep)`}),ge.pause()}catch{}for(let e of bt)addEventListener(e,be,{capture:!0,passive:!0});Se()}},()=>void Ce(e))},Te=()=>{D?.end(),D=null,A.end(),Q?.skipTransition(),ve(),b.lost||b.clear(),y.remove(),Kt=!1,v()};Promise.all([o,Ut(E?0:c.gather)]).then(j).then(()=>{X=performance.now(),fe=me.gather,ue=`snap`},Te);let Ee=K?Math.max(...[K.left,K.right].flatMap(e=>[K.top,K.bottom].map(t=>Math.hypot(e-(K.left+K.width/2),t-(K.top+K.height/2))))):0;return f.drive(()=>{if(!Kt)return!1;let e=performance.now(),{gather:t,haze:n}=me;if(E&&ue===`snap`)return we(),!0;if(E&&ue===`waiting`)return!0;if(ue===`waiting`||ue===`snap`){let r=h((e-de)/(c.gather+c.beat));if(t=O+Math.max(0,c.hold-O)*Bt(r)*r,n=k,ue===`snap`){let r=Math.max(c.strike,fe),i=r>0?c.snap*(1-fe/r):0,a=i>0?h((e-X)/i):1;if(t=fe+(r-fe)*Vt(a),n=k+(1-k)*Bt(a),a>=1)return me={gather:t,haze:n},D?.lean(t,n),A.to(t),we(),!0}}else if(ue===`run`){if(b.lost)return Te(),!1;let r=e-Z,i=h(r/(H*1e3)),a=Math.max(0,1-Math.max(0,r-V.anticipation*1e3)/Math.max(1,c.letGo))**2;if(t=pe*a,n=Math.min(1,pe)*a,i>=1)return Te(),!1;if(Je(i,J,I,L,V,null,W),Q){if(W.hasCleared)ye();else if(m.cut){m.cut[0].style.clipPath=ce();let e=D?.canvas.getBoundingClientRect();m.cut[1].style.clipPath=e?ce(e.left,e.top):``}ge&&(ge.currentTime=Bt(h((W.radius*F-Ee-24)/(.3*w)))*1e3)}let o=0;for(let e of U)nt(e,W,J,V,G),G.a<=.002||(te.data[o*3]=G.x,te.data[o*3+1]=G.y,te.data[o*3+2]=Math.floor(e.size*10)+Math.min(G.a,.999),o++);te.count=o,b.setSize(I,L),b.setBlur(V.blur),b.render(W,V,Ze(i*H,I,L,0,V.rimPulse),te,{floor:0,gain:1,round:!0,same:!he,light:B,release:he?le:0})}return me={gather:t,haze:n},D?.lean(t,n),A.to(t),!0}),!0}var Bt=e=>e*e*(3-2*e),Vt=e=>1-(1-e)**3,Ht=e=>{let t=e.replace(`#`,``),n=parseInt(t.length===3?t.replace(/./g,`$&$&`):t,16)||0;return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]},Ut=e=>new Promise(t=>setTimeout(t,e));function Wt(e){let t=t=>{if(r(),t.target!==document.documentElement)return;let n=document.elementFromPoint(e.clientX,e.clientY);n instanceof HTMLElement&&n!==document.documentElement&&(t.stopImmediatePropagation(),n.closest(`a[href], button, input, select, textarea, summary, [tabindex]`)?.focus({preventScroll:!0}),n.click())},n=setTimeout(()=>r(),1500),r=()=>{clearTimeout(n),removeEventListener(`click`,t,!0)};addEventListener(`click`,t,!0)}function Gt({zone:e,along:t,lag:n,center:r,sideways:i,far:a}){let o=n+e,s=Math.ceil((o+e+1.5*t)/4),c=s*4,l=document.createElement(`canvas`);l.width=i?s:96,l.height=i?96:s;let u=l.getContext(`2d`);if(!u)return null;let d=u.createImageData(l.width,l.height);for(let t=0;t<96;t++){let c=h(((t+.5)/96-r)/.5,-1,1),u=o-n*c*c;for(let n=0;n<s;n++){let r=h(((n+.5)*4-u+e)/(2*e)),o=a?s-1-n:n;d.data[(i?t*l.width+o:o*l.width+t)*4+3]=Math.round(255*r*r*(3-2*r))}}u.putImageData(d,0,0);let f=l.toDataURL(`image/png`),p=new Image;return p.src=f,p.decode?.().catch(()=>{}),{url:f,length:c,crest:o,read:p}}var Kt=!1,qt=()=>typeof document<`u`&&!document.hidden&&typeof document.startViewTransition==`function`&&!matchMedia(`(prefers-reduced-motion: reduce)`).matches,Jt=(e,t,n,r)=>Te(e,{span:t??Math.min(innerWidth,innerHeight),keep:n,soft:Yt(n),above:r,skip:n&&(e=>e===n)}),Yt=e=>{if(!e?.hasAttribute(`data-sweep-keep`))return 0;let t=getComputedStyle(e);return Math.max(0,Math.min(parseFloat(t.paddingTop),parseFloat(t.paddingRight),parseFloat(t.paddingBottom),parseFloat(t.paddingLeft))||0)};function Xt(e,t,n,r){let i=n>0&&e instanceof HTMLElement?e:null;if(!i)return{to:e=>{},end:()=>{}};let a=i.getBoundingClientRect(),o={origin:i.style.transformOrigin,transform:i.style.transform};return i.style.transformOrigin=`${t.x-a.left}px ${t.y-a.top}px`,{to:e=>void(i.style.transform=`scale(${(1/(1+n*Z.pull*Math.max(0,e-r))).toFixed(4)})`),end:()=>{i.style.transformOrigin=o.origin,i.style.transform=o.transform}}}var Zt=null;function Qt({at:e,keep:t,under:n=t,span:r,above:i,tune:a,work:o,change:s,...c}){let l={..._t,...a},u=c.from??l.from,d=c.colors===void 0?l.colors:c.colors,f=Zt;Zt=null;let p=qt()&&!Kt?m():null,g=p&&l.look===`wave`?Nt():null;if(p&&g)return zt({point:e,keep:t,under:n,span:r,above:i,work:o,change:s,S:l,from:u,colors:d?.length?d:null,taken:f,engine:p,w:g});let _=p&&wt();if(!p||!_)return f?.lean.end(),!1;Kt=!0;let v=t instanceof HTMLElement?t:null,y=v?.contains(document.activeElement)?document.activeElement:null;v&&(v.inert=!0);let{canvas:b,gl:x,at:S}=_,C=document.documentElement,w=innerWidth,T=innerHeight,E=Math.min(2,devicePixelRatio||1),D=f?.lean.canvas.isConnected?f:null,O=D?D.lean:Jt(e,r,t,i),k=D?.gather??0,A=D?.haze??0,j=Xt(t,e,l.sink,k),M=()=>l.beat>0?Ut(l.beat):void 0,N=d?.length?d:null,P=u===`center`,ee=u===`left`||u===`right`,F=u===`bottom`||u===`right`,I=l.wake>0&&!!N,L=Math.max(.2,l.linger),R=I?L:Math.max(.2,Math.sqrt(4.6/l.tight)),z=Math.hypot(Math.max(e.x,w-e.x),Math.max(e.y,T-e.y))/T,B=P?{start:0,end:z+R}:{start:-.2,end:1+R+l.curve},V=h(ee?e.y/T:e.x/w),H=(e,t)=>{let n=F?1-t:t;return ee?[n*w,e*T]:[e*w,n*T]},U=(t,n=0,r=0)=>{let i=B.start+(B.end-B.start)*t,a=[],o=(e,t)=>a.push(`${(e-n).toFixed(1)}px ${(t-r).toFixed(1)}px`);if(P){for(let[e,t]of[[-.02,-.02],[1.02,-.02],[1.02,1.02],[-.02,1.02],[-.02,-.02]])o(e*w,t*T);for(let t=0;t<=48;t++){let n=t/48*Math.PI*2;o(e.x+Math.cos(n)*i*T,e.y+Math.sin(n)*i*T)}return`polygon(evenodd, ${a.join(`, `)})`}for(let e=0;e<=32;e++){let t=-.02+1.04*e/32,n=h((t-V)/.5,-1,1);o(...H(t,i-l.curve*n*n))}return o(...H(1.02,i+3)),o(...H(-.02,i+3)),`polygon(${a.join(`, `)})`},te=ee?w:T,W=P?0:Math.max(0,l.soft)*.5*te/Math.sqrt(l.tight),G=W>0?Gt({zone:W,along:te,lag:l.curve*te,center:V,sideways:ee,far:F}):null,K=((P?z:1+l.curve+W/te)-B.start)/(B.end-B.start);b.width=Math.round(w*E),b.height=Math.round(T*E),b.style.width=`${w}px`,b.style.height=`${T}px`,x.viewport(0,0,b.width,b.height),x.uniform2f(S.uRes,b.width,b.height),x.uniform1f(S.uTight,l.tight),x.uniform2f(S.uTravel,B.start,B.end),x.uniform1f(S.uHue,_.hue),x.uniform1f(S.uBrightness,C.getAttribute(`data-theme`)===`dark`?l.dim:l.brightness),x.uniform1f(S.uSwell,l.swell),x.uniform1f(S.uCurve,l.curve),x.uniform1f(S.uCenter,V),x.uniform1f(S.uFrom,gt.indexOf(u)),x.uniform2f(S.uOrigin,e.x*E,e.y*E),x.uniform1f(S.uEdge,l.edge*E),x.uniform1f(S.uTones,l.tones),x.uniform1f(S.uWake,l.wake*E),x.uniform1f(S.uLine,Math.max(.5,l.line)*E),x.uniform1f(S.uDots,l.dots),x.uniform1f(S.uDpr,E),x.uniform1f(S.uLinger,L);let q=P&&n?n.getBoundingClientRect():null,ne=()=>{let e=n?.isConnected?n.getBoundingClientRect():null;if(!n||!e||e.width<=0)return;let t=Math.min(e.width/2,e.height/2,parseFloat(getComputedStyle(n).borderTopLeftRadius)||0);x.uniform4f(S.uUnder,(e.left+e.width/2)*E,(e.top+e.height/2)*E,e.width/2*E,e.height/2*E),x.uniform1f(S.uUnderR,t*E)};x.uniform4f(S.uUnder,0,0,0,0),q&&ne();let re=q?Math.max(Math.hypot(q.left-e.x,q.top-e.y),Math.hypot(q.right-e.x,q.top-e.y),Math.hypot(q.left-e.x,q.bottom-e.y),Math.hypot(q.right-e.x,q.bottom-e.y)):0,J=[(re+24)/(B.end*T),(re+24)/(B.end*T)+.3/B.end].map(e=>h(e,0,.98)),ie=e=>1-Bt(h((e-J[0])/Math.max(.001,J[1]-J[0])));if(x.uniform1f(S.uStops,+!!N),N)for(let e=0;e<4;e++)x.uniform3f(S[`uC${e}`],...Ht(N[e%N.length]));let{a:Y,b:ae,c:oe,d:se}=l.palette;x.uniform3f(S.uPalA,Y[0],Y[1],Y[2]),x.uniform3f(S.uPalB,ae[0],ae[1],ae[2]),x.uniform3f(S.uPalC,oe[0],oe[1],oe[2]),x.uniform3f(S.uPalD,se[0],se[1],se[2]),x.clearColor(0,0,0,0),x.clear(x.COLOR_BUFFER_BIT),document.body.appendChild(b);let ce=l.hold>=l.strike,le=`waiting`,ue=performance.now(),de=0,X=0,fe=0,pe=1,me=1,he={gather:k,haze:A,progress:0,strength:0},Q=null,ge=[],_e=new Set,ve=()=>{Q?.skipTransition(),O?.end(),O=null},ye=e=>{ve(),e instanceof PointerEvent&&e.isPrimary&&e.button===0&&Wt(e)},be=()=>{Q=null;for(let e of ge)e.cancel();ge=[];for(let e of bt)removeEventListener(e,ye,!0);C.removeAttribute(`data-sweep`),Ot(_e),t?.removeAttribute(`data-sweep-kept`),le===`run`&&ve()},xe=()=>{fe=performance.now(),pe=he.strength,me=he.gather,le=`run`},Se=()=>{le=`turn`,O?.still(),Et(_e),C.setAttribute(`data-sweep`,``),q&&t?.setAttribute(`data-sweep-kept`,``);let e=Promise.resolve(),n=!1,r=document.startViewTransition(async()=>{e=Promise.resolve().then(s),n=!await Promise.race([e.then(()=>!0,()=>!0),Ut(yt).then(()=>!1)]),n||Et(_e)});Q=r,r.finished.catch(()=>{}).then(be),r.ready.then(()=>{if(n){r.skipTransition(),e.catch(()=>{}).then(()=>{ve(),requestAnimationFrame(xe)});return}let t=(e,t=0,n=0)=>{try{let r=C.animate({clipPath:[U(0,t,n),U(1,t,n)]},{duration:1e3,fill:`both`,easing:`linear`,pseudoElement:e});r.pause(),ge.push(r)}catch{}},i=(e,t=0,n=0)=>{if(!G)return!1;try{let r=e=>{let r=(B.start+(B.end-B.start)*e)*te-G.crest,i=F?te-r-G.length:r;return ee?`${(i-t).toFixed(1)}px ${-n}px`:`${-t}px ${(i-n).toFixed(1)}px`},i=ee?`${G.length}px ${T}px`:`${w}px ${G.length}px`,a=`url("${G.url}")`,o=C.animate({maskImage:[a,a],maskSize:[i,i],maskRepeat:[`no-repeat`,`no-repeat`],maskPosition:[r(0),r(1)]},{duration:1e3,fill:`both`,easing:`linear`,pseudoElement:e});return o.pause(),ge.push(o),!0}catch{return!1}},a=(e,n=0,r=0)=>void(i(e,n,r)||t(e,n,r));a(`::view-transition-old(root)`);let o=O?.canvas.getBoundingClientRect();if(o&&a(`::view-transition-new(sweep-lean)`,o.left,o.top),q)try{let e=C.animate({opacity:[1,1,0,0],offset:[0,J[0],J[1],1]},{duration:1e3,fill:`both`,easing:`linear`,pseudoElement:`::view-transition-old(sweep-keep)`});e.pause(),ge.push(e)}catch{}for(let e of bt)addEventListener(e,ye,{capture:!0,passive:!0});xe()},()=>e.catch(()=>{}).then(()=>{ve(),xe()}))},Ce=()=>{O?.end(),O=null,j.end(),Q?.skipTransition(),b.remove(),Kt=!1,v&&(v.inert=!1,y?.isConnected&&document.activeElement===document.body&&y.focus({preventScroll:!0}))};return Promise.all([o,Ut(l.gather)]).then(M).then(()=>{de=performance.now(),X=he.gather,le=`snap`},Ce),p.drive(()=>{if(!Kt)return!1;let e=performance.now(),{gather:t,haze:n,progress:r,strength:i}=he,a={along:0,ring:0};if(le===`waiting`||le===`snap`){let a=h((e-ue)/(l.gather+l.beat));if(t=k+Math.max(0,l.hold-k)*Bt(a)*a,n=ce?Math.max(A,Math.min(1,t)):A,i=(ce?1:.55)*Bt(a),r=l.peek*Bt(a),le===`snap`){let r=Math.max(l.strike,X),a=r>0?l.snap*(1-X/r):0,o=a>0?h((e-de)/a):1;t=X+(r-X)*Vt(o),n=A+(1-A)*Bt(o),i=Math.max(i,Bt(o)),o>=1&&Se()}}else if(le===`run`){let o=e-fe,s=h(o/l.run),c=Math.max(0,1-o/l.release)**2;t=me*c,n=Math.min(1,me)*c;let u=l.rippleRun>0?h(o/l.rippleRun):1;a={along:Z.peek+(1-Z.peek)*(1-(1-u)**2.4),ring:l.ripple*(1-u)**1.2*Bt(h(o/l.ramp))},r=l.peek+(1-l.peek)*(1-(1-s)**2.4),i=(I?1-Bt(h((s-.7)/.3)):(1-s)**1.2)*(pe+(1-pe)*Bt(h(o/l.ramp)));for(let e of ge)e.currentTime=h(r)*1e3;if(Q&&r>=K&&ve(),s>=1)return Ce(),!1}return he={gather:t,haze:n,progress:r,strength:i},O?.lean(t,n),j.to(t),O?.ripple(a.along,a.ring),x.uniform1f(S.uTime,(e-_.born)/1e3),x.uniform1f(S.uProgress,r),x.uniform1f(S.uAlpha,h(i*l.alpha,0,1.5)),x.uniform1f(S.uUnderA,le===`run`?ie(r):1),x.uniform1f(S.uDusk,h(l.dusk)*h(t)),q&&ne(),x.clear(x.COLOR_BUFFER_BIT),x.drawArrays(x.TRIANGLE_STRIP,0,4),!0}),!0}function $t(e,t=_t.from){let n=e.getBoundingClientRect(),r=t===`center`&&e.matches(`[role="slider"]`),i={x:r?n.right-n.height/2:n.left+n.width/2,y:n.top+n.height/2},a=0;for(let e of document.querySelectorAll(`[data-sweep-above]`))a=Math.max(a,e.getBoundingClientRect().bottom);let o=a<i.y?a:0,s=t===`top`?{x:i.x,y:o}:t===`bottom`?{x:i.x,y:innerHeight}:t===`left`?{x:0,y:i.y}:t===`right`?{x:innerWidth,y:i.y}:i,c=t===`center`&&a<i.y?(i.y-a)/Z.reach:1/0,l=r&&e.querySelector(`[data-glass-slide="disc"]`)||e;return{at:s,keep:e.closest(`[data-sweep-keep]`)??e,under:l,span:Math.min(innerWidth,innerHeight,c),above:o,from:t}}var $=n(),en={sm:{host:`h-8 pl-4 text-[13px]`,drop:`size-8 [&_svg]:size-3.5`,apart:52,merged:30,cap:32},md:{host:`h-10 pl-5 text-sm`,drop:`size-10 [&_svg]:size-4`,apart:65,merged:36,cap:40},lg:{host:`h-12 pl-6 text-[15px]`,drop:`size-12 [&_svg]:size-[18px]`,apart:78,merged:42,cap:48}},tn={clear:`border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900`,tinted:``},nn={duration:.25,gap:.01},rn=.25,an=.54,on=.6,sn=`
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){[data-glass-letter]{animation:glass-fade .15s ease-out both}}
`,cn=e=>`linear-gradient(${e},transparent,#000 8px,#000 calc(100% - 8px),transparent)`,ln={maskImage:`${cn(`to right`)},${cn(`to bottom`)}`,maskComposite:`intersect`,WebkitMaskImage:`${cn(`to right`)},${cn(`to bottom`)}`,WebkitMaskComposite:`source-in`},un={scale:`var(--glass-bend, 1)`},dn=`duration-300 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none`,fn={viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":!0},pn=()=>(0,$.jsxs)(`svg`,{...fn,strokeWidth:`2`,children:[(0,$.jsx)(`path`,{d:`M4 12h14`}),(0,$.jsx)(`path`,{d:`m11 5 7 7-7 7`})]}),mn=()=>(0,$.jsx)(`svg`,{...fn,strokeWidth:`2.5`,"data-glass-spin":``,children:(0,$.jsx)(`path`,{d:`M21 12a9 9 0 1 1-6.22-8.56`})}),hn=()=>(0,$.jsx)(`svg`,{...fn,strokeWidth:`2.5`,children:(0,$.jsx)(`path`,{"data-glass-draw":``,d:`M4.5 12.75l6 6 9-13.5`})});function gn({children:e,onAction:t,onActionError:n,pendingLabel:r,successLabel:i,errorLabel:a,resetAfter:o=0,resetKey:c,icon:l,sweep:u=!1,material:d=`clear`,size:f=`md`,tint:p,disabled:m=!1,className:h=``,type:g=`button`,..._}){let v=en[f],[y,b]=(0,X.useState)(`idle`),[x,S]=(0,X.useState)(!1),[C,w]=(0,X.useState)(!1),[T,E]=(0,X.useState)(),[D,O]=(0,X.useState)(0),k=(0,X.useRef)(null),A=(0,X.useRef)(!0),j=y===`pending`?r??e:y===`success`?i??e:x?a??e:e;(0,X.useEffect)(()=>{let e=k.current;if(!e)return;let t=new ResizeObserver(()=>E(e.offsetWidth));return t.observe(e),()=>t.disconnect()},[]),(0,X.useEffect)(()=>(A.current=!0,()=>{A.current=!1}),[]),(0,X.useEffect)(()=>{if(y!==`success`||!o)return;let e=setTimeout(()=>b(`idle`),o);return()=>clearTimeout(e)},[y,o]);let M=(0,X.useRef)(0),N=(0,X.useRef)(c);(0,X.useEffect)(()=>{Object.is(N.current,c)||(N.current=c,M.current++,b(`idle`),S(!1))},[c]);let P=e=>{if(y!==`idle`||m)return;let r=++M.current,i=()=>A.current&&r===M.current;w(!0),S(!1),b(`pending`);let a=new Promise(e=>e(t())),o=()=>{i()&&(b(`success`),O(e=>e+1))},s=e=>{i()&&(b(`idle`),S(!0)),n?.(e)},c=u===!0?{}:u||null;if(!c)return void a.then(o,s);let l=()=>{if(!i())return;let e;return(0,fe.flushSync)(()=>{o(),e=c.change?.()}),e},f=$t(e,c.from);d===`clear`&&(f.under=null),Qt({...f,colors:c.colors,tune:c.tune,work:a,change:l})?a.catch(s):a.then(l,s)},ee=C?{"data-glass-in":``}:{},F=typeof j==`string`,I=C?F?nn.duration+nn.gap*Math.max(0,Array.from(j).length-1):rn:0,L=Math.max(I,C?an:0)+on;return(0,$.jsxs)(`button`,{type:g,"data-glass-host":``,"data-glass-tempo":`quick`,"data-state":y,"aria-busy":y===`pending`,"aria-disabled":y!==`idle`||void 0,disabled:m,onClick:e=>P(e.currentTarget),style:{paddingRight:v.merged},className:`inline-flex shrink-0 cursor-pointer items-center rounded-full font-semibold whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-default ${v.host} ${tn[d]} ${h}`,..._,children:[(0,$.jsx)(s,{material:d,tint:p,droplet:y===`idle`?`apart`:`merged`,pulse:D,pulseHold:L}),(0,$.jsx)(`style`,{href:`liquid-glass-letters`,precedence:`default`,children:sn}),(0,$.jsxs)(`span`,{"aria-hidden":!0,className:`relative -m-4 box-content inline-flex overflow-hidden p-4 transition-[width] ${dn}`,style:{width:T,...ln,...un},children:[(0,$.jsx)(`span`,{ref:k,className:`invisible absolute`,children:j}),F?(0,$.jsx)(`span`,{children:Array.from(j,(e,t)=>(0,$.jsx)(`span`,{...C?{"data-glass-letter":``}:{},style:{"--glass-c":t},children:e},t))},y):(0,$.jsx)(`span`,{...ee,children:j},y)]}),(0,$.jsx)(`span`,{"aria-hidden":!0,className:`shrink-0 transition-[width] ${dn}`,style:{width:y===`idle`?v.apart-v.merged:0}}),y===`idle`&&(0,$.jsx)(`span`,{"aria-hidden":!0,"data-glass-fallback":``,className:`pointer-events-none absolute inset-y-2 w-px bg-current opacity-20`,style:{right:v.cap}}),(0,$.jsx)(`span`,{"aria-hidden":!0,"data-glass-drop":``,className:`pointer-events-none absolute top-0 right-0 flex items-center justify-center transition-[translate] [&_svg]:shrink-0 ${dn} ${v.drop}`,style:{...un,translate:y===`idle`?void 0:`-3px`},children:(0,$.jsx)(`span`,{className:`flex`,...ee,children:y===`pending`?(0,$.jsx)(mn,{}):y===`success`?(0,$.jsx)(hn,{}):l??(0,$.jsx)(pn,{})},y)}),(0,$.jsx)(`span`,{className:`sr-only`,children:e}),(0,$.jsx)(`span`,{role:`status`,className:`sr-only`,children:y===`pending`?r??``:y===`success`?i??``:x?a??``:``})]})}function _n(e){let t=()=>{let t=e.list(),n=e.active();e.write(n&&t?te(n,t):void 0)},n=typeof ResizeObserver>`u`?void 0:new ResizeObserver(t),r=new Set,i=()=>{let i=e.list(),a=new Set(i?[i,...i.querySelectorAll(e.itemSelector)]:[]);for(let e of r)a.has(e)||(r.delete(e),n?.unobserve(e));for(let e of a)r.has(e)||(r.add(e),n?.observe(e));t()},a=e.subscribe(i);return queueMicrotask(i),()=>{a(),n?.disconnect()}}function vn(e,t,n){if(!e||!t)return`none`;let[r,i]=n===`vertical`?[e.top,t.top]:[e.left,t.left];return i===r?`none`:n===`vertical`?i>r?`down`:`up`:i>r?`right`:`left`}function yn(e,t={}){let n=e.value===void 0?e.defaultValue??null:e.value;return{value:n,initial:n,disabled:!!e.disabled,readOnly:!!e.readOnly,required:!!e.required,name:e.name,form:e.form,formDisabled:!1,stop:null,exiting:[],...t}}function bn(e){return{disabled:!!e.disabled,readOnly:!!e.readOnly,required:!!e.required,name:e.name,form:e.form,...e.defaultValue===void 0?{}:{initial:e.defaultValue},...e.value===void 0?{}:{value:e.value}}}var xn=e=>e instanceof HTMLButtonElement;function Sn(e,t={group:`group`,item:`root`}){let{id:n,store:r,options:i,element:a,props:o}=e,s=U(e),c=!1,l=e=>!e.props?.disabled&&!O(r.get()),u=W(e,{slot:t.item,key:`stop`,remember:!1,disabled:e=>!l(e),focusable:l,preferred:e=>r.get().value===e.key,claims:(e,t)=>(e.value??t.key)===t.key,move(e,{from:t,items:n,rtl:r}){if(e.shiftKey)return;let a=x(e.key,r);if(a!==void 0)return n[S(n.indexOf(t),a,n.length,i().loop??!0)].key}}),d=(e,t,n)=>[...n.filter(e=>e!==t),...e!==null&&p(e)&&!n.includes(e)?[e]:[]];I(e,[`exiting`,`stop`],(e,t)=>{if(!(`value`in e)||e.value===t.value)return;let n=e.value??null,r=u.stopFor(e=>e.key===n);return{exiting:d(t.value,n,t.exiting),...r!==void 0&&{stop:r}}});let f=r.get().value;r.subscribe(()=>{let{value:e,exiting:t}=r.get();if(e===f)return;let n=f;f=e,c=!0,r.set({exiting:d(n,e,t)}),u.check()});let p=e=>!!a(`indicator`,e)?.isConnected,m=()=>{let e=a(t.group);if(A(e))return e;let{value:n}=r.get();return n===null?void 0:a(`input`,n)},h={id:n,getValue:()=>r.get().value,isChanged:()=>c,setValue(e,{reason:n=`imperative`,event:i}={}){let a={reason:n,event:i},c=r.get();if(O(c)||c.readOnly||e!==null&&o(t.item,e)?.disabled)return!1;let l=s(`value`,e,a);return l&&n!==`restore`&&M(m()),l},focus:()=>u.focus(),form:()=>A(a(t.group))?.form??G(e,`input`)[0]?.el?.form??null,internal:{check:(e,t)=>h.setValue(e,t),reset(){F(i().value,i().defaultValue)||s(`value`,r.get().initial,{reason:`reset`})},restore(e){s(`value`,e||null,{reason:`restore`})},setFormDisabled(e){r.set({formDisabled:e})},finishExit(e){r.set({exiting:r.get().exiting.filter(t=>t!==e)})},roving:u,group:()=>a(t.group),radio:e=>a(t.item,e),itemProps:e=>o(t.item,e)??{},anchor:()=>(u.items()[0]??G(e,t.item)[0])?.el,onKeyDown(e,t){if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key===`Enter`){e.preventDefault(),e.repeat||ee(h.form());return}if(e.key===` `){xn(t)||e.preventDefault();return}let n=u.keydown(e,t);n&&n.key!==n.from&&!r.get().readOnly&&h.setValue(n.key,{reason:`list-navigation`,event:e})}}};return h}var Cn=Sn;function wn(e,t,n){return{checked:e.value===t,disabled:!!n.disabled||O(e),readOnly:e.readOnly,required:e.required}}function Tn(e,t,n){let{checked:r,disabled:i}=wn(e,t,n);return{"data-checked":r?``:void 0,"data-unchecked":r?void 0:``,"data-disabled":i?``:void 0,"data-readonly":e.readOnly?``:void 0,"data-required":e.required?``:void 0}}function En(e,t,n){let r=j(e,{value:()=>n.get().value,state:()=>n.get().value??``,restore:t.internal.restore,valueMissing:()=>n.get().required&&n.get().value===null,message:()=>D(`radio`),anchor:t.internal.anchor,focus:t.focus,reset:t.internal.reset,disabled:t.internal.setFormDisabled,subscribe:n.subscribe}),i=n=>{n.target===e&&t.focus()},a=null,o=e=>{a=O(n.get())?e.target?.closest?.(`label`)??null:null},s=t=>{let n=a;a=null;let r=t.target;n?.control===r&&r!==e&&r.blur()},c=e.ownerDocument;return e.addEventListener(`click`,i),e.addEventListener(`focusin`,s),c.addEventListener(`pointerdown`,o,!0),()=>{r(),e.removeEventListener(`click`,i),e.removeEventListener(`focusin`,s),c.removeEventListener(`pointerdown`,o,!0)}}var Dn=e=>({"aria-orientation":e.orientation,"data-orientation":e.orientation,"aria-required":e.required?`true`:void 0,"aria-readonly":e.readOnly?`true`:void 0,"aria-disabled":O(e)?`true`:void 0,"data-disabled":O(e)?``:void 0,"data-readonly":e.readOnly?``:void 0,"data-required":e.required?``:void 0});function On(e,t,n=()=>({})){return{group:e({role:`radiogroup`,keys:{none:`Focus stays on a radio, whose keydown handles them.`},state:t,attrs:Dn,bind:(e,{api:t,store:n})=>En(e,t,n)}),item:e({role:`radio`,focus:`roving`,keys:[`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`Enter`,` `],props:{value:`string`,disabled:`boolean`},selects:K({value:({key:e})=>[e,null],stop:({key:e})=>[e,null],exiting:[]}),state:(e,{key:t,props:n})=>wn(e,t,n),attrs:(e,{key:t,props:r,api:i})=>{let{checked:a,disabled:o}=wn(e,t,r);return{type:`button`,"aria-checked":String(a),disabled:r.disabled?``:void 0,"aria-disabled":o?`true`:void 0,tabindex:o?r.disabled?void 0:`-1`:i.internal.roving.tabIndex(e,{key:t,props:r}),...Tn(e,t,r),...n(e,t,i)}},press({api:e,key:t,props:n},r){r?.preventDefault(),n.disabled||e.internal.check(t,{reason:`item-press`,event:r})},on:{mousedown:(e,{store:t,key:n,props:r})=>{wn(t.get(),n,r).disabled&&e.preventDefault()},keydown:(e,{api:t,el:n})=>t.internal.onKeyDown(e,n),keyup:(e,{api:t,el:n,key:r,props:i})=>{e.key===` `&&!xn(n)&&!i.disabled&&t.internal.check(r,{reason:`item-press`,event:e})}},bind(e,t){let n=t.api.internal.roving.bind(e,t),r=k(e);return()=>{r(),n()}}}),input:e({props:{value:`string`,disabled:`boolean`},attrs:(e,{id:t,key:n,props:r})=>({type:`radio`,name:e.name??(e.required?t:void 0),value:n,form:e.form,checked:e.initial===n?``:void 0,required:e.required?``:void 0,disabled:e.disabled||r.disabled?``:void 0,"aria-hidden":`true`,tabindex:`-1`,style:P}),bind:(e,{api:t,store:n,key:r})=>N(e,{checked:()=>n.get().value===r,subscribe:n.subscribe,focus:t.focus,control:()=>t.internal.radio(r),activate:e=>{t.internal.itemProps(r).disabled||t.internal.check(r,{reason:`item-press`,event:e})},reset:t.internal.reset,disabled:t.internal.setFormDisabled})})}}var kn={group:`root`,item:`item`},An=[`left`,`right`,`top`,`bottom`,`width`,`height`],jn=e=>C(e.orientation,`horizontal`),Mn=L({name:`segmented-control`,options:{value:`string`,defaultValue:`string`,onValueChange:`callback`,disabled:`boolean`,readOnly:`boolean`,required:`boolean`,name:`string`,form:`string`,loop:`boolean`,orientation:`string`,controller:`value`},state:e=>yn(e,{orientation:jn(e),direction:`none`}),sync:e=>({...bn(e),orientation:jn(e)}),api:e=>Cn(e,kn),slots:e=>{let{group:t,item:n,input:r}=On(e,e=>({value:e.value,disabled:O(e),readOnly:e.readOnly,required:e.required,orientation:e.orientation??`horizontal`}));return{root:t,item:n,input:r,indicator:e({role:`presentation`,state:e=>({value:e.value,orientation:e.orientation??`horizontal`,direction:e.direction??`none`}),attrs:e=>({"data-orientation":e.orientation,"data-activation-direction":e.direction??`none`}),bind(e,{api:t,store:n}){let r=n.get().value,i=e=>e===null?void 0:t.internal.radio(e)?.getBoundingClientRect();return _n({list:()=>t.internal.group()??e.parentElement,active:()=>{let{value:e}=n.get();return e===null?void 0:t.internal.radio(e)},itemSelector:`[role="radio"]`,subscribe:t=>n.subscribe(()=>{if(n.get().value===r)return;let a=vn(i(r),i(n.get().value),n.get().orientation??`horizontal`);r=n.get().value,e.setAttribute(`data-activation-direction`,a),n.set({direction:a}),t()}),write(t){for(let n of An)t?e.style.setProperty(`--segmented-control-indicator-${n}`,`${t[n]}px`):e.style.removeProperty(`--segmented-control-indicator-${n}`)}})}})}},agent:{actions:[`setValue`],closed:!0}}),Nn=B(Mn,{indicator:`span`});function Pn({value:e,defaultValue:t,onValueChange:n,disabled:r,readOnly:i,required:a,name:o,form:s,loop:c,orientation:l,controller:u,debug:d,render:f,...p}){let m=ne(X.useContext(J)),h=H(Mn,{value:e,defaultValue:t,onValueChange:n,disabled:r||m?.disabled,readOnly:i,required:a,name:o??m?.name,form:s,loop:c,orientation:l,controller:u,debug:d});return z(h,`root`,{},{...p,render:re(m,`div`,f)})}function Fn(e){return z(Mn,`input`,e,{},`input`)}function In({value:e,disabled:t,render:n,...r}){let i=(0,$.jsx)(Fn,{value:e,disabled:t});return z(Mn,`item`,{value:e,disabled:t},{...r,render:re(null,`button`,n,i)},`button`)}Nn.Indicator;var Ln=80,Rn=Ln*1.35/120,zn=.12,Bn=.35,Vn=100,Hn=80;function Un(e,t,n){let r=getComputedStyle(e).borderTopLeftRadius;return r.endsWith(`%`)?Math.min(t,n)*parseFloat(r)/100:parseFloat(r)||0}var Wn=new WeakMap;function Gn(e,t,n,r,i,a,o,s){let c=Wn.get(t);c||Wn.set(t,c=new Map);let l=c.get(n);if(!l){let e=t.cloneNode(!0);e.removeAttribute(`class`),e.setAttribute(`xmlns`,`http://www.w3.org/2000/svg`),e.setAttribute(`width`,String(a)),e.setAttribute(`height`,String(o)),e.style.color=n,l=new Image,l.onload=s,l.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(e))}`,c.set(n,l)}l.complete&&l.naturalWidth&&e.drawImage(l,r,i,a,o)}var Kn=e=>!!e&&e!==`transparent`&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function qn(e,t,n,r,i,a){let o=n.getBoundingClientRect(),s;try{s=Intl.getCanonicalLocales(document.documentElement.lang)[0]}catch{}let c=n=>{if(n instanceof HTMLCanvasElement||n.hasAttribute(`data-glass-highlight`))return;let l=getComputedStyle(n);if(l.display===`none`||l.visibility===`hidden`)return;let u=n.getBoundingClientRect(),d=u.left-o.left,f=u.top-o.top;if(n instanceof SVGSVGElement){if(u.width<1||u.height<1)return;Gn(e,n,i(l.color),d,f,u.width,u.height,a),Gn(t,n,r,d,f,u.width,u.height,a)}else{if(l.display!==`contents`&&u.width>1&&u.height>1){let t=Math.min(parseFloat(l.borderTopLeftRadius)||0,u.width/2,u.height/2);Kn(l.backgroundColor)&&(e.beginPath(),e.roundRect(d,f,u.width,u.height,t),e.fillStyle=l.backgroundColor,e.fill());let n=parseFloat(l.borderTopWidth)||0;n>0&&l.borderTopStyle!==`none`&&Kn(l.borderTopColor)&&(e.beginPath(),e.roundRect(d+n/2,f+n/2,u.width-n,u.height-n,Math.max(0,t-n/2)),e.lineWidth=n,e.strokeStyle=l.borderTopColor,e.stroke())}for(let a of n.childNodes)if(a instanceof Element)c(a);else if(a.nodeType===Node.TEXT_NODE&&a.textContent?.trim()){let n=document.createRange();n.selectNodeContents(a);let c=n.getBoundingClientRect();if(c.width<1)continue;let u=a.textContent.trim(),d=l.textTransform===`uppercase`?u.toLocaleUpperCase(s):l.textTransform===`lowercase`?u.toLocaleLowerCase(s):u;for(let[n,a]of[[e,i(l.color)],[t,r]]){n.font=`${l.fontStyle} ${l.fontWeight} ${l.fontSize} ${l.fontFamily}`,n.letterSpacing=l.letterSpacing===`normal`?`0px`:l.letterSpacing,n.textAlign=`left`,n.textBaseline=`alphabetic`;let e=n.measureText(d);n.fillStyle=a,n.fillText(d,c.left-o.left,c.top-o.top+(c.height-e.fontBoundingBoxAscent-e.fontBoundingBoxDescent)/2+e.fontBoundingBoxAscent)}}}};c(n)}function Jn({value:e,orientation:t,disabled:n=!1}){let r=(0,X.useRef)(null),i=(0,X.useRef)(null);return(0,X.useEffect)(()=>{let e=r.current,a=e?.parentElement,o=e?.getContext(`2d`),s=n?null:m();if(!e||!a||!o||!s)return;let c=window.matchMedia(`(prefers-reduced-motion: reduce)`),l=null,u=!1,f=!1,y=!1,b=-1,x=!1,S=null,C=null,w=!1,T=!1,E=0,D=0,O=null,k=[0,0,0],A=[1,1,1],j=`white`,M=[1,1,1],N=e=>{let[t,n,r]=e.map(e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4);return .2126*t+.7152*n+.0722*r},P=e=>{let t=s.resolveColor(e),n=N([0,1,2].map(e=>_(M[e],t[e],t[3]))),r=N(M);return(Math.max(n,r)+.05)/(Math.min(n,r)+.05)},ee=e=>P(j)>=P(e)?j:e,F={x:0,v:0},I={x:0,v:0},L={x:0,v:0},R={x:0,v:0},z={x:0,v:0},B={x:0,v:0},V={x:1,v:0},H=e=>{F.x=e.x,I.x=e.y,L.x=e.w,R.x=e.h,z.x=e.r??Math.min(e.w,e.h)/2,F.v=I.v=L.v=R.v=z.v=0},U=()=>[...a.querySelectorAll(`[role="radio"], [role="tab"]`)].map(e=>{let t=a.getBoundingClientRect(),n=e.getBoundingClientRect();return{el:e,x:n.left-t.left+n.width/2,y:n.top-t.top+n.height/2,w:n.width,h:n.height}}),te=e=>e.length>=2&&Math.min(...e.map(e=>e.x+e.w/2))>Math.max(...e.map(e=>e.x-e.w/2))&&Math.max(...e.map(e=>e.y))-Math.min(...e.map(e=>e.y))>.5,W=()=>{if(t===`vertical`||t===`horizontal`)f=t===`vertical`;else{let e=a.getAttribute(`aria-orientation`)??a.getAttribute(`data-orientation`);f=e===`vertical`||e===`horizontal`?e===`vertical`:te(U())}a.style.touchAction=f?`pan-x`:`pan-y`},G=(e,t,n,r,i)=>{if(f){let e=n.map(e=>e.y);return{x:r.x,y:h(t,Math.min(...e),Math.max(...e)),w:r.w,h:r.h,r:i}}let a=n.map(e=>e.x);return{x:h(e,Math.min(...a),Math.max(...a)),y:r.y,w:r.w,h:r.h,r:i}},K=(e,t,n=U())=>{let r=f&&te(n),i=null,a=1/0;for(let o of n){let n=f?Math.abs(o.y-t)+(r?0:Math.max(0,Math.abs(o.x-e)-o.w/2)*4):Math.abs(o.x-e)+Math.abs(o.y-t)*4;n<a&&(a=n,i=o)}return i},q=()=>{u=!1,B.x=B.v=0,w=T=!1,V.x=1,V.v=0,O?.cancel(),O=null,l&&H(l),delete a.dataset.glassMoving,delete a.dataset.glassTraveling,J.dirty=!0,setTimeout(()=>{let e=a.querySelector(`[data-glass-highlight]`)?.parentElement;!u&&e&&(j=getComputedStyle(e).color)},400)},ne=!1,re=()=>{!u&&l&&(H(l),u=!0)},J={canvas:e,ctx:o,dirty:!1,visible:!1,step:(e,t)=>{if(!u||!l)return!1;if(t)return q(),!1;let n=l,r=S!==null||C!==null;if(r){let e=U(),t=S??F.x,r=C??I.x,i=K(t,r,e);i&&e.length&&(n=G(t,r,e,i,l.r))}else w&&(n={x:F.x,y:I.x,w:L.x,h:R.x,r:l.r});let i=r?g.drag:g.slide,o=v(F,n.x,i,e),c=v(I,n.y,i,e),d=v(L,n.w,i,e),p=v(R,n.h,i,e),m=n.r!==null&&v(z,n.r,i,e),h=!r&&Math.hypot(F.x-n.x,I.x-n.y)>(f?l.h:l.w)*.06;!ne||h||y||w||T||s.light(J,{brief:!0}),ne=h;let _=y||h||w;!_||T?delete a.dataset.glassTraveling:`glassMoving`in a.dataset&&(a.dataset.glassTraveling=``);let b=v(B,+!!_,g.press,e),x=v(V,+!T,g.press,e);if(T&&V.x<.02)return q(),!1;let E=o||c||d||p||b||m||x;return E||y||w||s.lit(J)||q(),E},lens:()=>{if(!u||!l)return null;let t=h(V.x,0,1.15);if(t<.02)return null;let n=h(B.x,-.12,1.15),r=h(B.x),i=1-r,o=Math.max(l.h,R.x),c=Math.round(o*.3+6),f=Math.round(o*1.1+8),p=a.getBoundingClientRect(),m=R.x/Ln*t,g=1+Bn*n,v=L.x/2*(1+zn*n)*t,y=R.x/2*g*t,b=_(Ln*.42,62*Rn,r),x=l.r===null,S=x?999:Math.min(z.x*g*t,v,y);return{left:-16,top:-c,width:a.offsetWidth+32,height:a.offsetHeight+c+f,unit:m,cx:16+F.x,cy:c+I.x,hx:v,hy:y,radius:S,bodyX:0,bevel:x?b:Math.min(b,S/m*1.2),band:x?void 0:b*.35,shadow:.12*_(.55,1,r),shadowSoftness:34*Rn*_(.6,1,r),shadowOffset:22*Rn*_(.5,1,r),strength:r,color:k,surface:A,edgeClear:0,refraction:{paint:(e,t)=>{e.translate(16,c),t.translate(16,c),qn(e,t,a,j,ee,()=>{J.dirty=!0,s.wake()})},refract:_(6,37,r)*Rn*_(.06,1,r),magnify:.12*r,dispersion:.12*r,blurCenter:_(.35,4,i),blurEdge:_(2.2,4,i),frost:i},cursorLight:!0,pointerLight:!0,reflection:{height:o,paint:(t,n)=>{d(t,document.body,{left:p.left-16,top:p.top-c,width:a.offsetWidth+32,height:a.offsetHeight+c+f},n,{skip:t=>t===e||t.hasAttribute(`data-glass-skip`),onStale:()=>{J.dirty=!0,s.wake()}})}},screenX:p.left+F.x,screenY:p.top+I.x}},drawn:()=>{!u||`glassMoving`in a.dataset||(a.dataset.glassMoving=``,a.dataset.glassTraveling=``)},lost:()=>{clearTimeout(E),clearTimeout(D),y=!1,b=-1,S=C=null,q()}},ie=()=>{let e=a.querySelector(`[data-glass-highlight]`),t=e?.parentElement;if(!e||!t)return null;let n=a.getBoundingClientRect(),r=t.getBoundingClientRect();if(r.width<2||r.height<2)return null;let i=s.resolveColor(getComputedStyle(e).backgroundColor);k=[i[0],i[1],i[2]];let o=s.resolveColor(p(a.parentElement));A=[o[0],o[1],o[2]];let c=s.resolveColor(getComputedStyle(a).backgroundColor);M=[_(o[0],c[0],c[3]),_(o[1],c[1],c[3]),_(o[2],c[2],c[3])];let l=getComputedStyle(t);u||(j=l.color);let d=Un(e,r.width,r.height);(l.overflowX!==`visible`||l.overflowY!==`visible`)&&(d=Math.max(d,Un(t,r.width,r.height)));let f=r.width,m=r.height;return{x:r.left-n.left+f/2,y:r.top-n.top+m/2,w:f,h:m,r:d>=Math.min(f,m)/2-.5?null:d}},Y=e=>{let t=j,n=l,r=ie();r&&n&&Math.abs(r.x-n.x)<.5&&Math.abs(r.y-n.y)<.5&&Math.abs(r.w-n.w)<.5&&Math.abs(r.h-n.h)<.5&&r.r===n.r||(w&&(w=T=!1,clearTimeout(D),O?.cancel(),O=null),!e||x||!r||!n||!J.visible||c.matches?(l=r,u&&!y&&q()):(j=t,re(),l=r,s.wake()))};i.current=Y,Y(!1);let ae=0,oe=0,se=!1,ce=e=>e.clientX-a.getBoundingClientRect().left,le=e=>e.clientY-a.getBoundingClientRect().top,ue=()=>{if(E=0,!y||u||!l||!J.visible)return;let e=U();if(!e.length)return;let t=S??ae,n=C??oe,r=K(t,n,e);if(!r)return;H(G(t,n,e,r,l.r)),V.x=V.v=0,B.x=1,B.v=0,w=u=!0,S=t,C=n;let i=a.querySelector(`[data-glass-highlight]`);O=i?.animate([{opacity:getComputedStyle(i).opacity},{opacity:0}],{duration:140,easing:`ease-out`,fill:`both`})??null,s.wake()},de=()=>{D=0,w&&!y&&(T=!0,O?.reverse(),s.wake())},X=e=>{if(e.pointerId!==b)return;let t=ce(e),n=le(e);!se&&Math.abs(f?n-oe:t-ae)<4||(se=!0,f?C=n:S=t,E&&(clearTimeout(E),ue()),s.wake())},fe=e=>{if(e.pointerId===b){if(b=-1,removeEventListener(`pointermove`,X),removeEventListener(`pointerup`,fe),removeEventListener(`pointercancel`,fe),clearTimeout(E),E=0,y=!1,se&&(S!==null||C!==null)&&e.type===`pointerup`){let e=K(S??F.x,C??I.x);e&&!e.el.querySelector(`[data-glass-highlight]`)?(e.el.dispatchEvent(new MouseEvent(`mousedown`,{bubbles:!0,cancelable:!0,button:0})),e.el.click()):w=!1}w&&(e.type===`pointercancel`?de():D=window.setTimeout(de,Hn)),S=C=null,s.wake()}},Z=e=>{if(x=!1,e.button!==0||b!==-1||c.matches||!l||!J.visible)return;let t=e.target instanceof Element?e.target.closest(`[role="radio"], [role="tab"]`):null;t&&(clearTimeout(E),clearTimeout(D),T&&q(),W(),y=!0,b=e.pointerId,se=!1,ae=ce(e),oe=le(e),!u&&!t.querySelector(`[data-glass-highlight]`)&&!t.matches(`:disabled, [aria-disabled="true"], [data-disabled]`)?E=window.setTimeout(ue,Vn):re(),addEventListener(`pointermove`,X),addEventListener(`pointerup`,fe),addEventListener(`pointercancel`,fe),s.wake())},pe=()=>{x=!0},me=e=>{b!==-1&&e.preventDefault()};a.addEventListener(`pointerdown`,Z),a.addEventListener(`keydown`,pe,{capture:!0}),a.addEventListener(`dragstart`,me);let he=a.style.touchAction;W();let Q=new MutationObserver(()=>W());Q.observe(a,{attributes:!0,attributeFilter:[`aria-orientation`,`data-orientation`]});let ge=new IntersectionObserver(([e])=>{J.visible=e.isIntersecting});ge.observe(a);let _e=new ResizeObserver(()=>{W(),u||Y(!1)});return _e.observe(a),s.add(J),()=>{s.remove(J),o.clearRect(0,0,e.width,e.height),ge.disconnect(),_e.disconnect(),Q.disconnect(),a.removeEventListener(`pointerdown`,Z),a.removeEventListener(`keydown`,pe,{capture:!0}),a.removeEventListener(`dragstart`,me),removeEventListener(`pointermove`,X),removeEventListener(`pointerup`,fe),removeEventListener(`pointercancel`,fe),clearTimeout(E),clearTimeout(D),O?.cancel(),a.style.touchAction=he,i.current=null,delete a.dataset.glassMoving,delete a.dataset.glassTraveling}},[n,t]),(0,X.useEffect)(()=>{i.current?.(!0)},[e]),(0,$.jsxs)($.Fragment,{children:[(0,$.jsx)(o,{}),(0,$.jsx)(`canvas`,{ref:r,"aria-hidden":!0,style:{position:`absolute`,zIndex:30,maxWidth:`none`,pointerEvents:`none`,width:0,height:0}})]})}var Yn={sm:`h-7 px-3 text-xs gap-1.5 [&_svg]:size-3.5`,md:`h-8 px-3.5 text-[13px] gap-1.5 [&_svg]:size-4`,lg:`h-10 px-4 text-sm gap-2 [&_svg]:size-4`},Xn={sm:`rounded-[18px]`,md:`rounded-[20px]`,lg:`rounded-[24px]`};function Zn({options:e,value:t,onValueChange:n,orientation:r=`horizontal`,name:i,size:a=`md`,highlightClassName:o=`bg-white dark:bg-neutral-700`,className:s=``,...c}){let l=r===`vertical`,u=/(^|\s)!?rounded-/.test(s)?``:l?Xn[a]:`rounded-full`;return(0,$.jsxs)(Pn,{"aria-label":c[`aria-label`],value:t,onValueChange:e=>{e!==null&&n(e)},orientation:r,name:i,"data-glass-host":``,className:`relative isolate inline-flex ${l?`flex-col items-stretch`:`items-center`} gap-1 ${u} bg-black/[0.05] p-1 dark:bg-white/[0.08] ${s}`,children:[(0,$.jsx)(Jn,{value:t,orientation:r}),e.map(e=>{let n=e.value===t;return(0,$.jsxs)(In,{value:e.value,"aria-label":e[`aria-label`],className:`relative inline-flex cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors duration-200 outline-none [[data-glass-moving]_&]:transition-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] [&_svg]:shrink-0 ${Yn[a]} ${n?`text-neutral-900 dark:text-white [[data-glass-traveling]_&]:text-neutral-500 dark:[[data-glass-traveling]_&]:text-neutral-400`:`text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white`}`,children:[n&&(0,$.jsx)(`span`,{"aria-hidden":!0,"data-glass-highlight":``,className:`absolute inset-0 rounded-full [[data-glass-moving]_&]:opacity-0 ${o}`}),e.icon&&(0,$.jsx)(`span`,{className:`relative z-20 flex`,children:e.icon}),e.label!==void 0&&e.label!==null&&e.label!==``&&(0,$.jsx)(`span`,{className:`relative z-20`,children:e.label})]},e.value)})]})}var Qn=80,$n=Qn*1.35/120,er=3.5,tr=1.6;function nr({children:e,dotColor:t,speed:n=.4,tint:r=.82,className:i=``}){let s=(0,X.useRef)(null);return(0,X.useEffect)(()=>{let i=s.current,o=i?.parentElement,c=i?.getContext(`2d`),l=m();if(!i||!o||!c||!l)return;let u=0,f=0,h=[1,1,1],g=`blue`,_=`white`,v=`white`,b=`600 12px sans-serif`,x=0,S=!1,C=1,w=!1,T={canvas:document.createElement(`canvas`),small:document.createElement(`canvas`),stale:!0,at:0},E=()=>{u=o.offsetWidth,f=o.offsetHeight;let e=l.resolveColor(p(o.parentElement));h=[e[0],e[1],e[2]];let n=`glassReady`in o.dataset;n&&delete o.dataset.glassReady;let r=getComputedStyle(o),i=l.resolveColor(r.backgroundColor);n&&(o.dataset.glassReady=``),g=y([i[0],i[1],i[2]]),_=r.color,v=t??r.color,b=`${r.fontWeight} ${r.fontSize} ${r.fontFamily}`,T.stale=!0},D={canvas:i,ctx:c,dirty:!0,visible:!1,step:(e,t)=>(S=t,t||!D.visible?!1:(C+=((w?er:1)-C)*Math.min(1,e*tr),x+=e*n*C,!0)),lens:t=>{if((t||!u)&&E(),u<2||f<2)return null;let n=Math.round(f*.9+6),i=o.getBoundingClientRect();return{left:-6,top:-8,width:u+12,height:f+8+n,unit:f/Qn,cx:6+u/2,cy:8+f/2,hx:u/2,hy:f/2,radius:999,bodyX:0,bevel:Qn*.42,shadow:.1,shadowSoftness:30*$n,shadowOffset:12*$n,strength:1,color:h,surface:h,edgeClear:0,refraction:{paint:t=>{let s=t.getTransform().a;t.translate(6,8);let c=performance.now(),d=t.canvas.width,p=t.canvas.height;if(T.stale||c-T.at>500){T.stale=!1,T.at=c;let e=Math.max(1,Math.round(d/4)),t=Math.max(1,Math.round(p/4));T.small.width=e,T.small.height=t;let r=T.small.getContext(`2d`);if(r){r.setTransform(s/4,0,0,s/4,6*s/4,8*s/4),r.fillStyle=y(h),r.fillRect(-6,-8,d,p);let e=o.offsetParent??document.body;a(r,e,{origin:{left:i.left,top:i.top},region:{left:i.left-6,top:i.top-8,right:i.right+6,bottom:i.bottom+n},skip:e=>e===o,onStale:()=>{T.stale=!0,D.dirty=!0,l.wake()}})}}t.save(),t.setTransform(1,0,0,1,0,0),t.imageSmoothingQuality=`high`,t.drawImage(T.small,0,0,d,p),t.restore(),t.globalAlpha=r,t.fillStyle=g,t.fillRect(-6,-8,u+12,f+8+n),t.globalAlpha=1,t.font=b,t.textBaseline=`middle`,t.fillStyle=_;let m=f/2+.5;if(S){t.textAlign=`center`,t.fillText(e,u/2,m);return}let C=t.measureText(e).width+12;t.textAlign=`left`;for(let n=-(x%1*C)-C;n<u+C;n+=C)t.fillStyle=_,t.fillText(e,n+6,m),t.fillStyle=v,t.fillRect(n-2,f/2-1.5,4,4)},refract:22*$n,magnify:.1,dispersion:.12,blurCenter:0,blurEdge:2.2,frost:0},cursorLight:!0,pointerLight:!0,reflection:r>.6?void 0:{height:f,paint:(e,t)=>{d(e,document.body,{left:i.left-6,top:i.top-8,width:u+12,height:f+8+n},t,{skip:e=>e===o||e.hasAttribute(`data-glass-skip`),onStale:O})}},screenX:i.left+u/2,screenY:i.top+f/2}},drawn:()=>{o.dataset.glassReady=``},lost:()=>{delete o.dataset.glassReady}},O=()=>{D.dirty=!0,l.wake()},k=new IntersectionObserver(([e])=>{D.visible=e.isIntersecting,O()});k.observe(o);let A=new ResizeObserver(O);A.observe(o);let j=o.offsetParent;j&&A.observe(j);let M=e=>{e.pointerType===`mouse`&&(w=!0)},N=()=>{w=!1};return j?.addEventListener(`pointerenter`,M),j?.addEventListener(`pointerleave`,N),l.add(D),()=>{l.remove(D),c.clearRect(0,0,i.width,i.height),k.disconnect(),A.disconnect(),j?.removeEventListener(`pointerenter`,M),j?.removeEventListener(`pointerleave`,N),delete o.dataset.glassReady}},[e,t,n,r]),(0,$.jsxs)(`span`,{"data-glass-host":``,className:`pointer-events-none inline-flex h-[22px] w-16 items-center overflow-visible rounded-full bg-[#3291FF] text-xs leading-none font-semibold tracking-[-0.01em] [:where(&)]:text-white ${i}`,children:[(0,$.jsx)(o,{}),(0,$.jsx)(`canvas`,{ref:s,"aria-hidden":!0,style:{position:`absolute`,maxWidth:`none`,pointerEvents:`none`,width:0,height:0}}),(0,$.jsx)(`span`,{className:`sr-only`,children:e}),(0,$.jsx)(`span`,{"aria-hidden":!0,"data-glass-fallback":``,className:`flex w-full overflow-hidden rounded-full [mask-image:linear-gradient(to_right,transparent,#000_18%,#000_82%,transparent)] motion-reduce:hidden`,children:(0,$.jsx)(`span`,{"data-glass-marquee":``,className:`flex w-max shrink-0 items-center`,children:Array.from({length:4},(n,r)=>(0,$.jsxs)(`span`,{className:`flex items-center`,children:[(0,$.jsx)(`span`,{className:`px-1`,children:e}),(0,$.jsx)(`span`,{className:`size-1`,style:{background:t??`currentColor`}})]},r))})}),(0,$.jsx)(`span`,{"aria-hidden":!0,"data-glass-fallback":``,className:`hidden w-full text-center motion-reduce:block`,children:e})]})}var rr=80,ir={speed:.6,from:.5,window:80},ar=rr*1.35/120,or=.12,sr=.2,cr=.12,lr={omega:17,zeta:.8},ur=.2,dr=.74,fr=.043,pr=1.35,mr=.8,hr={omega:24,zeta:.32},gr=.78,_r=16,vr=.75,yr=1.15,br=.2,xr=.6,Sr=`transition-[filter] duration-200 [[data-glass-traveling]_&]:[filter:drop-shadow(0_0_5px_rgb(255_255_255/0.35))]`,Cr=.8,wr=6,Tr=`inset(8px 0 round 999px)`,Er=.9,Dr=4200,Or={seconds:2,spread:2,reach:75},kr=e=>{let t=`linear-gradient(90deg,#0000,#000,#0000) center / ${2*Or.spread*e}px 100% no-repeat`;return{mask:t,WebkitMask:t}},Ar=.6,jr={omega:18,zeta:1},Mr={omega:40,zeta:1},Nr={omega:20,zeta:1},Pr={omega:30,zeta:1},Fr=.25,Ir=4,Lr=.75,Rr=.09,zr=.12,Br=29,Vr=18.7,Hr=.99,Ur={omega:13.4,zeta:1},Wr={omega:22,zeta:.75},Gr={sm:{host:`h-10 text-[13px] [&_svg]:size-4`,thumb:`size-8`,fill:`h-12 w-8`,label:`left-10`,copy:`left-9 h-10`},md:{host:`h-12 text-sm [&_svg]:size-[18px]`,thumb:`size-10`,fill:`h-14 w-10`,label:`left-12`,copy:`left-11 h-12`},lg:{host:`h-14 text-[15px] [&_svg]:size-5`,thumb:`size-12`,fill:`h-16 w-12`,label:`left-14`,copy:`left-[52px] h-14`},xl:{host:`h-24 text-[20px] [&_svg]:size-8`,thumb:`size-[88px]`,fill:`h-[104px] w-[88px]`,label:`left-24`,copy:`left-[92px] h-24`}},Kr={viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeLinecap:`round`,strokeLinejoin:`round`},qr=[9.5,5.5,16,12,9.5,18.5],Jr=[4.5,12.75,10.5,18.75,19.5,5.25],Yr=e=>{let t=qr.map((t,n)=>+_(t,Jr[n],e).toFixed(2));return`M${t[0]} ${t[1]}L${t[2]} ${t[3]}L${t[4]} ${t[5]}`},Xr=()=>(0,$.jsx)(`svg`,{...Kr,strokeWidth:`2.5`,"data-glass-spin":``,children:(0,$.jsx)(`path`,{d:`M21 12a9 9 0 1 1-6.22-8.56`})});function Zr({children:e,onConfirm:t,onConfirmError:n,pendingLabel:r,successLabel:i,errorLabel:s,threshold:c=.9,resetAfter:l=0,hint:u=!0,shimmer:y=!0,icon:x,size:S=`md`,fillClassName:C=`bg-[#3291FF] text-white`,fill:w=!0,mirror:T=!1,disabled:E=!1,className:D=``}){let O=Gr[S],[k,A]=(0,X.useState)(`idle`),[j,M]=(0,X.useState)(!1),[N,P]=(0,X.useState)(!1),ee=(0,X.useRef)(null),F=(0,X.useRef)(null),I=(0,X.useRef)(null),L=(0,X.useRef)(!0),R=(0,X.useRef)(``),z=e=>{A(`idle`),M(e),I.current?.unlock()},B=async()=>{P(!0),M(!1),A(`pending`);try{await t(),L.current&&A(`success`)}catch(e){L.current&&z(!0),n?.(e)}},V=j?s??e:e,H=y&&!j&&!E,U=(0,X.useRef)({run:B,threshold:c,hint:u,disabled:E,state:k,fill:w,mirror:T,shimmers:H});U.current={run:B,threshold:c,hint:u,disabled:E,state:k,fill:w,mirror:T,shimmers:H},(0,X.useEffect)(()=>(L.current=!0,()=>{L.current=!1}),[]),(0,X.useLayoutEffect)(()=>I.current?.wake(),[k,H,E]),(0,X.useEffect)(()=>{if(k!==`success`||!l)return;let e=setTimeout(()=>z(!1),l);return()=>clearTimeout(e)},[k,l]),(0,X.useEffect)(()=>{let e=ee.current,t=F.current,n=t?.getContext(`2d`);if(!e||!t||!n)return;let r=t=>e.querySelector(`[data-glass-slide="${t}"]`),i=r(`track`),o=r(`bed`),s=r(`label`),c=r(`fill`),l=r(`copy`),u=r(`status`),y=r(`thumb`),x=r(`disc`),S=r(`done`),C=r(`mark`),w=r(`glyph`),T=r(`spinner`),E=r(`check`);if(!i||!o||!s||!c||!l||!u||!y||!x||!S||!C||!T||!E)return;let D=C.querySelector(`[data-glass-slide="ink"]`),O=E.querySelector(`path`),k=m(),A=window.matchMedia(`(prefers-reduced-motion: reduce)`),j=0,M=0,N=0,P=0,L=1,R=[1,1,1],z=[.2,.57,1],B=[1,1,1],V=`none`,H=U.current.state!==`idle`,te=H,W=!1,G=0,K=0,q=-1,ne=[],re=0,J=0,ie=!1,Y=!1,ae=``,oe={x:0,v:0},se={x:0,v:0},ce=1,le=1,ue=0,de={x:0,v:0},X=8,fe=8,Z=!1,pe=``,me=!1,he=!1,Q={x:0,v:0},ge={x:+!!H,v:0},_e={x:0,v:0},ve={x:0,v:0},ye={x:0,v:0},be={x:0,v:0},xe={x:0,v:0},Se={x:0,v:0},Ce=U.current.state===`success`,we=``,Te=!1,Ee=!1,De=[],Oe=()=>{let e=r(`band`),t=e?.firstElementChild,n=!!e&&!!t&&U.current.shimmers&&qe.visible&&!Te&&!A.matches;if(n===Ee||(Ee=n,De.forEach(e=>e.cancel()),De=[],!n||!e||!t))return;let i=`translateX(${Or.reach}%)`,a=`translateX(${-Or.reach}%)`,o={duration:Or.seconds*1e3,iterations:1/0};De=[e.animate({transform:[a,i]},o),t.animate({transform:[i,a]},o)]},ke=null,Ae=null,je=``,Me=()=>void(je=``),Ne=(e,t)=>{let n=Ee?r(`band`):null,i=n?.firstElementChild;if(!n||!i)return;let o=i.getBoundingClientRect(),l=n.getBoundingClientRect(),u=Math.ceil(o.width),d=Math.ceil(o.height),f=(ke??=document.createElement(`canvas`)).getContext(`2d`),p=(Ae??=document.createElement(`canvas`)).getContext(`2d`);if(!f||!p||!u||!d)return;let m=Math.min(2,window.devicePixelRatio||1);ke.width=Math.ceil(u*m),ke.height=Math.ceil(d*m);let h=getComputedStyle(i),g=`${u}|${d}|${m}|${i.textContent}|${h.color}|${h.font}|${h.letterSpacing}|${h.textTransform}|${h.direction}|${document.documentElement.lang}`;g!==je&&(je=g,Ae.width=ke.width,Ae.height=ke.height,p.setTransform(m,0,0,m,0,0),a(p,i,{origin:o})),f.drawImage(Ae,0,0),f.setTransform(m,0,0,m,0,0);let _=l.left+l.width/2-o.left,v=Or.spread*(i.textContent??``).length,y=f.createLinearGradient(_-v,0,_+v,0);if(y.addColorStop(0,`rgba(0,0,0,0)`),y.addColorStop(.5,`#000`),y.addColorStop(1,`rgba(0,0,0,0)`),f.globalCompositeOperation=`destination-in`,f.fillStyle=y,f.fillRect(0,0,u,d),e.save(),pe!==`hidden`){let n=c.getBoundingClientRect().right-t.left;e.beginPath(),e.rect(n,-1e4,2e4,2e4),e.clip()}e.globalAlpha=Number(s.style.opacity||1),e.drawImage(ke,o.left-t.left,o.top-t.top,u,d),e.restore()},Pe=()=>{if(j=e.offsetWidth,M=e.offsetHeight,N=y.offsetWidth,P=(M-N)/2,L=Math.max(1,j-M),X=Math.max(0,-o.offsetTop),fe=Math.max(0,P-c.offsetTop),e.style.setProperty(`--glass-slide-ink`,getComputedStyle(c).color),l.style.width=`${j-M}px`,te&&V===`none`&&(oe.x=se.x=L),k){let t=k.resolveColor(getComputedStyle(x).backgroundColor);R=[t[0],t[1],t[2]];let n=k.resolveColor(getComputedStyle(S).backgroundColor);z=[n[0],n[1],n[2]];let r=k.resolveColor(p(e.parentElement));B=[r[0],r[1],r[2]]}},Fe=()=>{let t=h(oe.x/L),n=h(ge.x),r=n*L,a=N/2,d=V===`drag`?0:Math.max(0,-oe.x),p=Math.min(br,yr*d/N),m=Math.max(oe.x,-(P+a*p));ue=m;let g=Math.min(0,ue+a*p),v=Math.max(0,se.x-r-g),b=Math.max(0,ue-r-g),k=b-v,A=12*t,ee=h(Math.abs(oe.v)/(22*N)),F=Math.min(_r,vr*Math.min(P,Math.max(0,-m))),I=Math.min(_r,gr*Math.max(0,m-L));ce=(1+sr*ee)*(1-p)*(1+zr*xe.x),le=(1-cr*ee)*(1+xr*p)*(1+zr*Se.x),x.style.scale=Math.abs(ce-1)>.004||Math.abs(le-1)>.004?`${ce.toFixed(3)} ${le.toFixed(3)}`:``;let R=String(+((1-.7*t)*(1-f(0,1/3,n))).toFixed(3)),z=Math.max(0,de.x)*fr*M*(1+mr*ee),B=pr*N/2;y.style.translate=`${ue.toFixed(2)}px`,i.style.left=`${(r-F).toFixed(2)}px`,i.style.right=`${(-I).toFixed(2)}px`,c.style.translate=`${(r+g).toFixed(2)}px`,c.style.width=`${(Math.max(v,b)+N).toFixed(2)}px`;let H=z*Cr;if(k>.5||H>.02){let e=v+a,t=b+a,n=e=>H*Math.exp(-(((e-t)/B)**2)),r=Math.max(1,Math.round((e-a)/6)),i=``,o=``;for(let t=0;t<=r;t++){let s=a+(e-a)*t/r,c=n(s);i+=`L${s.toFixed(1)} ${(fe-c).toFixed(2)}`,o=`L${s.toFixed(1)} ${(fe+N+c).toFixed(2)}${o}`}let s=e,l=``,u=``;if(k>.5){let r=Math.min(ur*k,dr*a),i=(e+k/2).toFixed(1),o=(fe+r).toFixed(2),c=(fe+N-r).toFixed(2);l=`C${i} ${o} ${i} ${o} ${t.toFixed(1)} ${(fe-n(t)).toFixed(2)}`,u=`C${i} ${c} ${i} ${c} ${e.toFixed(1)} ${(fe+N+n(e)).toFixed(2)}`,s=t}let d=n(a),f=n(s),p=e=>`A${a} ${(a+e).toFixed(2)} 0 0 1 `;c.style.clipPath=`path('M${a} ${(fe-d).toFixed(2)}${i}${l}${p(f)}${s.toFixed(1)} ${(fe+N+f).toFixed(2)}${u}${o}${p(d)}${a} ${(fe-d).toFixed(2)}Z')`,Z=!0}else Z&&=(c.style.clipPath=Tr,!1);let te=Math.max(v,b)-.5,W=U.current.fill?_(Y?h(Q.x):0,1,h(te/wr)):0,G=W<.01?`hidden`:W>.99?``:String(+W.toFixed(3));G!==pe&&(pe=G,c.style.visibility=G===`hidden`?`hidden`:``,c.style.opacity=G===`hidden`?``:G);let K=j-r+F+I;if(z>.02&&K-M>1){let e=M/2,t=P+ue+N/2-r+F,n=e=>z*Math.exp(-(((e-t)/B)**2)),i=Math.max(2,Math.round((K-M)/6)),a=``,s=``;for(let t=0;t<=i;t++){let r=e+(K-M)*t/i,o=n(r);a+=`L${r.toFixed(1)} ${(X-o).toFixed(2)}`,s=`L${r.toFixed(1)} ${(X+M+o).toFixed(2)}${s}`}let c=n(e),l=n(K-e),u=t=>`A${e} ${(e+t).toFixed(2)} 0 0 1 `;o.style.clipPath=`path('M${e} ${(X-c).toFixed(2)}${a}${u(l)}${(K-e).toFixed(1)} ${(X+M+l).toFixed(2)}${s}${u(c)}${e} ${(X-c).toFixed(2)}Z')`,he=!0}else he&&=(o.style.clipPath=Tr,!1);s.style.translate=`${A.toFixed(2)}px`,s.style.opacity=R,Te=+R<.01,l.style.translate=`${(A-r-g).toFixed(2)}px`,l.style.opacity=R,u.style.opacity=String(+f(.5,1,n).toFixed(3));let q=+h(_e.x).toFixed(3),ne=+h(ve.x).toFixed(3),re=+h(ye.x).toFixed(3),J=+h(be.x).toFixed(3),ie=`${q} ${ne} ${re} ${J} ${Y}`;if(ie!==we){if(we=ie,S.style.opacity=Y?`0`:String(+Math.sqrt(ne).toFixed(3)),o.style.opacity=ne>0?String(+(1-ne).toFixed(3)):``,x.style.opacity=ne>0&&!Y?String(+(1-ne).toFixed(3)):``,C.style.opacity=String(+((1-q)*(1-J)).toFixed(3)),T.style.opacity=String(q),E.style.opacity=String(+((1-q)*J).toFixed(3)),D&&O){let e=Yr(re);D.setAttribute(`d`,e),O.setAttribute(`d`,e)}else if(w){let e=J>0&&J<1;w.style.scale=e?String(+_(1,Fr,J).toFixed(3)):``,w.style.filter=e?`blur(${+(Ir*J).toFixed(2)}px)`:``,E.style.scale=e?String(+_(Fr,1,J).toFixed(3)):``,E.style.filter=e?`blur(${+(Ir*(1-J)).toFixed(2)}px)`:``}}let me=String(Math.round(t*100));me!==ae&&e.setAttribute(`aria-valuenow`,ae=me)},Ie=()=>{Y&&(Y=!1,Q.x=Q.v=0,delete e.dataset.glassMoving,delete e.dataset.glassTraveling,qe.dirty=!0)},Le=()=>{!Y&&k&&qe.visible&&!A.matches&&(Pe(),Y=!0)},Re=()=>{H=!0,V=`none`,e.style.cursor=``},ze=null,Be=!1,Ve=(t,n)=>(ze=Be&&Y?e.getBoundingClientRect():null,Be=He(t,n),Be),He=(t,n)=>{let r=H?L:0;V===`drag`?r=G<0?P*G/(N/2-G):Math.min(G,L):V===`keys`?r=J*L:V===`hold`&&(re=n?1:Math.min(1,re+t/Er),r=re*L,re>=1&&Re());let i=!1;if(n)oe.x=se.x=r,oe.v=se.v=de.x=de.v=0,Ie();else{let n=V===`drag`||V===`hold`;V!==`none`&&(me=!1);let a=v(oe,r,n?g.drag:me?Wr:g.slide,t);a||(me=!1);let o=Y&&(n||Math.abs(oe.x-r)>N*.06),s=Y&&v(Q,+!!o,g.press,t);if(Y){let t=H&&V===`none`&&!U.current.fill&&Q.x>.5;!o&&!t?delete e.dataset.glassTraveling:`glassMoving`in e.dataset&&(e.dataset.glassTraveling=``)}let c=v(se,oe.x,lr,t),l=v(de,+!!n,hr,t);i=a||s||c||l}H&&!te&&!W&&Math.abs(oe.x-L)<=N*.06&&(te=!0,ie=!0,U.current.run());let a=+!!te,o=!1;n?(ge.x=a,ge.v=0):o=v(ge,a,Ur,t);let s=!1;W&&ge.x<=Rr&&(W=H=!1,s=me=!0);let c=U.current.state,l=c===`success`&&V===`none`&&ge.x>Hr;l&&!Ce&&!n&&(xe.v+=Br,Se.v+=Vr,k?.light(qe,{on:x,press:!0,brief:!0})),Ce=l;let u=+(c===`pending`&&ge.x>Ar),d=l||c!==`success`&&ve.x>.5&&ge.x>Lr?1:0,f=+!!l,p=!1;if(n)_e.x=u,ve.x=be.x=d,ye.x=f,xe.x=Se.x=0,_e.v=ve.v=ye.v=be.v=xe.v=Se.v=0;else{let e=v(_e,u,u?jr:Mr,t),n=v(ve,d,Mr,t),r=v(ye,f,Nr,t),i=v(be,d,D?Mr:Pr,t),a=v(xe,0,g.hoverX,t),o=v(Se,0,g.hoverY,t);p=e||n||r||i||a||o}Fe(),Oe();let m=Ee&&Y&&Q.x>.05;return i||o||p||s||m||V===`hold`&&!n},Ue=0,We=0,Ge=e=>{Ue=0;let t=We?Math.min((e-We)/1e3,1/30):1/60;We=e,Ve(t,A.matches)?Ue=requestAnimationFrame(Ge):We=0},Ke=()=>{k?k.wake():Ue||=requestAnimationFrame(Ge)},qe={canvas:t,ctx:n,dirty:!1,visible:!1,step:Ve,lens:n=>{if(!Y||!k)return null;n&&(Pe(),Me());let r=h(Q.x,-.12,1.15),i=h(Q.x),o=1-i,s=U.current.state===`idle`?0:72,c=Math.round(N*.75+12)+_r+s,l=Math.round(N*.3+6)+s,u=Math.round(N*1.1+8)+s,f=ze??e.getBoundingClientRect();ze=null;let p=P+ue+N/2,m=k;return{left:-c,top:-l,width:j+2*c,height:M+l+u,unit:N/rr,cx:c+p,cy:l+M/2,hx:N/2*(1+or*r)*ce,hy:N/2*(1+or*r)*le,radius:999,bodyX:0,bevel:_(rr*.42,62*ar,i),shadow:.12*_(.55,1,i),shadowSoftness:34*ar*_(.6,1,i),shadowOffset:22*ar*_(.5,1,i),strength:1,color:b(R,z,h(ve.x)),surface:B,edgeClear:0,refraction:{paint:n=>{n.translate(c,l),a(n,e,{origin:f,skip:e=>e===t||e===y||e.dataset.glassSlide===`band`,onStale:()=>{qe.dirty=!0,m.wake()}}),Ne(n,f)},refract:_(6,37,i)*ar*_(.06,1,i),magnify:.12*i,dispersion:.12*i,blurCenter:_(.35,4,o),blurEdge:_(2.2,4,o),frost:o,part:!0},cursorLight:!0,pointerLight:!0,reflection:U.current.mirror?{height:N,paint:(e,n)=>{d(e,document.body,{left:f.left-c,top:f.top-l,width:j+2*c,height:M+l+u},n,{skip:e=>e===t||e===y||e.hasAttribute(`data-glass-skip`),onStale:()=>{qe.dirty=!0,m.wake()}})}}:void 0,screenX:f.left+p,screenY:f.top+M/2}},drawn:()=>{!Y||`glassMoving`in e.dataset||(e.dataset.glassMoving=``,(V!==`none`||Q.x>.05)&&(e.dataset.glassTraveling=``))},lost:()=>{k=null,Ie(),Ke()}},Je=()=>!H&&!U.current.disabled&&U.current.state===`idle`,Ye=t=>t.clientX-e.getBoundingClientRect().left,Xe=e=>{if(V!==`drag`||e.pointerId!==q)return;G=Ye(e)-K;let t=e.timeStamp;for(ne.push({x:G,t});ne.length>2&&t-ne[0].t>ir.window;)ne.shift();G>=L&&Re(),Ke()},Ze=t=>{if(V!==`drag`||t.pointerId!==q)return;q=-1,e.style.cursor=``;let n=h(G,0,L)/L,r=ne[0],i=r&&t.timeStamp-r.t>0&&t.timeStamp-r.t<=ir.window*2?(G-r.x)/(t.timeStamp-r.t):0;ne=[],t.type===`pointerup`&&(n>=U.current.threshold||n>=ir.from&&i>=ir.speed)?Re():V=`none`,Ke()},Qe=t=>{if(t.button!==0||V===`drag`||!Je())return;let n=Ye(t),r=P+oe.x;if(!(n<r-10||n>r+N+10)){ie=!0,V=`drag`,q=t.pointerId,K=n-oe.x,G=oe.x,ne=[{x:oe.x,t:t.timeStamp}];try{e.setPointerCapture(t.pointerId)}catch{}e.style.cursor=`grabbing`,Le(),Ke()}},$e=e=>{if(!Je())return;let t=e.key,n=t===`ArrowRight`||t===`ArrowUp`?.1:t===`ArrowLeft`||t===`ArrowDown`?-.1:t===`PageUp`?.25:t===`PageDown`?-.25:0,r=t===` `||t===`Enter`;(n||r||t===`Home`||t===`End`)&&(e.preventDefault(),V===`drag`||r&&e.repeat||(ie=!0,r?(V=`hold`,re=h(oe.x/L)):(J=t===`Home`?0:t===`End`?1:h((V===`keys`?J:0)+n),V=`keys`,J>=.999?Re():J<=.001&&(V=`none`)),Le(),Ke()))},et=()=>{(V===`hold`||V===`keys`)&&(V=`none`,Ke())},tt=e=>{V===`hold`&&(e.key===` `||e.key===`Enter`)&&et()};I.current={unlock:()=>{H&&(te=!1,W=!0,V=`none`,Ke())},wake:()=>{U.current.disabled&&!te&&!W&&(q!==-1&&e.hasPointerCapture(q)&&e.releasePointerCapture(q),q=-1,ne=[],e.style.cursor=``,V=`none`,H=!1),Oe(),Ke()}},e.addEventListener(`pointerdown`,Qe),e.addEventListener(`pointermove`,Xe),e.addEventListener(`pointerup`,Ze),e.addEventListener(`pointercancel`,Ze),e.addEventListener(`keydown`,$e),e.addEventListener(`keyup`,tt),e.addEventListener(`blur`,et);let nt=new IntersectionObserver(([e])=>{qe.visible=e.isIntersecting,qe.visible&&(Le(),qe.dirty=!0,Ke()),Oe()});nt.observe(e);let rt=new ResizeObserver(()=>{Pe(),Fe(),Y&&(qe.dirty=!0),Ke()});rt.observe(e),document.fonts?.addEventListener(`loadingdone`,Me);let it=setInterval(()=>{!ie&&U.current.hint&&Je()&&V===`none`&&qe.visible&&!A.matches&&!document.hidden&&(oe.v=8*N,Ke())},Dr);return Pe(),Fe(),k?.add(qe),()=>{k?.remove(qe),cancelAnimationFrame(Ue),clearInterval(it),De.forEach(e=>e.cancel()),n.clearRect(0,0,t.width,t.height),nt.disconnect(),rt.disconnect(),document.fonts?.removeEventListener(`loadingdone`,Me),e.removeEventListener(`pointerdown`,Qe),e.removeEventListener(`pointermove`,Xe),e.removeEventListener(`pointerup`,Ze),e.removeEventListener(`pointercancel`,Ze),e.removeEventListener(`keydown`,$e),e.removeEventListener(`keyup`,tt),e.removeEventListener(`blur`,et),e.style.cursor=``,delete e.dataset.glassMoving,delete e.dataset.glassTraveling,e.style.removeProperty(`--glass-slide-ink`),I.current=null}},[]);let te=N?{"data-glass-in":``}:{},W=k===`pending`?r??``:k===`success`?i??``:``;W&&(R.current=W);let G=`absolute flex items-center justify-center overflow-hidden px-2`,K=`absolute inset-0 flex items-center justify-center opacity-0`;return(0,$.jsxs)(`div`,{ref:ee,role:`slider`,tabIndex:E?-1:0,"aria-label":e,"aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":k===`idle`?0:100,"aria-valuetext":W||void 0,"aria-busy":k===`pending`,"aria-disabled":E||k!==`idle`||void 0,"data-glass-host":``,"data-state":k,"data-disabled":E?``:void 0,className:`relative isolate block w-full cursor-grab touch-pan-y [-webkit-tap-highlight-color:transparent] rounded-full font-medium whitespace-nowrap text-neutral-600 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 aria-disabled:cursor-default data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 dark:text-neutral-300 ${O.host} ${D}`,children:[(0,$.jsx)(o,{}),(0,$.jsx)(`canvas`,{ref:F,"aria-hidden":!0,style:{position:`absolute`,zIndex:30,maxWidth:`none`,pointerEvents:`none`,width:0,height:0}}),(0,$.jsxs)(`span`,{"aria-hidden":!0,"data-glass-slide":`track`,className:`absolute inset-y-0 right-0 left-0`,children:[(0,$.jsx)(`span`,{"data-glass-slide":`bed`,className:`absolute inset-x-0 -inset-y-2 rounded-full bg-black/[0.06] dark:bg-white/[0.1]`,style:{clipPath:Tr}}),(0,$.jsx)(`span`,{"data-glass-slide":`done`,className:`absolute inset-0 rounded-full opacity-0 ${C}`}),(0,$.jsx)(`span`,{"data-glass-slide":`status`,className:`absolute top-0 right-full flex h-full items-center pr-3 text-neutral-900 opacity-0 dark:text-white`,children:(0,$.jsx)(`span`,{...te,children:R.current},R.current)})]}),(0,$.jsx)(`span`,{"aria-hidden":!0,"data-glass-slide":`label`,className:`${G} inset-y-0 right-0 ${O.label} ${j?`text-red-600 dark:text-red-400`:``}`,children:H?(0,$.jsxs)(`span`,{className:`relative`,children:[(0,$.jsx)(`span`,{className:`motion-safe:text-neutral-400 dark:motion-safe:text-neutral-500`,children:V}),(0,$.jsx)(`span`,{"data-glass-slide":`band`,className:`absolute inset-0 [transform:translateX(-75%)] text-black motion-reduce:hidden dark:text-white`,style:kr(V.length),children:(0,$.jsx)(`span`,{className:`absolute inset-0 [transform:translateX(75%)]`,children:V})})]}):V}),(0,$.jsx)(`span`,{"aria-hidden":!0,"data-glass-slide":`fill`,className:`absolute -top-1 left-1 overflow-hidden rounded-full ${O.fill} ${C}`,style:{clipPath:Tr},children:(0,$.jsx)(`span`,{"data-glass-slide":`copy`,className:`${G} top-1 ${O.copy}`,children:V})}),(0,$.jsxs)(`span`,{"aria-hidden":!0,"data-glass-slide":`thumb`,className:`absolute top-1 left-1 z-40 flex items-center justify-center text-neutral-900 transition-colors duration-150 ${w?`[[data-glass-traveling]_&]:text-[color:var(--glass-slide-ink)]`:`dark:[[data-glass-traveling]_&]:text-white`} [&_svg]:shrink-0 ${O.thumb}`,children:[(0,$.jsx)(`span`,{"data-glass-slide":`disc`,className:`absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.14),0_3px_8px_rgb(0_0_0/0.12)] [[data-glass-moving]_&]:opacity-0`}),(0,$.jsx)(`span`,{"data-glass-slide":`mark`,className:`relative flex ${T?Sr:``}`,children:(0,$.jsx)(`span`,{"data-glass-slide":`glyph`,className:`flex`,children:x??(0,$.jsx)(`svg`,{...Kr,strokeWidth:`2.25`,children:(0,$.jsx)(`path`,{"data-glass-slide":`ink`,d:Yr(0)})})})}),(0,$.jsx)(`span`,{"data-glass-slide":`spinner`,className:K,children:(0,$.jsx)(Xr,{})}),(0,$.jsx)(`span`,{"data-glass-slide":`check`,className:`${K} text-[color:var(--glass-slide-ink)]`,children:(0,$.jsx)(`svg`,{...Kr,strokeWidth:x?2.5:2.25,children:(0,$.jsx)(`path`,{d:Yr(1)})})})]}),(0,$.jsx)(`span`,{role:`status`,className:`sr-only`,children:W||(j?s??``:``)})]})}var Qr=e=>!!e.props.disabled?.(),$r=e=>e.props.focusable?.()??!0;function ei(e){let t=!1;return()=>{t||(t=!0,queueMicrotask(()=>{t=!1,e()}))}}var ti={stop:!0};function ni(e,t,n){let r=[V(e,ti,n),q(e,`stop`,t,n),q(e,`stop`,null,n)];return()=>r.forEach(e=>e())}function ri(e,t){if(!(e instanceof HTMLInputElement||e instanceof HTMLTextAreaElement)||e.selectionStart===null)return;let n=t?e.value.length:0;e.setSelectionRange(n,n)}function ii(e,t){return t instanceof HTMLInputElement||t instanceof HTMLTextAreaElement?T(e.key,{start:t.selectionStart,end:t.selectionEnd,length:t.value.length,rtl:le(t),usesUpDown:t instanceof HTMLTextAreaElement||t.type===`number`}):!1}var ai=(e,t)=>e.elements[t]??(e.bound?`button`:`unknown`),oi=e=>e===`horizontal`?`vertical`:`horizontal`,si=e=>e.disabled||e.formDisabled,ci=(e,t)=>!!(t.disabled||t.groupDisabled||si(e)),li=(e,t)=>!ci(e,t)||(t.focusableWhenDisabled??!0),ui=new Set([`Enter`,` `,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`]);function di(e){let{store:t,options:n,props:r}=e,i=()=>t.get().orientation,a=W(e,{slot:`button`,key:`stop`,orientation:i,loop:()=>n().loop??!0,disabled:Qr,focusable:$r}),o=new Map;function s(e,t){if(e.shiftKey||o.get(t)?.(e))return;let n=a.keydown(e,t),r=n&&n.key!==n.from&&a.items().find(e=>e.key===n.key);if(!r)return;let s=w(e.key,i(),le(t));ri(r.el,s===`last`||typeof s==`number`&&s>0)}let c={bind:a.bind,claim:e=>a.tabIndex(t.get(),e)===`0`,queueCheck:ei(a.check),keydown:s,stop:()=>t.get().stop,follow:(e,n)=>ni(t,e,n),orientation:i,disabled:()=>si(t.get())},l={...c,disabled:()=>!0},u=(e,t)=>r(e,t)??{};function d(e,n,r){let{slot:i,key:l}=e,d=()=>ci(t.get(),u(i,l)),f=()=>li(t.get(),u(i,l)),p=a.bind(n,{key:l,props:{disabled:d,focusable:f}}),m=[d(),f()],h=R(e,()=>{(m[0]!==d()||m[1]!==f())&&(m=[d(),f()],c.queueCheck())});r&&o.set(n,r);let g=e=>{if(d()){if(e instanceof KeyboardEvent){if(!ui.has(e.key))return;s(e,n),r?.(e)||e.preventDefault(),e.stopImmediatePropagation()}else e.type!==`pointerdown`&&e.preventDefault(),e.stopImmediatePropagation()}},_=[`click`,`pointerdown`,`keydown`];for(let e of _)n.addEventListener(e,g,!0);return()=>{h(),p(),o.get(n)===r&&o.delete(n);for(let e of _)n.removeEventListener(e,g,!0)}}return{focus:()=>a.focus(),internal:{orientation:i,scope:c,scopeIn:e=>e?l:c,join:d,isStop:(e,n)=>a.tabIndex(t.get(),{key:e,props:{disabled:()=>!n}})===`0`,keydown:e=>s(e,e.target),setElement(e,n){let r=ce(n),{elements:i}=t.get();(i[e]??`button`)!==r&&t.set({elements:{...i,[e]:r}})}}}}var fi=di;function pi(e,t,n,r){let i=ci(e,n),a=li(e,n);return{disabled:i,focusable:a,tabindex:a?r.internal.isStop(t,!i)?`0`:`-1`:void 0,data:{"data-disabled":i?``:void 0,"data-orientation":e.orientation}}}var mi=e=>({orientation:e.orientation===`vertical`?`vertical`:`horizontal`,disabled:!!e.disabled}),hi=L({name:`toolbar`,options:{orientation:`string`,loop:`boolean`,disabled:`boolean`,controller:`value`},state:e=>({...mi(e),formDisabled:!1,stop:null,elements:{},bound:!1}),sync:mi,api:fi,slots:e=>({root:e({role:`toolbar`,keys:e=>[...e.orientation===`vertical`?[`ArrowUp`,`ArrowDown`]:[`ArrowLeft`,`ArrowRight`],`Home`,`End`],state:e=>({orientation:e.orientation,disabled:si(e)}),attrs:e=>({"aria-orientation":e.orientation,"data-orientation":e.orientation,"data-disabled":si(e)?``:void 0}),on:{keydown:(e,{api:t})=>t.internal.keydown(e)},bind:(e,{store:t})=>{let n=[ie(t,`bound`,{now:!0}),E(e,t)];return()=>n.forEach(e=>e())}}),button:e({...Y((e,{key:t})=>ai(e,t)),focus:`roving`,press:{none:`The author's click does the work, and Enter and Space on other elements send one.`},props:{id:`id`,disabled:`boolean`,focusableWhenDisabled:`boolean`,groupDisabled:{kind:`boolean`,from:`group.disabled`}},selects:K({stop:({key:e})=>[e,null],elements:({key:e})=>[e]}),state:(e,{props:t})=>({disabled:ci(e,t),orientation:e.orientation}),attrs:(e,{key:t,props:n,api:r})=>{let i=pi(e,t,n,r);return{...oe(ai(e,t),{type:`button`,disabled:i.disabled,focusable:i.focusable,tabindex:i.tabindex}),...i.data}},on:{keydown:(e,{el:t})=>se(e,t),keyup:(e,{el:t})=>ae(e,t)},bind(e,t){return t.api.internal.setElement(t.key,e),t.api.internal.join(t,e)}}),link:e({props:{id:`id`,groupDisabled:{kind:`boolean`,from:`group.disabled`}},selects:K({stop:({key:e})=>[e,null],elements:[],bound:[]}),state:(e,{props:t})=>({disabled:ci(e,t),orientation:e.orientation}),attrs:(e,{key:t,props:n,api:r})=>{let i=pi(e,t,n,r);return{tabindex:i.tabindex,"aria-disabled":i.disabled?`true`:void 0,...i.data}},bind:(e,t)=>t.api.internal.join(t,e)}),input:e({props:{id:`id`,disabled:`boolean`,focusableWhenDisabled:`boolean`,groupDisabled:{kind:`boolean`,from:`group.disabled`}},selects:K({stop:({key:e})=>[e,null],elements:[],bound:[]}),state:(e,{props:t})=>({disabled:ci(e,t),orientation:e.orientation}),attrs:(e,{key:t,props:n,api:r})=>{let i=pi(e,t,n,r),a=i.disabled&&!i.focusable;return{tabindex:i.tabindex,disabled:a?``:void 0,readonly:i.disabled&&!a?``:void 0,"aria-disabled":i.disabled&&!a?`true`:void 0,...i.data}},bind:(e,t)=>t.api.internal.join(t,e,t=>ii(t,e))}),group:e({role:`group`,props:{id:`id`,disabled:`boolean`},state:(e,{props:t})=>({disabled:!!t.disabled||si(e),orientation:e.orientation}),attrs:(e,{props:t})=>({"data-disabled":t.disabled||si(e)?``:void 0,"data-orientation":e.orientation})}),separator:e({role:`separator`,state:e=>({orientation:oi(e.orientation)}),attrs:e=>({"aria-orientation":oi(e.orientation),"data-orientation":oi(e.orientation)})})})}),gi=X.createContext(null),_i=X.createContext(!1),vi=B(hi,{button:`button`,link:`a`,input:`input`,separator:`div`});function yi({orientation:e,loop:t,disabled:n,controller:r,debug:i,...a}){let o=H(hi,{orientation:e,loop:t,disabled:n,controller:r,debug:i});return(0,$.jsx)(gi.Provider,{value:o,children:z(o,`root`,{},a)})}var bi=vi.Button;vi.Link,vi.Input;function xi({disabled:e,children:t,...n}){let r=e=>(0,$.jsx)(_i.Provider,{value:e.disabled,children:typeof t==`function`?t(e):t});return z(hi,`group`,{id:X.useId(),disabled:e},{...n,children:r})}vi.Separator;var Si=(0,X.createContext)({size:`md`,vertical:!1}),Ci=(0,X.createContext)(!1);function wi({children:e,orientation:t,disabled:n,loop:r,...i}){return(0,X.useContext)(Ci)?(0,$.jsx)(xi,{disabled:n,...i,children:e}):(0,$.jsx)(yi,{orientation:t,disabled:n,loop:r,...i,children:(0,$.jsx)(Ci.Provider,{value:!0,children:e})})}var Ti={sm:{pad:`p-0.5`,stacked:`rounded-[16px]`},md:{pad:`p-1`,stacked:`rounded-[20px]`},lg:{pad:`p-1`,stacked:`rounded-[24px]`}},Ei={sm:`h-7 min-w-7 gap-1.5 px-3 text-[13px] [&_svg]:size-3.5`,md:`h-8 min-w-8 gap-2 px-3.5 text-sm [&_svg]:size-4`,lg:`h-10 min-w-10 gap-2 px-4.5 text-[15px] [&_svg]:size-[18px]`},Di={sm:12,md:14,lg:18},Oi={sm:6,md:8,lg:8},ki=1200,Ai={shadowOffset:.35,shadowSoftness:.35},ji=`bg-white text-neutral-900`,Mi={clear:`border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900`,tinted:``};function Ni({children:e,orientation:t=`horizontal`,size:n=`md`,material:r=`tinted`,tint:i,disabled:a,loop:o,tempo:c,className:l=``,...u}){let d=t===`vertical`,f=(0,X.useContext)(ue);if(X.Children.toArray(e).some(e=>(0,X.isValidElement)(e)&&e.type===Ni))return(0,$.jsx)(wi,{orientation:t,disabled:a,loop:o,"data-glass-tempo":c,className:`inline-flex shrink-0 gap-2 ${d?`flex-col items-stretch`:`items-center`} ${l}`,...u,children:e});let p=r===`tinted`&&!/(^|\s)!?bg-/.test(l)?ji:``,m=/(^|\s)!?rounded-/.test(l)?``:d?Ti[n].stacked:`rounded-full`;return(0,$.jsxs)(wi,{orientation:t,disabled:a,loop:o,"data-glass-host":``,"data-glass-tempo":c,"data-glass-fill":f&&r===`tinted`?``:void 0,className:`inline-flex shrink-0 ${d?`flex-col items-stretch`:`items-center`} ${m} ${Ti[n].pad} font-semibold whitespace-nowrap select-none ${Mi[r]} ${p} ${l}`,...u,children:[f?(0,$.jsx)(de,{popup:f}):(0,$.jsx)(s,{material:r,tint:i,optics:d?Ai:void 0}),(0,$.jsx)(Si.Provider,{value:{size:n,vertical:d},children:e})]})}function Pi({children:e,asChild:t=!1,reveal:n,className:r=``,type:a=`button`,...o}){let{size:s}=(0,X.useContext)(Si),d=(0,X.useContext)(Ci),f=`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full ${Ei[s]} outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40 [&_svg]:shrink-0`,[p,m]=(0,X.useState)(!1),h=(0,X.useRef)(0);(0,X.useEffect)(()=>()=>clearTimeout(h.current),[]);let g=n!==void 0&&!t,_=(e,t,n=0)=>{clearTimeout(h.current);let r=()=>{m(t),c(e.closest(`[role="toolbar"]`)??e.closest(`[data-glass-host]`)??e)};n?h.current=window.setTimeout(r,n):r()},{onPointerEnter:v,onPointerLeave:y,onFocus:b,onBlur:x,style:S,...C}=o,w=g?{"aria-label":n,...C,style:{"--glass-gap":`${Oi[s]}px`,...S,paddingInline:`calc(${Di[s]}px * max(var(--glass-open, 0), ${+!!p}))`},onPointerEnter:e=>(v?.(e),_(e.currentTarget,!0)),onPointerLeave:e=>(y?.(e),_(e.currentTarget,!1,e.pointerType===`touch`?ki:0)),onFocus:e=>(b?.(e),e.currentTarget.matches(`:focus-visible`)&&_(e.currentTarget,!0)),onBlur:e=>(x?.(e),_(e.currentTarget,!1))}:o,T=g?`transition-[padding] ${u}`:``,E=g?(0,$.jsx)(l,{word:n,shown:p,keep:!0,children:e}):(0,$.jsx)(i,{children:e});if(d)return(0,$.jsx)(bi,{render:t?X.Children.only(e):void 0,type:a,className:`${f} ${T} ${r}`,...w,children:t?void 0:E});if(t){let t=X.Children.only(e);return(0,X.cloneElement)(t,{...o,className:`${f} ${t.props.className??``} ${r}`})}return(0,$.jsx)(`button`,{type:a,className:`${f} ${T} ${r}`,...w,children:E})}export{Zn as a,Se as c,nr as i,Ce as l,Pi as n,gn as o,Zr as r,Z as s,Ni as t};