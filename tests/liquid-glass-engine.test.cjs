const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('official self-hosted glass engine and adapter are available offline',()=>{
 const html=read('index.html'), sw=read('sw.js'), js=read('finzoni-liquid-glass.mjs');
 for(const name of ['finzoni-liquid-glass.css?v=1','finzoni-liquid-glass.mjs?v=1']) { assert.ok(html.includes(name));assert.ok(sw.includes(name)); }
 const engine='assets/vendor/liquid-glass/engine.mjs?v=eb79ea7';assert.ok(js.includes(engine));assert.ok(sw.includes(engine));
 assert.match(read(engine.split('?')[0]),/getGlassEngine/);assert.match(read('assets/vendor/liquid-glass/LICENSE'),/MIT/);
 assert.doesNotMatch(js,/innerText|textContent|localStorage|sessionStorage|fetch\(|toDataURL|html2canvas/);
});
