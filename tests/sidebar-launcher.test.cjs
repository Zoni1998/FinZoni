const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
test('mobile sidebar launcher stays fixed above the header and below the drawer overlay',()=>{
  const css=read('finzoni-app.css');
  const rule=css.match(/\.mobile-menu-btn\s*\{([^}]+)\}/)[1];
  assert.match(rule,/position:\s*fixed/);
  const z=Number(rule.match(/z-index:\s*(\d+)/)[1]);
  assert.ok(z>280 && z<1900);
  assert.match(rule,/width:\s*44px/);
  assert.match(rule,/height:\s*44px/);
  assert.match(read('index.html'),/id="mobileMenuBtn"[^>]+aria-controls="sidebar"/);
  const version=read('index.html').match(/finzoni-app\.css\?v=\d+/)[0];
  assert.ok(read('sw.js').includes(version));
});
