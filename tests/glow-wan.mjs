import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {homeViews} from '../src/library.mjs';
const mode='owner', live=mode==='live',owner=mode==='owner';
assert.ok(['offline','owner','live'].includes(mode));
fs.mkdirSync('proof/breakwater/gateway',{recursive:true});
const directory={version:1,entries:[]};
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
    if(u.pathname==='/admin/reports.json')return r.fulfill({json:{source:'harbor.patrol.v1',version:1,firewall:null,host:null,gateway:{at:Math.floor(Date.now()/60000)*60,seconds:60,ingress:54000000,egress:6000000}}});
    if(u.pathname==='/pulse.json')return r.fulfill({status:204,body:''});
    const path=assets.get(u.pathname);if(!path){errors.push('unexpected resource');return r.abort()}
    return r.fulfill({path,headers:{'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'"}});
  });
 }else if(!live)await page.context().setOffline(true);
 const check=async(id,term)=>{await page.tap('#network');await page.fill('#search',term);await page.tap(`[data-search]:visible [data-id="${id}"]`);await page.waitForSelector('#wanWindow');assert.match(await page.innerText('#wanWindow'),/60 seconds ending/)};
 await page.goto(url);await page.waitForSelector('.pin:visible');await page.waitForSelector('#load',{state:'hidden'});
 await check('t42','router');
 assert.match(await page.innerText('[data-wan=ingress] strong'),/54 MB · 900 KB\/s/);
 assert.match(await page.innerText('[data-wan=egress] strong'),/6 MB · 100 KB\/s/);
 await page.tap('#close');await page.setViewportSize({width:390,height:844});await check('t27','ingress');
 assert.equal(await page.locator('[data-wan]').count(),1);assert.equal(await page.locator('[data-wan=ingress]').count(),1);
 await page.tap('[data-action=edit]');await page.tap('[role=tab][data-section=links]');
 assert.equal(await page.inputValue('#wanRouter'),'t42');
 const pairs=()=>page.evaluate(()=>harbor.map.links.filter(e=>e.kind==='Gateway').map(e=>[e.a,e.b]));
 assert.deepEqual(await pairs(),[['t27','t42'],['t42','t57']]);
 await page.selectOption('#wanRouter','');await page.tap('#bindGateway');assert.deepEqual(await pairs(),[['t42','t57']]);
 await page.tap('#undo');assert.equal((await pairs()).length,2);await page.tap('#redo');assert.equal((await pairs()).length,1);
 await page.selectOption('#wanRouter','t42');await page.tap('#bindGateway');assert.ok((await pairs()).some(([a,b])=>a==='t27'&&b==='t42'));
 await page.reload();await page.waitForSelector('#load',{state:'hidden'});await check('t57','egress');
 assert.equal(await page.locator('[data-wan]').count(),1);assert.match(await page.innerText('[data-wan=egress] strong'),/6 MB/);
 assert.equal((await pairs()).length,2);assert.deepEqual(errors,[]);console.log('PASS owner fixture: both directions, minute rate/volume, unlink, undo, redo, reconnect and reload');
}finally{await browser.close()}
