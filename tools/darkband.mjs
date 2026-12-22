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
 await p.evaluate(async()=>{const w=harbor;w.auto=false;Object.assign(w.goal,{a:.79+Math.PI,b:1.02,r:17,x:0,z:0,h:.55});w.cam.target.set(0,.55,0);w.cam.alpha=.79+Math.PI;w.cam.beta=1.02;w.cam.radius=17;
   for(let i=0;i<90;i++)await new Promise(r=>requestAnimationFrame(r));});
 await p.screenshot({path:out+'/band-a-normal.png'});
 await p.evaluate(()=>{const s=harbor.scene;const sea=s.getMaterialByName('sea');window.__ss=sea._floats.shadowStrength;sea.setFloat('shadowStrength',0);s.render();});
 await p.waitForTimeout(200);await p.screenshot({path:out+'/band-b-noshadow.png'});
 await p.evaluate(()=>{const s=harbor.scene;const sea=s.getMaterialByName('sea');sea.setFloat('shadowStrength',window.__ss);
   const mirror=s.customRenderTargets.find(t=>t.name==='harbor reflection');window.__ml=[...mirror.renderList];mirror.renderList=[];mirror.resetRefreshCounter();s.render();});
 await p.waitForTimeout(200);await p.screenshot({path:out+'/band-c-norefl.png'});
 await p.evaluate(()=>{const s=harbor.scene;const mirror=s.customRenderTargets.find(t=>t.name==='harbor reflection');mirror.renderList=window.__ml;mirror.resetRefreshCounter();
   for(const n of ['distant city','distant land','neighbor silhouettes']){const m=s.getMeshByName(n);if(m)m.setEnabled(false)}s.render();});
 await p.waitForTimeout(200);await p.screenshot({path:out+'/band-d-nohorizon.png'});
 console.log('shots done');
}finally{await b.close()}
