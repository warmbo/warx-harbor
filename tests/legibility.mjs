import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const live=process.argv[2]==='live', baseline=process.argv[2]==='before';
const prefix='proof/seasons/'+(live?'live':baseline?'before':'owner')+'-style-';
fs.mkdirSync('proof/seasons',{recursive:true});
const browser=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true});page.setDefaultTimeout(8500);
 const requests=[],errors=[],violations=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,160))});page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(new URL(r.url()).pathname)});
 if(!live)await page.context().setOffline(true);
 await page.goto(live?'https://warx.org/':pathToFileURL('release/Warx-Harbor.html').href);await page.waitForSelector('#pins .pin');await page.evaluate(()=>document.fonts.ready);
 const snap=async name=>{await page.waitForTimeout(380);await page.screenshot({path:prefix+name+'.jpg',quality:93})};
 const click=s=>page.locator(s).first().click();
 for(const width of [1440,1280,1024,860,768,640,571,430,390,360,320]){
  await page.setViewportSize({width,height:width<500?844:900});await page.waitForTimeout(260);
  const result=await page.evaluate(()=>{
   const q=s=>document.querySelector(s),sel=s=>[...document.querySelectorAll(s)].filter(el=>el.checkVisibility()&&el.offsetWidth),rect=el=>el.getBoundingClientRect(),size=el=>parseFloat(getComputedStyle(el).fontSize);
   const off=sel('nav>*,.metric,.bar,#heading,.metric .value').filter(el=>{let b=rect(el);return b.left< -1||b.right>innerWidth+1||b.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2}).map(el=>[el.id||el.dataset.key||el.className,Math.round(rect(el).bottom)]);
   const hits=sel('#modes,#motion,#cam,#heading,.pin,#guide'),collisions=[];
   for(const [i,a] of hits.entries())for(const b of hits.slice(i+1)){const r=rect(a),s=rect(b);if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>2&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>2)collisions.push([a.id||a.dataset.tile,b.id||b.dataset.tile]);}
   return {off,collisions,pins:sel('.pin').length,min:Math.min(...sel('.pin').map(size)),metrics:sel('.metric').map(el=>el.dataset.key),face:getComputedStyle(document.body).fontFamily,corner:getComputedStyle(q('#cam')).borderRadius,unit:size(q('.metric .name')),status:sel('#status span').length,local:!!q('#localInfo')&&q('#localInfo').checkVisibility()&&q('#localInfo').textContent.trim().length>4};
  });
  if([1440,390].includes(width)){console.log(width,result);await snap('home-'+width)}
  assert.ok(await page.locator('#nextCity').isVisible(),'Next city must remain visible');if(result.off.length||result.collisions.length||result.min<14||result.unit<12||result.corner!=='0px'||!result.face.includes('Segoe UI')||result.status!==1||(!result.local&&!['cpu','ram','rx','tx'].every(k=>result.metrics.includes(k)))||result.metrics.length>4)violations.push({width,...result});
 }
 if(baseline){console.log('before: failed widths',violations.map(i=>i.width));assert.equal(violations.length,0)}
 await page.setViewportSize({width:390,height:844});await click('#world');await page.click('[role=tab][data-section="world-2"]');await snap('world-phone');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#climate-weather')).borderRadius),'0px');
 await page.selectOption('#climate-weather','fog');assert.equal(await page.inputValue('#climate-weather'),'fog');await page.click('[role=tab][data-section="world-0"]');await click('.climate-meadow');await click('#close');await click('#cities');await snap('cities-phone');await click('#leaveAtlas');await page.waitForTimeout(600);await snap('meadow-phone');await page.tap('#walk');await page.waitForSelector('body.walking');await snap('street');await page.tap('.walk-exit');await page.waitForSelector('body:not(.walking)');
 await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(600);await snap('meadow');await click('#nextCity');await click('#network');await page.fill('#search','archive');await click('[data-action=tile][data-id=archive]');await snap('inspect');
 if(!live){await page.keyboard.press('F2');await page.waitForSelector('#form');await page.fill('#form [name=name]','Unsaved check');assert.ok(await page.isVisible('#dirty'));await click('#apply');assert.ok(!await page.isVisible('#dirty'));await snap('editor');await click('#close');}
 else{assert.equal(await page.locator('#edit,#file,#form').count(),0);assert.ok(!requests.some(p=>p.startsWith('/admin')));await click('#close');await click('#world');await page.click('[role=tab][data-section="world-2"]');await page.fill('#climate-zip','10001');await click('[data-action=follow]');await page.waitForFunction(()=>document.querySelector('.climate-status').textContent.includes('Live weather'),null,{timeout:18000});await page.waitForSelector('.station dd');assert.equal(await page.locator('.station dd').count(),6);await page.locator('.station').scrollIntoViewIfNeeded();await snap('station');await click('[data-action=stop]');assert.equal(await page.locator('.station').count(),0);console.log('live opt-in ZIP, six station fields and stop passed')}
 assert.deepEqual(errors,[]);if(!live)assert.deepEqual(requests,[]);console.log('violations',JSON.stringify(violations).slice(0,1600));assert.equal(violations.length,0);console.log('PASS legibility',live?'live':'offline',browser.version());
}finally{await browser.close()}
