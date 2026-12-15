const test = require('node:test');
const assert = require('node:assert/strict');
const plan = require('../finzoni-plan.js');
const today = '2028-02-26';
const opts = {today,days:7};
function fixture() {
  return {
    year:2028, saldoBancarioConfirmado:{valor:100, data:today},
    meses:{
      1:{gastosFixos:[{valor:2,vencimento:1}]},
      2:{gastosFixos:[{valor:20,compartilhado:true,vencimento:31},{valor:50,pago:true,vencimento:27}],
        outrasReceitas:[{valor:25,data:today},{valor:15,data:'2028-02-29'}]},
      3:{gastosVariaveis:[{data:'2028-03-01',valor:3}]}
    }
  };
}
test('projeção atravessa fevereiro bissexto, reserva vencidas, ignora pagas e não altera a conta', () => {
  const db = fixture();
  const initial = JSON.stringify(db);
  const result = plan.project(db,opts);
  assert.equal(result.end,'2028-03-03');
  assert.equal(result.balance,10000);
  assert.equal(result.low.floor,8800);
  assert.equal(result.low.date,'2028-02-29');
  for (const days of [7,15,30]) assert.equal(plan.project(db,{today,days}).days.length,days);
  assert.equal(JSON.stringify(db),initial);
});
test('fatura ajusta os centavos finais e respeita o vínculo de pagamento', () => {
  const db = fixture();
  db.cartoes = [{id:1,nome:'Teste',vencimento:31}];
  db.comprasCartao = [{cartaoId:'1',mesInicio:'2027-12',valorTotal:100,parcelas:3}];
  assert.equal(plan.project(db,opts).balance,6666);
  db.meses[2].gastosFixos.push({valor:33.34,cartaoId:1,vencimento:28,pago:true});
  assert.equal(plan.project(db,opts).balance,10000);
});
test('saldo ausente ou antigo não sustenta uma recomendação', () => {
  const db = fixture();
  db.saldoBancarioConfirmado.data = '2028-02-22';
  assert.equal(plan.project(db,opts).balance,null);
  assert.match(plan.answer('Posso gastar R$ 20?',db,'2028-02',opts),/Confirme/);
  assert.equal(plan.project({},opts).balance,null);
});
test('simulação mostra risco de caixa, aporte e parcelas sem executar pedidos de registro', () => {
  const db = fixture();
  const ask = q => plan.answer(q,db,'2028-02',opts);
  assert.match(ask('Posso gastar R$ 1.000,00?'),/reduza/);
  assert.match(ask('Posso comprar por R$ 100 em 3x?'),/66,67/);
  assert.equal(ask('Paguei 45'),null);
  assert.equal(ask('Posso gastar 3x de 150?'),null);
  db.perfil = {aporteMensal:20};
  db.metas = [{historico:[{valor:5,data:today}]}];
  assert.match(ask('Posso gastar 80?'),/aporte mensal restante.*15,00/);
});
test('segunda parcela pode cair dentro dos 30 dias em fevereiro', () => {
  const db = fixture();
  const result = plan.answer('Posso gastar 120 em 2x?',db,'2028-02',{today});
  assert.match(result,/-R\$\s*20,00 em 26\/03/);
  assert.doesNotMatch(result,/Restam/);
});
