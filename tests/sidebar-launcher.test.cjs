const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
test('mobile sidebar launcher stays fixed above the header and below the drawer overlay',()=>{
  const css=read('finzoni-app.css');
  const rule=css.match(/\.mobile-menu-btn\s*\{([^}]+)\}/)[1];
  assert.match(rule,/position:\s*fixed/);
  const z=Number(rule.match(/z-index:\s*(\d+)/)[1]);
  assert.ok(z>280 && z<1900);
  assert.match(rule,/width:\s*44px/);
  assert.match(rule,/height:\s*44px/);
  assert.match(read('index.html'),/id="mobileMenuBtn"[^>]+aria-controls="sidebar"/);
  const version=read('index.html').match(/finzoni-app\.css\?v=\d+/)[0];
  assert.ok(read('sw.js').includes(version));
});

test('tapping the backdrop clears the same mobile menu state as the close button',()=>{
  const vm=require('node:vm');
  const elements = new Map();
  function element(){
    const classes=new Set();
    const handlers=new Map();
    return {
      classList:{
        contains:key=>classes.has(key),
        toggle:(key,enabled)=>enabled ? classes.add(key) : classes.delete(key),
        remove:key=>classes.delete(key)
      },
      addEventListener:(type,handler)=>handlers.set(type,handler),
      click:()=>handlers.get('click')({preventDefault(){}})
    };
  }
  const document={
    body:element(),
    querySelectorAll:()=>[],
    getElementById:id=>{
      if(!elements.has(id)) elements.set(id,element());
      return elements.get(id);
    },
    addEventListener(){}
  };
  const window={addEventListener(){}};
  vm.runInNewContext(read('app.js').split('// ── INITIALIZE ──')[0] +
    '\nObject.create(App.prototype).bindNavigation();',{window,document,localStorage:{getItem:()=>null}});
  const menu=document.getElementById('mobileMenuBtn');
  const backdrop=document.getElementById('mobileOverlay');
  const sidebar=document.getElementById('sidebar');
  function check(open){
    assert.equal(sidebar.classList.contains('open'),open);
    assert.equal(backdrop.classList.contains('show'),open);
    assert.equal(document.body.classList.contains('sidebar-open'),open);
  }
  menu.click();
  check(true);
  backdrop.click();
  check(false);
  menu.click();
  check(true);
  document.getElementById('sidebarCloseBtn').click();
  check(false);
});
