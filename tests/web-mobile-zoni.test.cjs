const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

test('Zoni follows the mobile visual viewport, clears its geometry on close, and does not force the keyboard', () => {
  const properties = new Map();
  const toggles = new Map();
  const events = new Map();
  const viewport = { width:390, height:844, offsetTop:0, offsetLeft:0,
    addEventListener(name, fn) { events.set(name, fn); },
    removeEventListener(name, fn) { if (events.get(name) === fn) events.delete(name); } };
  const modal = {classList:{add(){},remove(){},toggle:(k,v)=>toggles.set(k,v)},style:{
    setProperty:(k,v)=>properties.set(k,v),removeProperty:(k)=>properties.delete(k)}};
  let desktopFocus = 0, closeFocus = 0;
  const input = {focus(){desktopFocus++}};
  const close = {focus(){closeFocus++}};
  const context = {
    window: { visualViewport:viewport, matchMedia:()=>({matches:true}) },
    requestAnimationFrame: fn=>fn(),
    localStorage: {getItem:()=>null},
    document: {activeElement:null, addEventListener(){},body:{classList:{add(){},remove(){}}},
      getElementById(id) { return {modalIA:modal,iaChatInput:input,zoniCloseButton:close}[id]; }}
  };
  vm.runInNewContext(load('app.js') + "\nopenModal('modalIA');",context);
  assert.equal(properties.get('--zoni-visible-height'),'844px');
  assert.equal(desktopFocus,0);
  assert.equal(closeFocus,1);
  viewport.height=375; viewport.offsetTop=20; events.get('resize')();
  assert.equal(properties.get('--zoni-visible-height'),'375px');
  assert.equal(properties.get('--zoni-visible-top'),'20px');
  assert.equal(toggles.get('zoni-short-viewport'),true);
  vm.runInNewContext("closeModal('modalIA');",context);
  assert.equal(properties.size,0);
  assert.equal(events.size,0);
});

test('mobile navigation is below the chat, and the floating launcher is not hidden on the dashboard', () => {
  const css=load('finzoni-app.css'), html=load('index.html');
  assert.doesNotMatch(css,/body\[data-active-tab="dashboard"\]\s*\.fab-ia\s*\{\s*display:\s*none/);
  assert.match(css,/#modalIA\.show\s*\{[^}]*z-index:\s*3700/);
  assert.match(html,/interactive-widget=resizes-content/);
});
