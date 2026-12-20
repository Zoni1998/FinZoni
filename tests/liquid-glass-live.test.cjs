const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('live Liquid Glass uses self-hosted official components and leaves original actions in place',()=>{
 const html=read('index.html'), sw=read('sw.js'), adapter=read('finzoni-liquid-glass.mjs'), island=read('glass-gallery/src/live.tsx');
 for(const name of ['GlassButton','GlassBadge','GlassTabs','Switch']) assert.match(island, new RegExp('<'+name+'\\b'));
 assert.match(island,/<GlassButton type="submit"/);
 assert.match(island,/className="fab-ia fz-live-zoni/);
 assert.doesNotMatch(island,/sidebarTabList|createPortal/);
 assert.match(html,/<main class="main-content" data-glass-skip>/);
 assert.match(adapter,/const materials = '\.fz-engine-tab'/);
 assert.doesNotMatch(island,/localStorage|sessionStorage|fetch\(|innerHTML|window\.app/);
 for(const p of ['controls.css','controls.js']){
  assert.ok(sw.includes('finzoni-glass-live/'+p+'?v=3'));
  assert.ok(fs.statSync('finzoni-glass-live/'+p).size>200);
 }
 assert.match(adapter,/import\("\.\/finzoni-glass-live\/controls\.js\?v=3"\)/);
 assert.doesNotMatch(read('glass-gallery/src/live.css'),/preflight\.css/);
});
test('official bottom tabs replace the legacy gesture only while the island is mounted',()=>{
 const js=read('glass-gallery/src/live.tsx'), css=read('glass-gallery/src/live.css');
 assert.match(js,/<GlassTabs options=/);
 assert.match(js,/dataset\.fzLiveTabs=''/);
 assert.match(js,/delete nav\.dataset\.fzLiveTabs/);
 assert.match(read('finzoni-nav-gesture.js'),/hasAttribute\?\.\('data-fz-live-tabs'\)/);
 assert.match(css,/\[data-fz-live-tabs\].*\.fz-engine-tab/);
 assert.match(css,/#fzLiveZoni\[data-glass-host\]\[data-glass-ready\]/);
 assert.match(read('index.html'),/id="appContainer"[^>]*data-glass-skip/);
});

test('only the native sidebar accent draws while its controls stay accessible',()=>{
 const html=read('index.html'),css=read('glass-gallery/src/live.css');
 assert.match(html,/class="fz-side-lens" aria-hidden="true"/);
 assert.match(css,/#sidebarTabList\[data-lens-ready\].*--fz-side-cy 100ms/);
 assert.doesNotMatch(css,/#sidebarTabList[^\n]*overflow/);
});
