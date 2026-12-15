const { test } = require('node:test');
const assert = require('node:assert/strict');
const insights = require('../finzoni-insights.js');
const row = (date, label, cents, kind = 'expense', category = '') => ({ date, label, cents, kind, category });
const rows = [
  row('2031-12-31', 'Loja Um', -345, 'expense', 'Alimentação'),
  row('2032-01-01', 'Loja Um', -789, 'expense', 'Alimentação'),
  row('2032-01-05', 'Conta exemplo', 5000, 'income'),
  row('2032-01-09', 'Item dois', -150),
  row('2032-01-03', 'Conta A', -990, 'transfer'),
  row('2032-01-03', 'Conta B', 990, 'transfer'),
  row('2032-01-03', 'Reserva', -990, 'investment'),
  row('2032-01-04', 'Pago', -990, 'cardPayment'),
  row('2032-01-04', 'Anterior', 990, 'matched'),
  { ...row('2032-01-04', 'Repetido', -2090, 'review'), copies: 2 }
];
const ask = q => insights.answer(q, { extratoDespezzas: { rows } }, '2032-01')?.replaceAll('\u00a0',' ');
test('only responds to imported data, reports or subscriptions', () => {
  assert.equal(insights.answer('Qual a minha meta?', {}, '2032-01'), null);
  assert.equal(insights.answer('Exclua o extrato', {}, '2032-01'), null);
  assert.match(insights.answer('Extrato', {}, '2032-01'), /não há/);
});
test('answers across years with category, merchant and calendar filters', () => {
  assert.match(ask('Quanto gastei com alimentacao em todo o histórico do extrato?'), /11,34/);
  assert.match(ask('Quanto gastei na Loja Um no mês passado no extrato?'), /3,45/);
  assert.match(ask('Quais os gastos no extrato de 31/12/2031 até 01/01/2032?'), /11,34/);
  assert.match(ask('Quanto gastei com Loja Desconhecida no extrato?'), /Nenhuma/);
  assert.match(ask('Extrato de 31/02/2032'), /período válido/);
  assert.match(ask('Quanto recebi em janeiro de 2032 no extrato?'), /50,00/);
});
test('report keeps uncertain, matched and neutral rows out of cash flow', () => {
  const report = ask('Relatório mensal');
  assert.match(report, /Receitas R\$ 50,00 · Despesas R\$ 9,39 · Saldo do período R\$ 40,61/);
  assert.match(report, /5,94 a mais/);
  assert.match(report, /A conferir/);
  assert.match(ask('Relatório semanal'), /Sem movimentações/);
  assert.match(ask('Transferências no extrato'), /recebidas R\$ 9,90 · enviadas R\$ 9,90/);
  assert.match(ask('Duplicatas no extrato'), /2 cópias/);
});
test('subscription candidates require three adjacent months on same account with stable amount and day', () => {
  const charges = ['2031-11-30','2031-12-31','2032-01-29'].map(date => row(date, 'Serviço A', -800));
  const find = set => insights.recurring(set, '2032-01');
  assert.deepEqual(find(charges), [charges[2]]);
  assert.deepEqual(find([...charges, charges[1]]), []);
  for (const patch of [{account:'B'}, {kind:'review'}, {cents:-900}, {date:'2031-12-22'}, {date:'2031-10-31'}]) {
    assert.deepEqual(find([charges[0], {...charges[1], ...patch}, charges[2]]), []);
  }
});
