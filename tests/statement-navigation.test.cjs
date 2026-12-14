const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
test('Extrato has a direct mobile button and its own tab apart from the annual report', () => {
  const html = read('index.html');
  const mobile = html.match(/<nav class="fz-bottom-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.match(mobile, /data-fz-tab="movimentacoes"[^>]+nav-movimentacoes[^>]+aria-label="Extrato"/);
  assert.match(html, /data-tab="movimentacoes" id="nav-movimentacoes"/);
  assert.match(html, /id="tab-movimentacoes">\s*<section[^>]+id="fzStatement"/);
  assert.match(html, /id="tab-extrato">\s*<div class="section-header">/);
  assert.match(read('finzoni-statement.js'), /el\('nav-movimentacoes'\)\?\.addEventListener/);
});
