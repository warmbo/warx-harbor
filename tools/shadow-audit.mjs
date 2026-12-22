import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:760}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const setHour=async n=>{await p.click('#world');await p.click('[role=tab][data-section=world-1]');
  await p.locator('#climate-hour').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},n);await p.click('#close');
  await p.waitForFunction(n=>harbor.env.hour===n,n)};
 for(const hour of [12,7,18]){
  await setHour(hour);
  await p.evaluate(async g=>{const w=harbor;Object.assign(w.goal,g);w.cam.target.set(g.x,g.h,g.z);w.cam.alpha=g.a;w.cam.beta=g.b;w.cam.radius=g.r;
   for(let i=0;i<80;i++)await new Promise(r=>requestAnimationFrame(r));},{x:0,z:0,h:.55,r:26,a:.79,b:1.02});
  // read water material shadowStrength, then zero it for shadowless frame
  const info=await p.evaluate(()=>{
   const w=harbor,sea=w.scene.getMaterialByName('sea'),surf=w.scene.getMaterialByName('facade');
   return {seaSS:sea._floats?.shadowStrength, surfSS:surf._floats?.shadowStrength, sun:sea._floats?.sunDir||null};
  });
  await p.screenshot({path:`${out}/shadow-on-${hour}.png`});
  await p.evaluate(()=>{const sea=harbor.scene.getMaterialByName('sea');sea.setFloat('shadowStrength',0);harbor.scene.render();});
  await p.waitForTimeout(120);
  await p.screenshot({path:`${out}/shadow-off-${hour}.png`});
  await p.evaluate(()=>{const sea=harbor.scene.getMaterialByName('sea');sea.setFloat('shadowStrength',0.75);});
  console.log('hour',hour,JSON.stringify(info));
 }
}finally{await b.close()}
