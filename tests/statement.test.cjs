const {test}=require('node:test'),a=require('node:assert/strict'),s=require('../finzoni-statement.js');

// All entries below are made up; do not copy personal transactions into tests.
const csv=[
 'Data;Descrição;Categoria;Conta;Status;Valor',
 '04/03/2037;Provedor Exemplo;Internet;Conta Teste;Paid;-71,23',
 '04/03/2037;Provedor Exemplo;Internet;Conta Teste;Paid;-71,23',
 '05/03/2037;Fatura Exemplo;Pagamento de fatura;Conta Teste;Paid;-862,42',
 '06/03/2037;Entre minhas contas;Transferências Entre Minhas Contas;Conta Teste;;2.611,93',
 '07/03/2037;Aplicação CDB;Investimentos;Conta Teste;Paid;-357,12',
 '08/03/2037;Pix sem identificação;Pix;Conta Teste;Paid;-73,14',
 '09/03/2037;Mercado Exemplo;Alimentação;Conta Teste;Paid;-36,42',
 '10/03/2037;Freela Exemplo;Renda;Conta Teste;Received;427,85'
].join('\n');
test('imports CSV in Brazilian dates, preserves repeated source observations, and does not count uncertainty',()=>{
 const {rows,invalid}=s.preview(csv);a.equal(invalid,0);a.equal(rows.length,7);
 const duplicate=rows.find(x=>x.label==='Provedor Exemplo');
 a.equal(duplicate.date,'2037-03-04');a.equal(duplicate.copies,2);a.equal(duplicate.kind,'review');
 a.deepEqual(s.totals(rows),{income:42785,expense:3642,neutral:3,review:2});
});
test('is idempotent and rejects broken amount/date and header',()=>{
 const {rows}=s.preview(csv);a.deepEqual(s.merge(rows,rows),rows);
 a.equal(s.preview('Data,Descrição,Valor\n31/02/2037,"A, B",17.54').invalid,1);
 a.throws(()=>s.preview('inválido\nabc'));
});
test('can retain a known bank movement without categorizing it as a new income',()=>{
 const x=s.normalize({date:'2037-03-11',label:'Transferência vinculada a salário já lançado',amount:'+ R$ 6.123,45',kind:'matched',account:'Conta Teste'});
 a.equal(x.cents,612345);a.equal(x.kind,'matched');
});
