const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
test('glass only styles floating controls and keeps a readable no-transparency fallback',()=>{
  const styles=read('finzoni-app.css').split('/* Vidro nos controles flutuantes:')[1]?.split('/* Uma lente móvel,')[0];
  assert.ok(styles,'Missing the scoped glass treatment');
  const surface=':is(.fab-ia, #mobileMenuBtn, .fz-bottom-nav)';
  assert.ok(styles.includes(surface));
  assert.match(styles,/backdrop-filter:\s*blur\(var\(--fz-glass-blur, 16px\)\)/);
  assert.match(styles,/prefers-reduced-transparency:\s*reduce/);
  assert.match(styles,/backdrop-filter:\s*none\s*!important/);
  assert.doesNotMatch(styles,/\.fz-statement|\.card|#tab-dashboard|z-index\s*:|position\s*:/);
  for(const c of ['theme-amoled','theme-light','.fab-ia']){
    assert.ok(styles.includes(c));
  }
  const version=read('index.html').match(/finzoni-app\.css\?v=\d+/)[0];
  assert.ok(read('sw.js').includes(version));
});

test('extra translucency and softer blur are scoped to the Zoni launcher',()=>{
  const css=read('finzoni-app.css').split('/* Vidro nos controles flutuantes:')[1]?.split('/* Uma lente móvel,')[0];
  const fab=css.match(/\.fab-ia\s*\{([^}]+)\}/)[1];
  assert.match(fab,/--fz-glass-surface:\s*var\(--fz-glass-zoni\)/);
  assert.match(fab,/--fz-glass-blur:\s*13px/);
  assert.doesNotMatch(css.match(/\.fz-bottom-nav\s*\{([^}]+)\}/)[1],/--fz-glass-zoni/);
});

test('mobile Zoni sits above the bottom navigation while desktop keeps its top anchor',()=>{
  const css=read('finzoni-app.css');
  const placement=css.slice(css.indexOf('/* Reserva espaço para a Zoni'),css.indexOf('#tab-dashboard .fz-home-actions .fz-home-secondary',css.indexOf('/* Reserva espaço para a Zoni')));
  assert.match(placement,/\.fab-ia\s*\{\s*top: 26px !important;\s*bottom: auto/);
  assert.match(placement,/@media \(max-width: 768px\)[\s\S]*?\.fab-ia\s*\{\s*top: auto !important;\s*bottom: calc\(87px \+ env\(safe-area-inset-bottom, 0px\)\)/);
});
