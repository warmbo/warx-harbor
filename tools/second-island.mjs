import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:760}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=9.45;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.waitForFunction(()=>Math.abs(harbor.env.hour-9.45)<.01);
 await p.evaluate(async()=>{const w=harbor;Object.assign(w.goal,{a:.79,b:1.02,r:17,x:0,z:0,h:.55});w.cam.target.set(0,.55,0);w.cam.alpha=.79;w.cam.beta=1.02;w.cam.radius=17;
   for(let i=0;i<90;i++)await new Promise(r=>requestAnimationFrame(r));});
 await p.screenshot({path:out+'/second-normal.png'});
 // list horizon meshes + materials
 const info=await p.evaluate(()=>{
   const s=harbor.scene;
   const names=['distant city','distant land','neighbor silhouettes'];
   return names.map(n=>{const m=s.getMeshByName(n);return {n,exists:!!m,verts:m?m.getTotalVertices():0,enabled:m?m.isEnabled():null,mat:m?.material?.name}});
 });
 console.log(JSON.stringify(info));
 // hide horizon meshes
 await p.evaluate(()=>{for(const n of ['distant city','distant land','neighbor silhouettes']){const m=harbor.scene.getMeshByName(n);if(m)m.setEnabled(false)}harbor.scene.render();});
 await p.waitForTimeout(150);await p.screenshot({path:out+'/second-nohorizon.png'});
 // re-enable, then empty mirror reflection list
 await p.evaluate(()=>{for(const n of ['distant city','distant land','neighbor silhouettes']){const m=harbor.scene.getMeshByName(n);if(m)m.setEnabled(true)}
   const mirror=harbor.scene.customRenderTargets.find(t=>t.name==='harbor reflection');mirror.renderList=[];mirror.resetRefreshCounter();harbor.scene.render();});
 await p.waitForTimeout(150);await p.screenshot({path:out+'/second-norefl.png'});
 console.log('done');
}finally{await b.close()}
