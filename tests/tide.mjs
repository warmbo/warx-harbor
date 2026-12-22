import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {homeViews} from '../src/library.mjs';
const mode=process.argv[2]||'offline', live=mode==='live',owner=mode==='owner';
assert.ok(['offline','owner','live'].includes(mode));
fs.mkdirSync('proof/tide',{recursive:true});
const directory=owner?JSON.parse(fs.readFileSync('proof/tide/library.json')):null;
const browser=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true});page.setDefaultTimeout(12000);
 const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.name));page.on('console',m=>{if(m.type()==='error')errors.push('console error')});
 page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(new URL(r.url()))});
 const url=live?'https://warx.org/':owner?'http://127.0.0.1:48127/admin/':pathToFileURL('release/Warx-Harbor.html').href;
 if(owner){
  const assets=new Map([['/admin/','private/admin/index.html'],['/admin/editor.js','private/admin/editor.js']]);
  const bundle=fs.readdirSync('dist').find(x=>/^harbor-[a-f0-9]{14}$/.test(x));
  for(const f of fs.readdirSync('dist/'+bundle))assets.set('/'+bundle+'/'+f,'dist/'+bundle+'/'+f);
  await page.context().route('**/*',async r=>{
    const u=new URL(r.request().url());if(u.origin!==new URL(url).origin){errors.push('external navigation');return r.abort()}
    if(u.pathname==='/admin/library.json')return r.fulfill({json:directory});
    if(u.pathname==='/admin/reports.json'||u.pathname==='/pulse.json')return r.fulfill({status:204,body:''});
    const path=assets.get(u.pathname);if(!path){errors.push('unexpected resource');return r.abort()}
    return r.fulfill({path,headers:{'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'"}});
  });
 }else if(!live)await page.context().setOffline(true);
 const click=sel=>page.locator(sel).first().click(),shot=async name=>{await page.waitForTimeout(420);await page.screenshot({path:`proof/tide/${mode}-${name}.jpg`,quality:94})};
 const home=async()=>{await click('#network');await page.fill('#search','Home');await click('[data-action=tile]:visible')};
 await page.goto(url);await page.waitForSelector('#load',{state:'hidden'});await page.waitForSelector('.pin:visible');
 if(owner){
  const source=homeViews(directory.home);await home();await page.waitForSelector('#haBoard');
  assert.equal(await page.locator('#haBoard option').count(),source.length);let count=0;
  for(const d of source){await page.selectOption('#haBoard',d.path);assert.equal(await page.locator('#haView option').count(),d.views.length);
   for(const v of d.views){await page.selectOption('#haView',v.path);assert.ok(await page.getAttribute('#haOpen','href')===v.url);count++}}
  assert.equal(count,48);assert.match(await page.getAttribute('#haOpen','rel'),/noreferrer/);
  await click('#haPin');await page.reload();await page.waitForSelector('.pin:visible');await home();await page.waitForSelector('#haView');
  assert.ok(await page.getAttribute('#haOpen','href')===source.at(-1).views.at(-1).url);assert.equal(await page.getAttribute('#haPin','aria-pressed'),'true');
  await page.setViewportSize({width:390,height:844});await page.locator('#haOpen').scrollIntoViewIfNeeded();assert.ok(await page.locator('aside').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await page.tap('#haPin');await page.tap('#close');await page.tap('#cities');await page.tap('#warCity');await page.waitForSelector('#acceptWharf');
  assert.ok(await page.locator('#atlas').evaluate(e=>e.scrollWidth<=e.clientWidth+1));await page.tap('#cancelWharf');assert.equal(await page.locator('[data-visit]').count(),2);
  await page.tap('#warCity');await page.tap('#acceptWharf');await page.waitForFunction(()=>window.harbor?.map.tiles.filter(t=>t.url).length===87);
  const entries=directory.entries.filter(e=>e.url&&e.group.startsWith('WarTab'));
  const matches=await page.evaluate(rows=>{const lots=harbor.map.tiles;return rows.filter(e=>lots.filter(t=>t.name===e.name&&t.service===e.group&&t.url===e.url&&t.monitor==='none'&&!t.auto).length===1).length},entries);
  assert.equal(matches,entries.length);await page.reload();await page.waitForFunction(()=>window.harbor?.map.tiles.filter(t=>t.url).length===87);
  await page.tap('#network');await page.fill('#search','WarTab · Home / Projects');
  const hits=await page.locator('[data-search]:visible [data-action=tile]').evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
  assert.equal(hits.length,6);
  assert.ok(await page.evaluate(ids=>ids.every(id=>harbor.map.tiles.find(t=>t.id===id)?.service==='WarTab · Home / Projects'),hits));
  await click('[data-action=tile]:visible');assert.ok(await page.locator('aside a[target=_blank]').count()>0);await click('#close');
  await page.tap('#cities');assert.equal(await page.locator('[data-visit]').count(),3);assert.equal(await page.locator('#warCity').count(),0);await page.tap('[data-visit=harbor]');
  assert.equal(await page.evaluate(()=>harbor.map.tiles.filter(t=>t.url).length),7);assert.ok(requests.every(u=>u.origin===new URL(url).origin));
  console.log('Owner artifact, intercepted requests: dashboards',source.length,'views',count,'mapped',matches,'project search 6; pin, cancel, create, reload and original map preserved');
 }else{
  await home();assert.equal(await page.locator('#haBoard,#haOpen,#haManage').count(),0);await click('#close');
  await click('#traffic');assert.equal(await page.locator('[data-action=actor][data-id^="S-"]').count(),4);
  await click('[data-id="S-03"]');await click('[data-action=followShip]');await page.waitForSelector('[data-action=followShip]:has-text("Stop following")');await shot('vessel');
  if(!live){
   assert.ok(await page.evaluate(()=>harbor.following==='S-03'&&harbor.cam.radius<5.5));
   await page.selectOption('#speed','2');await page.waitForFunction(()=>harbor.actors.find(a=>a.id==='S-03').state==='Berthed',null,{timeout:35000});
   const dock=await page.evaluate(()=>{const a=harbor.actors.find(a=>a.id==='S-03');return Math.hypot(a.route.port.x-a.obj.position.x,a.route.port.y-a.obj.position.z)});assert.ok(dock<1.2);
   await page.waitForFunction(()=>harbor.actors.find(a=>a.id==='S-03').state==='Outbound',null,{timeout:15000});await page.waitForFunction(()=>document.querySelector('[data-voyage]')?.textContent==='Outbound');
   console.log('Observed actual berth then outbound, distance at berth',dock);
  }
  await click('[data-action=berth]');await page.getByRole('tab',{name:'Port calls'}).click();assert.ok(await page.isVisible('aside [data-voyage]'));await click('#close');await click('#home');await click('#world');
  await page.click('[role=tab][data-section="world-2"]');await page.selectOption('#climate-weather','downpour');await page.selectOption('#climate-weather','violent');await page.uncheck('#climate-lightning');await page.click('[role=tab][data-section="world-3"]');await page.uncheck('#climate-ships');await click('#close');await click('#traffic');
  assert.equal(await page.locator('[data-id^="S-"]').count(),0);await click('#close');await click('#world');await page.click('[role=tab][data-section="world-3"]');await page.check('#climate-ships');await page.click('[role=tab][data-section="world-2"]');await page.check('#climate-lightning');await click('#close');
  if(!live){await page.waitForFunction(()=>harbor.actors.filter(a=>a.kind==='ship').every(a=>a.obj.isEnabled()&&a.obj.computeWorldMatrix(true).m.every(Number.isFinite)));await page.waitForFunction(()=>harbor.scene.getMeshByName('Tidal basin').material._floats.flash>.34,null,{timeout:13000});await page.screenshot({path:'proof/tide/flash.jpg',quality:94});}
  await shot('storm');await page.setViewportSize({width:390,height:844});await page.tap('#traffic');await page.tap('[data-id="S-02"]');await page.tap('[data-action=followShip]');await shot('mobile');
  assert.ok(await page.locator('aside').evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert.ok(requests.every(u=>live&&u.origin==='https://warx.org'&&!u.pathname.startsWith('/admin/')));
 }
 assert.deepEqual(errors,[]);console.log('PASS Tide',mode,browser.version());
}finally{await browser.close()}
