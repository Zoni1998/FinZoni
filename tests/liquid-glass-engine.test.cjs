const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('official self-hosted glass engine and adapter are available offline',()=>{
 const html=read('index.html'), sw=read('sw.js'), js=read('finzoni-liquid-glass.mjs');
 for(const name of ['finzoni-liquid-glass.css?v=2','finzoni-liquid-glass.mjs?v=2']) { assert.ok(html.includes(name));assert.ok(sw.includes(name)); }
 const engine='assets/vendor/liquid-glass/engine.mjs?v=eb79ea7';assert.ok(js.includes(engine));assert.ok(sw.includes(engine));
 assert.match(read(engine.split('?')[0]),/getGlassEngine/);assert.match(read('assets/vendor/liquid-glass/LICENSE'),/MIT/);
 assert.doesNotMatch(js,/innerText|textContent|localStorage|sessionStorage|fetch\(|toDataURL|html2canvas/);
});
test('the simplified auth screen preserves all four native forms and one default entry',()=>{
 const auth=read('index.html').split('<!-- Auth Overlay -->')[1].split('<div class="app-container"')[0];
 assert.match(auth,/id="authLoginView" class="auth-view">/);
 assert.match(auth,/Entrar com e-mail/);
 assert.doesNotMatch(auth,/auth-tab|auth-security-note|Deploy/);
 for(const handler of ['Login','Register','PasswordReset','UpdatePassword']) assert.ok(auth.includes('app.handle'+handler+'();'));
 for(const id of ['Register','Reset','Update']) assert.ok(auth.includes('id="auth'+id+'View" class="auth-view" style="display:none;"'));
 assert.match(auth,/id="rememberMe"/);
 assert.match(auth,/showAuthView\('register'\)/);
 assert.match(auth,/showAuthView\('reset'\)/);
 assert.match(read('finzoni-liquid-glass.mjs'),/\.auth-entry \.auth-primary-button/);
});
