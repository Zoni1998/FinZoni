const test = require('node:test');
const assert = require('node:assert/strict');
const {additions,save} = require('../finzoni-banking.js');
const tx = {id:'x', date:'2026-02-03', description:'Teste', account:'Conta A', cents:-1234, currency:'BRL'};

test('Stable IDs survive repeat import, equal amounts with distinct IDs remain visible', async () => {
  const rows = additions([], [tx,tx,{...tx,id:'y'}]);
  assert.equal(rows.length,2);
  assert.equal(rows[0].kind,'review');
  assert.equal(rows[0].cents,-1234);
  assert.deepEqual(additions(rows,[tx]),[]);
  const prior = {rows:[]};
  const dm = {data:{extratoDespezzas:prior}, saveNow:async()=>false};
  assert.equal(await save(dm,rows),false);
  assert.equal(dm.data.extratoDespezzas,prior);
  dm.saveNow = async()=>true;
  assert.equal(await save(dm,rows),true);
  assert.equal(dm.data.extratoDespezzas.rows.length,2);
});

test('Gateway fails closed and isolates identities and responses', async t => {
  const {default:handler} = await import('../api/open-finance.js');
  const calls = [];
  let payload;
  const env = {SUPABASE_URL:'https://auth.example', SUPABASE_ANON_KEY:'anon',
    OPEN_FINANCE_GATEWAY_URL:'https://bank.example/api', OPEN_FINANCE_GATEWAY_KEY:'',
    OPEN_FINANCE_CONSENT_ORIGIN:'https://consent.example'};
  for (const [key,value] of Object.entries(env)) {
    const original = process.env[key];
    t.after(() => {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    });
    process.env[key] = value;
  }
  t.mock.method(globalThis,'fetch',async (url, options)=>{
    calls.push(options);
    return Response.json(url.hostname === 'auth.example' ? {id:'owner'} : payload);
  });
  async function post(body, authorization = 'Bearer session') {
    const res = {setHeader(){},status(code){this.code = code;return this},json(data){return {code:this.code,data}}};
    return handler({method:'POST',headers:{authorization},body},res);
  }
  assert.equal((await post({action:'list'})).code,503);
  process.env.OPEN_FINANCE_GATEWAY_KEY = 'gateway';
  assert.equal((await post({action:'list'},'')).code,401);
  assert.equal((await post({action:'transactions',month:'2026-13',connectionId:'a'})).code,400);
  assert.equal(calls.length,0);
  payload = {connections:[{id:'a',name:'Conta',status:'active',secret:true}]};
  assert.deepEqual((await post({action:'list',userId:'intruder'})).data.connections,
    [{id:'a',name:'Conta',status:'active'}]);
  assert.deepEqual(JSON.parse(calls[1].body),{action:'list', userId:'owner'});
  assert.equal(calls[1].headers.Authorization,'Bearer gateway');
  payload = {url:'https://consent.example.evil.test'};
  assert.equal((await post({action:'consent'})).code,502);
  payload = {url:'https://consent.example/start'};
  assert.equal((await post({action:'consent'})).code,200);
  const read = {action:'transactions',month:'2026-02',connectionId:'a'};
  payload = {complete:true, transactions:[tx]};
  assert.equal((await post(read)).code,200);
  payload.transactions[0] = {...tx,date:'2026-02-30'};
  assert.equal((await post(read)).code,502);
  payload = {revoked:true};
  assert.equal((await post({action:'revoke',connectionId:'a'})).code,200);
});
