import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(25000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-160))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');await p.locator('#climate-hour').evaluate(e=>{e.value=14;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.waitForFunction(()=>Math.abs(harbor.env.hour-14)<.01);
 await p.waitForTimeout(500);
 const info=await p.evaluate(()=>({cars:harbor.actors.filter(a=>a.kind==='car').map(a=>a.vtype||'car'),drones:harbor.actors.filter(a=>a.kind==='drone').map(a=>({id:a.id,pos:a.obj.position.asArray().map(v=>+v.toFixed(2)),en:a.obj.isEnabled()}))}));
 console.log(JSON.stringify(info));
 const look=async(t,r,a,be)=>{await p.evaluate(async({t,r,a,be})=>{const w=harbor;w.auto=false;Object.assign(w.goal,{x:t[0],z:t[2],h:t[1],r,a,b:be});w.cam.target.set(t[0],t[1],t[2]);w.cam.radius=r;w.cam.alpha=a;w.cam.beta=be;for(let i=0;i<50;i++)await new Promise(r=>requestAnimationFrame(r));},{t,r,a,be})};
 await look([0,.5,0],16,.79,1.1);await p.screenshot({path:out+'/fleet-default.png'});
 // close on a drone mid flight
 const d=info.drones[0];if(d){await p.evaluate(()=>{harbor.paused=true;});
  await p.evaluate(async dp=>{const w=harbor;const t=[dp[0],dp[1],dp[2]];Object.assign(w.goal,{x:t[0],z:t[2],h:t[1],r:4,a:2.2,b:1.2});w.cam.target.set(t[0],t[1],t[2]);w.cam.radius=4;w.cam.alpha=2.2;w.cam.beta=1.2;for(let i=0;i<30;i++)await new Promise(r=>requestAnimationFrame(r));},d.pos);
  await p.screenshot({path:out+'/fleet-drone.png'});}
 // close on a bus/car on a road
 await look([-3.9,.2,2],3.6,1.9,1.25);await p.screenshot({path:out+'/fleet-road.png'});
 console.log('errs',JSON.stringify(errs.slice(-3)));
}finally{await b.close()}
