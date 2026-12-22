import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(25000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-160))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');await p.locator('#climate-hour').evaluate(e=>{e.value=15;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.waitForFunction(()=>Math.abs(harbor.env.hour-15)<.01);
 await p.evaluate(()=>{harbor.paused=true;const s=harbor.actors.filter(a=>a.kind==='ship');s[0].d=.80;s[1].d=.20;s[2].d=.83;s[3].d=.19;});
 await p.waitForTimeout(400);
 const info=await p.evaluate(()=>harbor.actors.filter(a=>a.kind==='ship').map(a=>({id:a.id,x:+a.obj.position.x.toFixed(2),z:+a.obj.position.z.toFixed(2),dx:+(a.wakeDir||[0,1])[0].toFixed(2),dz:+(a.wakeDir||[0,1])[1].toFixed(2),wake:+(a.wakeLevel||0).toFixed(2),state:a.state})));
 console.log('ships',JSON.stringify(info));
 for(const s of info){
   if(s.wake<.2)continue;
   const tx=s.x+s.dx*0.8, tz=s.z+s.dz*0.8, al=Math.atan2(-s.dz,-s.dx);
   await p.evaluate(async({tx,tz,al})=>{const w=harbor;w.auto=false;Object.assign(w.goal,{x:tx,z:tz,h:.05,r:8.5,a:al,b:1.12});w.cam.target.set(tx,.05,tz);w.cam.radius=8.5;w.cam.alpha=al;w.cam.beta=1.12;for(let i=0;i<40;i++)await new Promise(r=>requestAnimationFrame(r));},{tx,tz,al});
   await p.screenshot({path:`${out}/wake-${s.id}.png`});
   await p.evaluate(async({tx,tz,al,dx,dz})=>{const w=harbor;const t2x=tx-dx*0.6,t2z=tz-dz*0.6;Object.assign(w.goal,{x:t2x,z:t2z,h:.05,r:11,a:al+1.57,b:.35});w.cam.target.set(t2x,.05,t2z);w.cam.radius=11;w.cam.alpha=al+1.57;w.cam.beta=.35;for(let i=0;i<30;i++)await new Promise(r=>requestAnimationFrame(r));},{tx,tz,al,dx:s.dx,dz:s.dz});
   await p.screenshot({path:`${out}/wake-${s.id}-top.png`});
   await p.evaluate(async({tx,tz,al})=>{const w=harbor;Object.assign(w.goal,{x:tx,z:tz,h:.05,r:7,a:al+.95,b:1.22});w.cam.target.set(tx,.05,tz);w.cam.radius=7;w.cam.alpha=al+.95;w.cam.beta=1.22;for(let i=0;i<30;i++)await new Promise(r=>requestAnimationFrame(r));},{tx,tz,al});
   await p.screenshot({path:`${out}/wake-${s.id}-side.png`});
 }
 const s=info.find(x=>x.wake>.9);if(s){const tx=s.x+s.dx*0.8,tz=s.z+s.dz*0.8,al=Math.atan2(-s.dz,-s.dx);await p.evaluate(async({tx,tz,al})=>{const w=harbor;w.cam.target.set(tx,.05,tz);w.cam.radius=6.5;w.cam.alpha=al+.5;w.cam.beta=1.48;for(let i=0;i<30;i++)await new Promise(r=>requestAnimationFrame(r));},{tx,tz,al});await p.screenshot({path:out+'/wake-low.png'});}
 console.log('errs',JSON.stringify(errs.slice(-4)));
}finally{await b.close()}
