import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(20000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,120)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-120))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=9.45;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.waitForFunction(()=>Math.abs(harbor.env.hour-9.45)<.01);
 const names=await p.evaluate(()=>harbor.scene.meshes.filter(m=>['distant city','distant land','neighbor silhouettes'].includes(m.name)).map(m=>m.name));
 console.log('horizon meshes:',JSON.stringify(names));
 await p.evaluate(async()=>{const w=harbor;w.auto=false;Object.assign(w.goal,{a:.79+Math.PI,b:1.02,r:17,x:0,z:0,h:.55});w.cam.target.set(0,.55,0);w.cam.alpha=.79+Math.PI;w.cam.beta=1.02;w.cam.radius=17;
   for(let i=0;i<90;i++)await new Promise(r=>requestAnimationFrame(r));});
 await p.screenshot({path:out+'/final-rot180.png'});
 const shot=async(name,t)=>{await p.evaluate(async t=>{const w=harbor;w.auto=false;Object.assign(w.goal,{x:t[0],z:t[1],h:.4,r:t[2],a:t[3],b:1.35});w.cam.target.set(t[0],.4,t[1]);w.cam.alpha=t[3];w.cam.beta=1.35;w.cam.radius=t[2];
   for(let i=0;i<70;i++)await new Promise(r=>requestAnimationFrame(r));},t);await p.screenshot({path:out+'/'+name+'.png'});console.log('shot',name)};
 await shot('final-distantcity',[20,0,16,Math.PI*0.5]);
 console.log(JSON.stringify({errors:errors.slice(-4)}));
}finally{await b.close()}
