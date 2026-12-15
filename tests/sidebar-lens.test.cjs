const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');

test('the scrollable sidebar has one decorative lens and independently zooms its labels',()=>{
 const html=read('index.html'), nav=html.split('id="sidebarTabList"')[1]?.split('</nav>')[0];
 assert.ok(nav);
 assert.equal((nav.match(/class="fz-side-lens"/g)||[]).length,1);
 assert.match(nav,/class="fz-side-lens" aria-hidden="true"/);
 assert.equal((nav.match(/class="fz-side-label"/g)||[]).length,9);
 const css=read('finzoni-app.css').split('/* Lente vertical do menu lateral')[1];
 assert.ok(css);
 assert.match(css,/@property --fz-side-cy/);
 assert.match(css,/transition:\s*--fz-side-cy/);
 assert.match(css,/--fz-side-distance/);
 assert.match(css,/transform:\s*scale\(var\(--fz-side-zoom\)/);
 assert.match(css,/prefers-reduced-motion:\s*reduce/);
 assert.match(css,/prefers-reduced-transparency:\s*reduce/);
 const js=read('app.js');
 assert.match(js,/this\.syncSidebarLens\?\.\(btn\);[\s\S]*?this\.closeMobileMenu\(\);/);
 assert.match(js,/row\.offsetTop \+ row\.offsetHeight \/ 2/);
 for(const asset of ['app.js','finzoni-app.css']){
  const version=html.match(new RegExp(asset.replace('.','\\.')+'\\?v=\\d+'))[0];
  assert.ok(read('sw.js').includes(version));
 }
});
