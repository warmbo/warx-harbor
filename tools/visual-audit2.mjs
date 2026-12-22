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
 const shot=async(name,goal)=>{await p.evaluate(async g=>{const w=harbor;Object.assign(w.goal,g);w.cam.target.set(g.x,g.h,g.z);w.cam.alpha=g.a;w.cam.beta=g.b;w.cam.radius=g.r;
   for(let i=0;i<80;i++)await new Promise(r=>requestAnimationFrame(r));},goal);await p.screenshot({path:out+'/'+name+'.png'});console.log('shot',name)};
 await setHour(22);await shot('night-wide',{x:0,z:0,h:.55,r:26,a:.79,b:1.02});
 await setHour(6);await shot('dawn-wide',{x:0,z:0,h:.55,r:26,a:.79,b:1.02});
 await setHour(13);await shot('shore-close',{x:-1.8,z:-4.4,h:.1,r:6,a:-2.4,b:1.32});
 await shot('shore-close2',{x:3.4,z:3.2,h:.1,r:6,a:.6,b:1.32});
 // meadow theme
 await p.click('#world');await p.click('.climate-meadow');await p.waitForFunction(()=>harbor.env.theme==='meadow');await p.click('#close');
 await shot('meadow-wide',{x:0,z:0,h:.55,r:26,a:.79,b:1.02});
 console.log(JSON.stringify({errors:errors.slice(-5)}));
}finally{await b.close()}
