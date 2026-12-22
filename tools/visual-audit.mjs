import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:760}});p.setDefaultTimeout(20000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,130)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-130))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const setHour=async n=>{await p.click('#world');await p.click('[role=tab][data-section=world-1]');
  await p.locator('#climate-hour').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},n);await p.click('#close');
  await p.waitForFunction(n=>harbor.env.hour===n,n)};
 const shot=async(name,goal,hour)=>{
  await setHour(hour);
  await p.evaluate(async g=>{const w=harbor;Object.assign(w.goal,g);w.cam.target.set(g.x,g.h,g.z);w.cam.alpha=g.a;w.cam.beta=g.b;w.cam.radius=g.r;
   for(let i=0;i<80;i++)await new Promise(r=>requestAnimationFrame(r));},goal);
  await p.screenshot({path:out+'/'+name+'.png'});console.log('shot',name,hour);
 };
 await shot('v2-wide-noon',{x:0,z:0,h:.55,r:26,a:.79,b:1.02},12);
 await shot('v2-wide-morning',{x:0,z:0,h:.55,r:26,a:.79,b:1.02},7);
 await shot('v2-wide-evening',{x:0,z:0,h:.55,r:26,a:.79,b:1.02},18);
 await shot('v2-oblique-south',{x:0,z:-2,h:.3,r:15,a:-1.57,b:1.30},12);
 await shot('v2-oblique-south-18',{x:0,z:-2,h:.3,r:15,a:-1.57,b:1.30},18);
 await shot('v2-topdown',{x:0,z:0,h:0,r:20,a:.79,b:.35},12);
 console.log(JSON.stringify({errors:errors.slice(-5)}));
}finally{await b.close()}
