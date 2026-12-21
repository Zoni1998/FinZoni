const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('header has a visible mobile theme label and reuses the accessible native selector', () => {
  const html = read('index.html');
  const css = read('finzoni-app.css');
  const m = html.match(/<div class="fz-theme-control">([\s\S]*?)<\/div>/);
  assert.ok(m, 'Theme control is missing from the header');
  assert.match(m[1], /class="fz-theme-mobile-label"[^>]*>[\s\S]*Tema/);
  assert.match(m[1], /<select id="mainThemeSelector"[^>]+aria-label="Tema da interface"[^>]+app.changeTheme\(this.value\)/);
  for(const theme of ['light','dark','amoled']) assert.match(m[1],new RegExp('option value="'+theme+'"'));
  assert.doesNotMatch(css, /#mainThemeSelector\s*\{\s*display:\s*none/);
  const stylesheet = html.match(/finzoni-app\.css\?v=\d+/)[0];
  assert.ok(read('sw.js').includes(stylesheet));
});

test('dashboard theme popover keeps other selectors and offline fallback intact', () => {
  const html = read('index.html');
  const js = read('finzoni-theme-picker.js');
  const css = read('finzoni-theme-picker.css');
  const sw = read('sw.js');
  assert.match(html, /id="fzThemeTrigger"[^>]*popovertarget="fzThemePicker"/);
  assert.match(html, /id="fzThemePicker" popover="auto"/);
  for (const value of ['dark','light','amoled']) assert.ok(html.includes(`name="fz-header-theme" value="${value}"`));
  assert.match(js, /typeof picker\?\.showPopover !== 'function'/);
  assert.match(js, /select.dispatchEvent\(new Event\('change'/);
  assert.match(js, /attributeFilter:\['class'\]/);
  assert.doesNotMatch(js, /localStorage/);
  assert.match(css, /@media\(prefers-reduced-motion:no-preference\)/);
  assert.ok(sw.includes('finzoni-theme-picker.js?v=2'));
  assert.ok(sw.includes('finzoni-theme-picker.css?v=1'));
});

test('premium palette choices are synchronized across all native and enhanced theme selectors',()=>{
 const html=read('index.html'), css=read('finzoni-premium-themes.css'), sw=read('sw.js'), app=read('app.js');
 for(const id of ['authThemeSelector','mainThemeSelector','themeSelector']) {
  const part=html.split('id="'+id+'"')[1].split('</select>')[0];
  for(const theme of ['dark','light','amoled','onyx','petrol','porcelain']) assert.ok(part.includes('value="'+theme+'"'));
 }
 for(const theme of ['onyx','petrol','porcelain']) {
  assert.ok(html.includes('name="fz-header-theme" value="'+theme+'"'));
  assert.ok(css.includes('.theme-'+theme));
 }
 assert.match(app,/className:'theme-light theme-porcelain'/);
 assert.match(app,/Object.hasOwn\(FZ_THEMES, theme\)/);
 assert.ok(sw.includes('finzoni-premium-themes.css?v=1'));
});

test('premium palette tokens keep text, status and primary actions readable',()=>{
 const css=read('finzoni-premium-themes.css');
 const luminance=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
  .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  .reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 for(const key of ['onyx','petrol','porcelain']) {
  const block=css.split(':root.theme-'+key+' {')[1].split('}')[0];
  const tokens=Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6})(?=;)/gi)].map(([,k,v])=>[k,v]));
  for(const ink of ['text','muted','subtle','positive','negative','primary']) {
   assert.ok(contrast(tokens['fz-'+ink],tokens['fz-card'])>=4.5,key+' '+ink);
  }
  assert.ok(contrast('#ffffff',tokens['fz-action'])>=4.5,key+' primary button');
  assert.ok(contrast(tokens['fz-field-edge'],tokens['bg-input'])>=3,key+' field edge');
 }
});
