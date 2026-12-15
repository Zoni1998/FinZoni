const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');

function render(limit, spent) {
 const elements=new Map();
 const document={addEventListener(){},getElementById(id){
  if(!elements.has(id))elements.set(id,{});
  return elements.get(id);
 }};
 const month={gastosFixos:[],gastosVariaveis:spent===0?[]:[{id:'fake',descricao:'Exemplo inventado',valor:spent,categoriaId:'exemplo'}]};
 const script=read('app.js').split('// ── INITIALIZE ──')[0]+`
  const app=Object.create(App.prototype);
  app.currentMonth=3; app.ensureFixedExpenses=()=>{};
  app.dm={data:{categoriasFixas:[],categoriasVariaveis:[{id:'exemplo',nome:'Categoria de exemplo',orcamento:limit}]},getMonth:()=>month};
  app.renderDespesas();
 `;
 vm.runInNewContext(script,{document,window:{},localStorage:{getItem:()=>null},limit,month});
 return elements.get('orcamentoVariavelGrid').innerHTML;
}
test('an unspecified or zero budget shows the spend and no utilization bar',()=>{
 for(const limit of [0,'0',undefined,NaN,-10]){
  const empty=render(limit,0);
  assert.match(empty,/R\$\s*0,00 · Sem limite definido/);
  assert.doesNotMatch(empty,/progress-fill|NaN|Infinity/);
  const spent=render(limit,48.25);
  assert.match(spent,/R\$\s*48,25 · Sem limite definido/);
  assert.doesNotMatch(spent,/progress-fill|NaN|Infinity/);
 }
});
test('an actual budget keeps empty, warning and capped over-budget values',()=>{
 assert.match(render(125,0),/width:0%; background:var\(--green\)/);
 assert.match(render(125,93.75),/width:75%; background:var\(--amber\)/);
 assert.match(render(125,165),/width:100%; background:var\(--red\)/);
});
