const {test}=require('node:test'),a=require('node:assert/strict'),s=require('../finzoni-statement.js');
const csv='Data;Descrição;Categoria;Conta;Status;Valor\n08/12/2026;Claro;Internet;Itaú;Paid;-94,59\n08/12/2026;Claro;Internet;Itaú;Paid;-94,59\n07/12/2026;Fatura Itaú;Pagamento de fatura;Itaú;Paid;-1.548,79\n08/12/2026;Entre minhas contas;Transferências Entre Minhas Contas;Itaú;;170,00\n10/12/2026;Aplicação CDB;Investimentos;Itaú;Paid;-200,00\n13/12/2026;Pix sem identificação;Pix;Itaú;Paid;-12,00\n12/12/2026;Mercado;Alimentação;Itaú;Paid;-40,00\n12/12/2026;Freela;Renda;Itaú;Received;100,00';
test('imports CSV in Brazilian dates, preserves repeated source observations, and does not count uncertainty',()=>{
 const {rows,invalid}=s.preview(csv);a.equal(invalid,0);a.equal(rows.length,7);
 a.equal(rows.find(x=>x.label==='Claro').copies,2);a.equal(rows.find(x=>x.label==='Claro').kind,'review');
 a.deepEqual(s.totals(rows),{income:10000,expense:4000,neutral:3,review:2});
});
test('is idempotent and rejects broken amount/date and header',()=>{
 const {rows}=s.preview(csv);a.deepEqual(s.merge(rows,rows),rows);
 a.equal(s.preview('Data,Descrição,Valor\n31/02/2026,"A, B",22.50').invalid,1);
 a.throws(()=>s.preview('segredo\nabc'));
});
test('can retain a known bank movement without categorizing it as a new income',()=>{
 const x=s.normalize({date:'2026-12-07',label:'Transferência vinculada a salário já lançado',amount:'+ R$ 4.982,66',kind:'matched',account:'Itaú'});
 a.equal(x.cents,498266);a.equal(x.kind,'matched');
});
