const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file));

test('app icons match declared sizes and are available offline', () => {
  const html = read('index.html').toString();
  const sw = read('sw.js').toString();
  const manifest = JSON.parse(read('manifest.json'));
  for (const icon of [...manifest.icons, { src: 'assets/finzoni-180.png', sizes: '180x180' }]) {
    const png = read(icon.src);
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), icon.sizes);
    assert.ok(sw.includes('./' + icon.src));
  }
  assert.ok(html.includes('rel="apple-touch-icon" href="assets/finzoni-180.png"'));
  assert.ok(html.includes('rel="icon" href="assets/finzoni.svg"'));
  assert.ok(sw.includes('./assets/finzoni.svg'));
});

test('favicon and inline mark share the same vector paths', () => {
  const paths = svg => svg.match(/<path [^>]+>/g);
  const mark = read('index.html').toString().match(/<symbol id="fz-brand-glyph".*?<\/symbol>/s)[0];
  assert.deepEqual(paths(mark), paths(read('assets/finzoni.svg').toString()));
});
