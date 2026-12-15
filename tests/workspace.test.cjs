const {test} = require('node:test');
const assert = require('node:assert/strict');
const workspace = require('../finzoni-workspace.js');
const statement = require('../finzoni-statement.js');

test('posição líquida em centavos valida campos e desconta dívidas', () => {
  assert.equal(workspace.total({assets:100,debt:200,cash:-50}), -150);
  for (const debt of [undefined, -1, 2.1, Infinity, NaN])
    assert.equal(workspace.total({assets:0,debt,cash:1}),null);
});

test('histórico reverte em ordem, protege outra sessão e tolera falha ao salvar', async () => {
  const dm = {userId:'a', data:{meses:{},perfil:{nome:'Teste'}}};
  dm.saveNow = async () => { workspace.record(dm,JSON.stringify(dm.data)); return true; };
  workspace.reset(dm);
  dm.data.meses[2] = {notas:'A'};
  await dm.saveNow();
  dm.data.meses[2].notas = 'B';
  await dm.saveNow();
  dm.userId = 'b';
  assert.equal(await workspace.undo(dm), false);
  dm.userId = 'a';
  const save = dm.saveNow;
  dm.saveNow = async () => false;
  assert.equal(await workspace.undo(dm),false);
  assert.equal(dm.data.meses[2].notas,'B');
  dm.saveNow = save;
  assert.equal(await workspace.undo(dm),true);
  assert.equal(dm.data.meses[2].notas,'A');
  assert.equal(await workspace.undo(dm),true);
  assert.deepEqual(dm.data.meses,{});
  assert.equal(await workspace.undo(dm),false);
});

test('revisão mantém a identidade e o sinal e inclui apenas uma cópia no total', () => {
  const row=statement.normalize({date:'2030-03-01',amount:'-12.00',label:'Teste',kind:'review'});
  const [group] = statement.grouped([row,row]);
  assert.equal(statement.reviewed(group,'income'),null);
  const entry=statement.reviewed(group,'expense');
  assert.equal(entry.key,group.key);
  assert.equal(statement.totals(statement.merge([entry],[group])).expense,1200);
  assert.equal(statement.totals([statement.reviewed(entry,'review')]).expense,0);
});

test('novas folhas de estilo e scripts constam do cache e existem', () => {
  const fs=require('node:fs'),path=require('node:path');
  const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="([\w.-]+\.(?:css|js)\?v=\d+)"/g)) {
    assert.ok(read('sw.js').includes('./'+url),url);
    assert.ok(read(url.split('?')[0]));
  }
});
