import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=9.45;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.waitForFunction(()=>Math.abs(harbor.env.hour-9.45)<.01);
 for(const [name,a] of [['rot0',.79],['rot180',.79+Math.PI],['rot90',.79+Math.PI/2],['rot270',.79-Math.PI/2]]){
  await p.evaluate(async a=>{const w=harbor;w.auto=false;Object.assign(w.goal,{a,b:1.02,r:17,x:0,z:0,h:.55});w.cam.target.set(0,.55,0);w.cam.alpha=a;w.cam.beta=1.02;w.cam.radius=17;
    for(let i=0;i<90;i++)await new Promise(r=>requestAnimationFrame(r));},a);
  await p.screenshot({path:`${out}/second-${name}.png`});console.log('shot',name);
 }
}finally{await b.close()}
