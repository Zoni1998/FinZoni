const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const context=require('../zoni-context.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('chat modes describe four distinct tasks and have actionable instructions',()=>{
 const m=context.chatModes;
 assert.deepEqual(Object.keys(m),['auto','budget','goals','learn']);
 assert.equal(new Set(Object.values(m).map(x=>x.instruction)).size,4);
 for(const x of Object.values(m))assert.ok(x.title.length&&x.description.length>=35&&x.instruction.length>=35);
 assert.match(m.budget.instruction,/faturas/);
 assert.match(m.goals.instruction,/reserva/);
 assert.match(m.learn.instruction,/exemplo/);
});
test('mode picker explains options without clearing the conversation',()=>{
 const html=read('index.html'),app=read('app.js');
 assert.match(html,/<dialog[^>]+id="zoniModeDialog"/);
 assert.match(html,/id="zoniModeChoices"/);
 const choose=app.match(/\n  selectZoniMode\(id\) \{([\s\S]*?)\n  \}/)[1];
 assert.doesNotMatch(choose,/limparChatIA|conversationHistory\s*=/);
 assert.match(app,/description\.textContent\s*=\s*mode\.description/);
 const sw=read('sw.js');
 for(const asset of ['finzoni-app.css','app.js','zoni-context.js'])assert.ok(sw.includes(html.match(new RegExp(asset.replace('.','\\.')+'\\?v=\\d+'))[0]));
});
