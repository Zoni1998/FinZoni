const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('live Liquid Glass uses self-hosted official components and leaves original actions in place',()=>{
 const html=read('index.html'), sw=read('sw.js'), adapter=read('finzoni-liquid-glass.mjs'), island=read('glass-gallery/src/live.tsx');
 for(const name of ['GlassButton','GlassBadge','GlassLens','Switch']) assert.match(island, new RegExp('<'+name+'\\b'));
 assert.match(island,/<GlassButton type="submit"/);
 assert.match(island,/className="fab-ia fz-live-zoni/);
 assert.match(island,/createPortal\(<GlassLens/);
 assert.match(html,/<main class="main-content" data-glass-skip>/);
 assert.match(adapter,/const materials = '\.fz-engine-tab'/);
 assert.doesNotMatch(island,/localStorage|sessionStorage|fetch\(|innerHTML|window\.app/);
 for(const p of ['controls.css','controls.js']){
  assert.ok(sw.includes('finzoni-glass-live/'+p+'?v=1'));
  assert.ok(fs.statSync('finzoni-glass-live/'+p).size>200);
 }
 assert.match(adapter,/import\("\.\/finzoni-glass-live\/controls\.js\?v=1"\)/);
 assert.doesNotMatch(read('glass-gallery/src/live.css'),/preflight\.css/);
});
