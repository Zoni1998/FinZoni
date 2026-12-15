const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('FinZoni and Zoni use distinct inline symbols and the assistant icon is reused',()=>{
 const html=read('index.html');
 assert.match(html,/<symbol id="fz-brand-glyph"[^>]*>/);
 assert.match(html,/<symbol id="fz-zoni-glyph"[^>]*>/);
 assert.equal((html.match(/href="#fz-zoni-glyph"/g)||[]).length,2);
 assert.match(html,/class="sidebar-logo sidebar-brand-modern"[\s\S]*?href="#fz-brand-glyph"/);
 assert.match(html,/class="zoni-mark"[^>]*>\s*<use href="#fz-zoni-glyph"/);
 assert.match(html,/class="fab-ia"[^>]*aria-label="Abrir assistente financeiro"[^>]*>\s*<svg[^>]*>\s*<use href="#fz-zoni-glyph"/);
 assert.ok(read('sw.js').includes(html.match(/finzoni-app\.css\?v=\d+/)[0]));
});
