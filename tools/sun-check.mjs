import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(20000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,140)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-140))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const setHour=async n=>{await p.click('#world');await p.click('[role=tab][data-section=world-1]');
  await p.locator('#climate-hour').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},n);await p.click('#close');
  await p.waitForFunction(n=>Math.abs(harbor.env.hour-n)<.01,n)};
 const shot=async(name,goal)=>{await p.evaluate(async g=>{const w=harbor;w.auto=false;Object.assign(w.goal,{x:g.x,z:g.z,h:g.h,r:g.r,a:g.a,b:g.b});w.cam.target.set(g.x,g.h,g.z);w.cam.alpha=g.a;w.cam.beta=g.b;w.cam.radius=g.r;
   for(let i=0;i<80;i++)await new Promise(r=>requestAnimationFrame(r));},goal);await p.screenshot({path:out+'/'+name+'.png'});console.log('shot',name)};
 await setHour(17.2); await shot('v2-sunset-low',{x:0,z:0,h:1.1,r:22,a:0.05,b:1.50});
 await setHour(7.4); await shot('v2-morning-low',{x:0,z:0,h:1.1,r:22,a:Math.PI-0.05,b:1.50});
 
 console.log(JSON.stringify({errs}));
}finally{await b.close()}
