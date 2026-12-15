const {test}=require('node:test');
const assert=require('node:assert/strict');
const alerts=require('../finzoni-alerts.js');
const reply=require('../finzoni-reply.js');

test('alertas ignoram contas pagas, sem valor ou fora do prazo e mantêm o índice original',()=>{
  const db={year:2032,meses:{2:{gastosFixos:[
    {valor:10,pago:true,vencimento:27},{valor:0,vencimento:27},{valor:50,vencimento:31,id:'a'}
  ]}}};
  const get=day=>alerts.bills(db,2,'2032-02-'+day);
  assert.deepEqual(get(25),[]);
  assert.equal(get(26)[0].index,2);
  assert.equal(get(26)[0].due,'2032-02-29');
  assert.deepEqual(get(26)[0].id,get(28)[0].id);
  assert.notDeepEqual(get(28)[0].id,get(29)[0].id);
  assert.equal(alerts.bills(db,2,'2032-03-01')[0].late,true);
});
test('tabela da Zoni vira uma lista sem IDs, barras, booleanos ou contas zeradas',()=>{
  const output=reply.format('**Pendentes** (pago = false)\n|Mês|Descrição|ID|Valor (R$)|Pago|\n|---|---|---|---|---|\n|03/2032|Exemplo A|teste-a|10,00|❌|\n|03/2032|Exemplo B|teste-b|0,00|false|\n|03/2032|Exemplo C|teste-c|20,00|✅|');
  assert.match(output,/Exemplo A.*R\$ 10,00.*Pendente/);
  assert.match(output,/Exemplo C.*Pago/);
  assert.doesNotMatch(output,/false|teste-|ID|\||❌|Exemplo B/);
});
test('texto de assistente omite metadados e escapa HTML',()=>{
  const output=reply.format('Conta (ID: abc-def) pago=false. page false\n**Detalhes** <img> m1234567890ab');
  assert.doesNotMatch(output,/ID|abc-def|false|page|m1234567890ab|<img>/);
  assert.match(output,/Pendente.*<strong>Detalhes<\/strong>.*&lt;img&gt;/);
});
test('relato sobre pagamento no calendário não altera as contas',()=>{
  const db=Object.freeze({});
  const plan={project:()=>({days:[{events:[{amount:-1200}]}]})};
  assert.match(reply.calendar('As contas do calendário já foram pagas',db,plan),/Nenhum pagamento foi alterado/);
  assert.equal(reply.calendar('Marque uma conta do calendário como paga',db,plan),null);
});
