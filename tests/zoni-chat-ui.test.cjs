const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Zoni uses a vector mark and keeps all chat controls wired',()=>{
 const html=read('index.html');
 assert.match(html, /class="zoni-avatar"[^>]*>\s*<svg/);
 const chat=html.slice(html.indexOf('id="modalIA"'),html.indexOf('id="modalIA"')+6400);
 assert.doesNotMatch(chat, /btn-premium-icon-glow/);
 for(const control of ['iaChatInput','iaFileInput','btnAudioIA','btnSendIA','iaPersonaSelector','zoniCloseButton']){
   assert.equal([...html.matchAll(new RegExp('id="'+control+'"','g'))].length,1);
 }
 assert.match(chat,/onkeydown="app.handleIAInputKeydown\(event\)"/);
 assert.match(chat,/onclick="app.enviarMensagemIA\(\)"/);
 const css=read('finzoni-app.css').split('/* Chat Zoni:')[1];
 assert.match(css, /\.zoni-suggestions\s*\{[^}]+flex-wrap:\s*wrap/);
 assert.match(css, /\.zoni-chat-history\s*\{[^}]+overflow-x:\s*hidden/);
 assert.match(css, /zoni-short-viewport/);
 const sw=read('sw.js');
 for(const asset of ['finzoni-app.css','app.js']){
   assert.ok(sw.includes(html.match(new RegExp(asset.replace('.','\\.')+'\\?v=\\d+'))[0]));
 }
});
