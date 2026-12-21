const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('live Liquid Glass uses self-hosted official components and leaves original actions in place',()=>{
 const html=read('index.html'), sw=read('sw.js'), adapter=read('finzoni-liquid-glass.mjs'), island=read('glass-gallery/src/live.tsx');
 for(const name of ['GlassButton','GlassBadge','GlassTabs','Switch']) assert.match(island, new RegExp('<'+name+'\\b'));
 assert.match(island,/className="fab-ia fz-live-zoni/);
 assert.doesNotMatch(island,/sidebarTabList/);
 assert.match(html,/<main class="main-content" data-glass-skip>/);
 assert.match(adapter,/const materials = '\.fz-engine-tab'/);
 assert.doesNotMatch(island,/localStorage|sessionStorage|fetch\(|innerHTML|window\.app/);
 for(const p of ['controls.css','controls.js']){
  assert.ok(sw.includes('finzoni-glass-live/'+p+'?v=10'));
  assert.ok(fs.statSync('finzoni-glass-live/'+p).size>200);
 }
 assert.match(adapter,/import\("\.\/finzoni-glass-live\/controls\.js\?v=10"\)/);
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

test('planning GlassTabs use native pressed state and leave the workspace fallback intact',()=>{
 const island=read('glass-gallery/src/live.tsx'),css=read('glass-gallery/src/live.css'),workspace=read('finzoni-workspace.js');
 assert.match(island,/#tab-planejar > \.fz-lenses/);
 assert.match(island,/dataset\.fzLivePlanning/);
 assert.match(island,/attributeFilter:\['aria-pressed'\]/);
 assert.match(island,/buttons\.find\(b=>b\.dataset\.view===next\)\?\.click\(\)/);
 assert.match(css,/#tab-planejar > \.fz-lenses\[data-fz-live-planning\] > button\[data-view\]/);
 assert.match(workspace,/btn\.setAttribute\('aria-pressed', btn\.dataset\.view === view\)/);
});

test('notification optics preserve the native panel, alert data boundary and eye glyph',()=>{
 const island=read('glass-gallery/src/live.tsx'),css=read('glass-gallery/src/live.css'),html=read('index.html'),app=read('app.js');
 assert.match(island,/createPortal\(<GlassLayer material="tinted"/);
 assert.match(island,/#btnPrivacy,#btnExport,#btnImport/);
 assert.match(html,/id="notificationsPanel" data-glass-skip inert/);
 assert.match(html,/id="fzPrivacyGlyph"/);
 assert.match(app,/getElementById\('fzPrivacyGlyph'\) \|\| btn/);
 assert.match(app,/panel\.inert = true/);
 assert.match(css,/transition:display 180ms allow-discrete/);
});

test('floating Zoni is one clear glass control, without a second decorative plate',()=>{
 const source=read('glass-gallery/src/live.tsx');
 const a=source.slice(source.indexOf("function ZoniControl("),source.indexOf('function LiveControl('));
 assert.match(a,/GlassButton id="fzLiveZoni" material="clear"/);
 assert.doesNotMatch(a,/SafeOptics|pull=\{false\}/);
});

test('official notification morph uses the existing trigger and protected panel and leaves native fallbacks',()=>{
 const island=read('glass-gallery/src/live.tsx'),css=read('glass-gallery/src/live.css'),html=read('index.html');
 assert.match(island,/useGlassPopup\(\{opening:'morph',from:'bottom'/);
 assert.match(island,/createPortal\(<GlassPopupAnchor popup=\{popup\}\/>\s*,\s*bell\)/u);
 assert.match(island,/createPortal\(<GlassPopupSurface popup=\{popup\}\/>\s*,\s*panel\)/u);
 assert.match(island,/toggleAttribute\('data-ending-style',!open\)/);
 assert.match(island,/transition-behavior: allow-discrete/);
 assert.match(css,/#notificationsPanel\[data-fz-notice-morph\]:not\(\[data-glass-off\]\)/);
 assert.match(html,/id="notificationsPanel" data-glass-skip inert/);
 assert.match(island,/#tab-dashboard \.fz-home-actions > button/);
});

test('night glass brightens ready toolbar optics without recoloring the light theme or popup motion', () => {
 const sheet = require('node:fs').readFileSync('glass-gallery/src/live.css','utf8').split('/* Dark glass gets')[1];
 require('node:assert/strict').match(sheet, /:root:not\(\.theme-light\).*#btnExport.*\[data-fz-notice-glass\]\[data-glass-ready\] > canvas/);
 require('node:assert/strict').match(sheet, /#btnNotifications\[data-fz-notice-morph-anchor\]:not\(\[data-glass-morphing\]\) > canvas/);
 require('node:assert/strict').match(sheet, /background:var\(--fz-night-glass-face\)!important/);
 require('node:assert/strict').match(sheet, /:root\.theme-amoled\s*\{\s*--fz-night-glass-face:/);
});

test('auth keeps one native submit per form, with a bounded glass edge rather than WebGL',()=>{
 const html=read('index.html'), css=read('finzoni-app.css'), source=read('glass-gallery/src/live.tsx');
 const buttons=html.match(/<button type="submit"[^>]*auth-primary-button[^>]*>/g);
 assert.equal(buttons.length,4);
 assert.ok(buttons.every(button=>!button.includes('btn-premium-glow')));
 assert.doesNotMatch(source,/SafeOptics|auth-primary-button/);
 const rule=css.match(/#authOverlay \.auth-primary-button \{([^}]+)\}/)[1];
 assert.match(rule,/border-radius: 999px/);
 assert.match(rule,/overflow: hidden/);
 assert.match(rule,/border: 1px solid var\(--fz-auth-cta-edge\)/);
});
