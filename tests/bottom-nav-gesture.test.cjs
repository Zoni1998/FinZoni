const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const gesturePath=path.resolve(__dirname,'../finzoni-nav-gesture.js');
const load=()=>{assert.ok(fs.existsSync(gesturePath),'Missing bottom navigation gesture');return require(gesturePath);};

test('the bottom lens follows a fractional position, stretching in both directions and staying in bounds',()=>{
 const {lensGeometry}=load();
 const navWidth=374, step=60, count=6;
 const right=lensGeometry(1,30,step,count,navWidth,1);
 const left=lensGeometry(2,-30,step,count,navWidth,-1);
 assert.equal(right.slot,1.5);
 assert.equal(left.slot,1.5);
 assert.ok(right.left>right.right && right.left>10);
 assert.ok(left.right>left.left && left.right>10);
 assert.equal(lensGeometry(1,60,step,count,navWidth,1).pull,0);
 assert.deepEqual(lensGeometry(0,-120,step,count,navWidth,-1),{slot:0,left:0,right:0,pull:0});
 assert.equal(lensGeometry(4,800,step,count,navWidth,1).slot,5);
});

function mock(){
 const {bind}=load();
 const handlers={}, props=new Map(), names=new Set(), clicks=[];
 const keys=['home','bills','income','goals','cards','statement'];
 let active='bills';
 const buttons=keys.map((key,index)=>({
  dataset:{fzTab:key}, getBoundingClientRect:()=>({left:index*60+7,width:60}),
  click:()=>{active=key;clicks.push(key);}
 }));
 const mobile={matches:true,addEventListener(){}}, quiet={matches:false};
 const nav={
  querySelectorAll:()=>buttons, getBoundingClientRect:()=>({width:374}),
  style:{setProperty:(key,value)=>props.set(key,value),removeProperty:key=>props.delete(key)},
  classList:{add:key=>names.add(key),remove:key=>names.delete(key)},
  addEventListener:(event,callback)=>{handlers[event]=callback;},
  setPointerCapture(){},
 };
 bind(nav,()=>active,{matchMedia:query=>query.includes('max-width')?mobile:quiet,getComputedStyle:()=>({getPropertyValue:()=>''})});
 const fire=(type,x=100,y=600,ext={})=>{
  const event={pointerId:1,pointerType:'touch',isPrimary:true,button:0,clientX:x,clientY:y,
   cancelable:true,detail:1,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...ext};
  handlers[type](event);
  return event;
 };
 return {fire,props,names,clicks,quiet,mobile};
}
test('a horizontal drag previews continuously, selects on release, and suppresses its duplicate click only',()=>{
 const {fire,props,names,clicks}=mock();
 fire('pointerdown');
 assert.equal(fire('pointermove',124).prevented,true);
 assert.equal(Number(props.get('--fz-lens-slot')),1.4);
 assert.ok(parseFloat(props.get('--fz-lens-tail'))>0);
 assert.equal(clicks.length,0);
 // Touch starts with implicit capture on the button before the rail takes over.
 fire('lostpointercapture',124,600,{target:{tagName:'BUTTON'}});
 fire('pointerup',153);
 assert.deepEqual(clicks,['income']);
 assert.equal(names.size,0);
 assert.equal(props.size,0);
 assert.equal(fire('click').stopped,true);
 fire('pointerdown');
 fire('pointerup');
 assert.equal(fire('click').prevented,undefined);
});
test('vertical scrolling, canceled gestures and reduced motion keep normal navigation intact',()=>{
 const {fire,props,clicks,quiet}=mock();
 fire('pointerdown');
 assert.equal(fire('pointermove',105,628).prevented,undefined);
 fire('pointerup',105,628);
 assert.equal(clicks.length,0);
 fire('pointerdown');
 fire('pointermove',141);
 fire('pointercancel',141);
 assert.equal(clicks.length,0);
 assert.equal(props.size,0);
 quiet.matches=true;
 fire('pointerdown');
 fire('pointermove',145);
 assert.equal(props.get('--fz-lens-tail'),'0px');
 fire('pointerup',155);
 assert.deepEqual(clicks,['income']);
});
