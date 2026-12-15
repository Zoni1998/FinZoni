const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
test('the real sidebar gets translucent, theme-aware glass and an opaque accessibility fallback',()=>{
 const css=read('finzoni-app.css').split('/* Vidro só no painel lateral')[1]?.split('/* Lente vertical do menu lateral')[0];
 assert.ok(css);
 assert.match(css,/@supports[^\n]+backdrop-filter/);
 for(const theme of ['light','amoled'])assert.match(css,new RegExp(':root\\.theme-'+theme+'\\s*\\{[^}]+--fz-sidebar-glass:'));
 assert.match(css,/#sidebar\s*\{[^}]+background:[^}]+var\(--fz-sidebar-glass\)/);
 assert.match(css,/#sidebar\s*\{[^}]+backdrop-filter:\s*blur\(16px\)/);
 assert.match(css,/prefers-reduced-transparency:\s*reduce[^\n]+forced-colors:\s*active/);
 assert.match(css,/#sidebar\s*\{[^}]+background:\s*var\(--fz-sidebar\)[^}]+backdrop-filter:\s*none/);
 assert.doesNotMatch(css,/(pointer-events|opacity|z-index|position)\s*:/);
 const cacheAsset=read('index.html').match(/finzoni-app\.css\?v=\d+/)[0];
 assert.ok(read('sw.js').includes(cacheAsset));
});
