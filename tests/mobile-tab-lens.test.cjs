const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('a single animated lens tracks the existing mobile tabs and respects reduced motion',()=>{
 const css=read('finzoni-app.css').split('/* Uma lente móvel,')[1];
 assert.ok(css);
 assert.match(css,/@property --fz-lens-slot/);
 assert.match(css,/transition:\s*--fz-lens-slot/);
 assert.match(css,/transform:\s*scale\(var\(--fz-lens-zoom/);
 assert.match(css,/prefers-reduced-motion:\s*reduce/);
 assert.match(css,/pointer-events:\s*none/);
 const tabs=[...read('index.html').matchAll(/data-fz-tab="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(tabs.length,6);
 for(const [i,tab] of tabs.entries()){
   assert.ok(css.includes('body[data-active-tab="'+tab+'"] .fz-bottom-nav { --fz-lens-slot: '+i+';'));
   assert.ok(css.includes('.fz-bottom-item[data-fz-tab="'+tab+'"] { --fz-tab-slot: '+i+';'));
 }
});
