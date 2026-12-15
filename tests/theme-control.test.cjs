const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('header has a visible mobile theme label and reuses the accessible native selector', () => {
  const html = read('index.html');
  const css = read('finzoni-app.css');
  const m = html.match(/<div class="fz-theme-control">([\s\S]*?)<\/div>/);
  assert.ok(m, 'Theme control is missing from the header');
  assert.match(m[1], /class="fz-theme-mobile-label"[^>]*>[\s\S]*Tema/);
  assert.match(m[1], /<select id="mainThemeSelector"[^>]+aria-label="Tema da interface"[^>]+app.changeTheme\(this.value\)/);
  for(const theme of ['light','dark','amoled']) assert.match(m[1],new RegExp('option value="'+theme+'"'));
  assert.doesNotMatch(css, /#mainThemeSelector\s*\{\s*display:\s*none/);
  const stylesheet = html.match(/finzoni-app\.css\?v=\d+/)[0];
  assert.ok(read('sw.js').includes(stylesheet));
});
