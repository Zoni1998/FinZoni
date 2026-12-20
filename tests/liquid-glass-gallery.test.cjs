const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('optional gallery ships the official kit separately from the FinZoni shell',()=>{
 const html=read('index.html'), gallery=read('laboratorio-vidro/index.html'), source=read('glass-gallery/src/main.tsx');
 assert.match(html,/href="\.\/laboratorio-vidro\/index.html"/);
 assert.doesNotMatch(html,/(?:<script[^>]+src|<link[^>]+href)="[^"]*laboratorio-vidro/);
 assert.ok(gallery.includes("connect-src 'none'; form-action 'none'"));
 assert.match(gallery,/name="robots" content="noindex"/);
 assert.equal(source.match(/^ '[^']+':\[/gm).length,22);
 assert.equal(fs.readdirSync('glass-gallery/src/demos').length,22);
 for(const m of gallery.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)) assert.ok(fs.statSync('laboratorio-vidro/'+m[1]).isFile());
 assert.match(read('laboratorio-vidro/LICENSE.txt'),/MIT/);
 assert.doesNotMatch(read('sw.js'),/laboratorio-vidro/);
});
