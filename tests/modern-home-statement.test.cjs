const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const stmt = require('../finzoni-statement.js');
const read = file => readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('statement timeline groups by date descending without changing records or order within each day', () => {
  const a = Object.freeze({date:'2026-12-13',key:'a',cents:1400});
  const b = Object.freeze({date:'2026-12-14',key:'b',cents:-900});
  const c = Object.freeze({date:'2026-12-13',key:'c',cents:-800});
  const items = Object.freeze([a,b,c]);
  assert.deepEqual(stmt.groupByDay(items), [
    {date:'2026-12-14',rows:[b]},
    {date:'2026-12-13',rows:[a,c]}
  ]);
  assert.deepEqual(stmt.groupByDay([]), []);
  assert.deepEqual(items,[a,b,c]);
  assert.equal(stmt.dayLabel('2026-12-14'),'14 de dezembro de 2026');
});

test('home prioritizes balance, upcoming bills and activity before secondary panels', () => {
  const html=read('index.html');
  const primary=html.slice(html.indexOf('id="dashSaldoBancoCard"'),html.indexOf('id="fzIncomeTitle"'));
  assert.ok(primary.includes('id="fzBillsTitle"'));
  assert.ok(primary.indexOf('id="fzBillsTitle"')<primary.indexOf('id="fzTransactionsTitle"'));
  assert.ok(primary.indexOf('id="fzTransactionsTitle"')<primary.indexOf('aria-label="Resumo mensal"'));
  assert.match(primary, /nav-movimentacoes[^\n]+Ver extrato/i);
  const sw=read('sw.js');
  for (const asset of ['finzoni-app.css','finzoni-statement.js']) {
    const version=html.match(new RegExp(asset.replace('.','\\.')+'\\?v=(\\d+)'))[0];
    assert.ok(sw.includes(version),version);
  }
});
