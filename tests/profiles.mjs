import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const live=process.argv[2]==='live', url=live?'https://warx.org/':pathToFileURL('release/Warx-Harbor.html').href;
fs.mkdirSync('proof/dusk',{recursive:true});
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({hasTouch:true,viewport:{width:1280,height:820}}),errors=[];
 p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,100))});
 if(!live){await p.context().setOffline(true);p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')})}
 const snap=async name=>{await p.waitForTimeout(300);await p.screenshot({path:`proof/dusk/${live?'live':'owner'}-${name}.jpg`,quality:91})};
 await p.goto(url);await p.waitForSelector('.pin');await p.click('#cities');
 if(!live){
 const name='City of Lights',desc='East bank & west bank\n<river> to the north';
 await p.click('[data-modify=harbor]');assert.ok(await p.isVisible('#placeDescription'),'missing city description');
 await p.fill('#placeName',name);await p.fill('#placeDescription',desc);await snap('profile');await p.click('#saveCity');await p.reload();await p.waitForSelector('.pin');
 assert.equal(await p.textContent('#cityName'),name);await p.click('#cities');assert.equal(await p.textContent('[data-visit=harbor] .city-description'),desc);assert.equal(await p.locator('river').count(),0);
 const download=p.waitForEvent('download');await p.click('#exportAtlas');const file=await (await download).path();assert.equal(JSON.parse(fs.readFileSync(file)).cities[0].description,desc);
 await p.setViewportSize({width:360,height:810});await p.tap('[data-modify=narrows]');await p.fill('#placeName','Riverlands');await p.fill('#placeDescription','An orchard by the river.');await snap('profile-phone');await p.tap('#saveCity');assert.equal(await p.textContent('#cityName'),'Riverlands');await p.tap('#cities');
 }else assert.equal(await p.locator('[data-modify],#placeName,#placeDescription').count(),0);
 for(const width of [320,390,768,1440]){await p.setViewportSize({width,height:844});assert.ok(await p.evaluate(()=>{const a=document.querySelector('#atlas');return a.scrollWidth<=a.clientWidth+1&&getComputedStyle(a).borderRadius==='0px'&&[...a.querySelectorAll('[data-visit]')].every(el=>el.scrollWidth<=el.clientWidth+1 && el.querySelector('.city-description')?.textContent.length>0)}),'atlas '+width);if(width===390||width===1440)await snap('atlas-'+width)}
 await p.click('[data-visit=narrows]');await p.click('#help');assert.ok(await p.isVisible('#details .city-description'));assert.deepEqual(errors,[]);console.log('PASS profiles',live?'live':'offline');
}finally{await b.close()}
