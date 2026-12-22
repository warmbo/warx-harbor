import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(20000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-160))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const setHour=async n=>{await p.click('#world');await p.click('[role=tab][data-section=world-1]');
  await p.locator('#climate-hour').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},n);await p.click('#close');
  await p.waitForFunction(n=>Math.abs(harbor.env.hour-n)<.01,n)};
 await setHour(22);
 const info=await p.evaluate(()=>{const a=harbor.actors.find(x=>x.id==='A-01');const m=harbor.scene.getMeshByName('airship searchlight');return {pos:a.obj.position.asArray(),hasCone:!!m,enabled:m?.isEnabled(),scale:m?m.scaling.asArray():null}});
 console.log(JSON.stringify(info));
 await p.evaluate(async()=>{const w=harbor;w.auto=false;Object.assign(w.goal,{x:0,z:0,h:.55,r:19,a:.79,b:1.02});w.cam.target.set(0,.55,0);w.cam.alpha=.79;w.cam.beta=1.02;w.cam.radius=19;
   for(let i=0;i<90;i++)await new Promise(r=>requestAnimationFrame(r));});
 await p.screenshot({path:out+'/blimp-night.png'});
 await setHour(12);await p.waitForTimeout(400);await p.screenshot({path:out+'/blimp-day.png'});
 // close shot toward blimp position
 const bpos=await p.evaluate(()=>{const a=harbor.actors.find(x=>x.id==='A-01');return a.obj.position.asArray()});
 await p.evaluate(async bp=>{const w=harbor;w.auto=false;Object.assign(w.goal,{x:bp[0]*.5,z:bp[2]*.5,h:.5,r:12,a:Math.atan2(bp[0],bp[2])+Math.PI,b:1.25});w.cam.target.set(bp[0]*.5,.5,bp[2]*.5);w.cam.alpha=Math.atan2(bp[0],bp[2])+Math.PI;w.cam.beta=1.25;w.cam.radius=12;
   for(let i=0;i<60;i++)await new Promise(r=>requestAnimationFrame(r));},bpos);
 await p.screenshot({path:out+'/blimp-close.png'});
 console.log('errs',JSON.stringify(errs.slice(-4)));
}finally{await b.close()}
