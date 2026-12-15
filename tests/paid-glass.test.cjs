const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
test('only paid fixed expenses receive the legible glass badge',()=>{
 const src=read('app.js').split('  renderDespesas() {')[1].split('  ensureFixedExpenses() {')[0];
 assert.match(src,/if \(g\.pago\) \{\s+badge = `<span class="fz-paid-tag">/);
 assert.equal((src.match(/class="fz-paid-tag"/g)||[]).length,1);
 assert.doesNotMatch(src,/style="opacity:.*g\.pago/);
 assert.match(src,/aria-label="Pago:/);
 const css=read('finzoni-app.css').split('/* Vidro nas tags de pago')[1];
 assert.match(css,/#tab-despesas \.fz-paid-tag/);
 assert.match(css,/backdrop-filter:\s*blur/);
 assert.match(css,/prefers-reduced-transparency:\s*reduce/);
 assert.match(css,/backdrop-filter:\s*none/);
 const index=read('index.html'),sw=read('sw.js');
 for(const asset of ['app.js','finzoni-app.css']){
  const version=index.match(new RegExp(asset.replace('.','\\.')+'\\?v=\\d+'))[0];
  assert.ok(sw.includes(version));
 }
});
