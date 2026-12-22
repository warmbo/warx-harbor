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
 const proj=await p.evaluate(()=>{
   const w=harbor,{scene,cam,engine}=w;
   const V=scene.getEngine().constructor?null:null;
   const m=scene.getMeshByName('neighbor silhouettes');
   const c=m.getBoundingInfo().boundingBox.centerWorld;
   // project using view*projection
   const mat=cam.getViewMatrix().multiply(cam.getProjectionMatrix());
   const x=c.x,y=c.y,z=c.z;
   const wc=mat.m19*x+mat.m29*y+mat.m39*z+mat.m49||0;
   // Babylon Matrix is row-major: use Vector3.TransformCoordinates via getTransformMatrix?
   return {center:[c.x,c.y,c.z],camPos:cam.position.asArray(),renderW:engine.getRenderWidth(),renderH:engine.getRenderHeight(),cssW:engine.getRenderingCanvas().clientWidth,cssH:engine.getRenderingCanvas().clientHeight};
 });
 console.log(JSON.stringify(proj));
 await p.screenshot({path:out+'/neighbor-on.png'});
 await p.evaluate(()=>{const m=harbor.scene.getMeshByName('neighbor silhouettes');if(m)m.setEnabled(false);harbor.scene.render()});
 await p.waitForTimeout(200);await p.screenshot({path:out+'/neighbor-off.png'});
 console.log('done');
}finally{await b.close()}
