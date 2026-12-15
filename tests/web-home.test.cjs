const { test } = require('node:test');
const assert = require('node:assert/strict');
const home = require('../finzoni-home.js');
const month = (gastosFixos = [], outrasReceitas = [], gastosVariaveis = []) => ({ gastosFixos, outrasReceitas, gastosVariaveis });
const db = { year: 2026, clinicas:[{nome:'Projeto Azul'}], meses: {
  11: month([{ descricao: 'Vencida', valor: 40, vencimento: '30' }]),
  12: month([
    { descricao: 'Quitada', valor: 35, vencimento: '15', pago: true },
    { descricao: 'Zerada', valor: 0, vencimento: '14' },
    { descricao: 'Condomínio', valor: '411.41', vencimento: '15', compartilhado: true },
    { descricao: 'Celular', valor: '50', vencimento: '20', debitoAutomatico: true },
    { descricao: 'Sem data', valor: 24.90 },
    { descricao: 'Depois', valor: 35, vencimento: '29' },
  ], [
    { descricao: 'Salário mensal', valor: 2000, data: '2026-12-05' },
    { descricao: 'Vale Transporte', valor: 150, data: '2026-12-03' },
    { descricao: 'Projeto Azul Pix', valor: 170, data: '2026-12-11' },
    { descricao: 'Ajuste', valor: 11, data: '2026-12-11' },
  ], [
    { id: 1, descricao: 'Padaria', valor: 11.99, data: '2026-12-09' },
    { id: 2, descricao: 'padaria', valor: '11.99', data: '2026-12-09' },
    { id: 3, descricao: 'Padaria', valor: 11.99, data: '2026-12-10' },
  ]),
}, saldoBancarioConfirmado: { valor: 1000, data: '2026-12-14' }, perfil: { fzProximoPagamento: '2026-12-21' } };
test('estima somente a partir de saldo recente, sem somar receitas nem descontar contas pagas', () => {
  const s = home.summary(db, 12, '2026-12-14');
  assert.deepEqual([s.cash, s.dueSoon, s.estimate], [1000, 295.71, 704.29]);
  assert.equal(home.summary({...db, saldoBancarioConfirmado:{ valor:1000, data:'2026-11-10' }}, 12, '2026-12-14').estimate, null);
  assert.equal(home.summary({...db, perfil:{}}, 12, '2026-12-14').estimate, null);
  assert.equal(home.summary(db, 11, '2026-12-14').estimate, null);
  assert.equal(home.summary({...db, perfil:{fzProximoPagamento:'2027-01-05'}}, 12, '2026-12-14').estimate, null);
});
test('contas ordenadas sem itens zerados; distingue rateio, débito, pago e sem data', () => {
  const s = home.summary(db, 12, '2026-12-14');
  assert.deepEqual(s.bills.map(x=>[x.name,x.status]), [['Condomínio','A pagar'],['Celular','Débito automático'],['Depois','A pagar'],['Sem data','A pagar'],['Quitada','Pago']]);
  assert.equal(s.bills[0].amount,205.71);
  assert.equal(s.bills[0].shared,true);
  assert.equal(s.undatedCount,1);
  assert.equal(home.summary(db, 12, '2026-12-14').overdueOutsideCount, 1);
});
test('separa entradas registradas e agrupa possíveis repetições sem apagar registros', () => {
  const s = home.summary(db, 12, '2026-12-14');
  assert.deepEqual(s.income, {salary:2000,benefits:150,sources:170,other:11,total:2331});
  assert.deepEqual(s.duplicates.map(d=>[d.label,d.count,d.amount]),[['Padaria',2,11.99]]);
  assert.equal(db.meses[12].gastosVariaveis.length,3);
});
test('não conta vencimento histórico como pago ou usa data inexistente', () => {
  assert.equal(home.validDate('2026-02-30'),false);
  const feb = {...db, meses:{2:month([{ descricao:'Conta', valor:20, vencimento:'31' }])}};
  assert.equal(home.summary(feb,2,'2026-02-28').bills[0].due,'2026-02-28');
});
