import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=9.45;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.waitForFunction(()=>Math.abs(harbor.env.hour-9.45)<.01);
 const r=await p.evaluate(async()=>{
   const w=harbor,{scene,cam,engine}=w;w.auto=false;
   Object.assign(w.goal,{a:.79+Math.PI,b:1.02,r:17,x:0,z:0,h:.55});cam.target.set(0,.55,0);cam.alpha=.79+Math.PI;cam.beta=1.02;cam.radius=17;
   for(let i=0;i<60;i++)await new Promise(r=>requestAnimationFrame(r));
   cam.getViewMatrix(true);
   const m=scene.getMeshByName('neighbor silhouettes'),c=m.getBoundingInfo().boundingBox.centerWorld;
   const V=cam.position.constructor;
   const mat=cam.getViewMatrix().multiply(cam.getProjectionMatrix());
   const clip=V.TransformCoordinates(new V(c.x,c.y,c.z),mat);
   const W=engine.getRenderWidth(),H=engine.getRenderHeight();
   const sx=(clip.x*.5+.5)*W, sy=(1-(clip.y*.5+.5))*H;
   const dc=scene.getMeshByName('distant city').getBoundingInfo().boundingBox.centerWorld;
   return {sx,sy,W,H,cssW:engine.getRenderingCanvas().clientWidth,cssH:engine.getRenderingCanvas().clientHeight,
     dCityCenter:[dc.x,dc.y,dc.z],dc:scene.getMeshByName('distant city').getBoundingInfo().boundingBox};
 });
 console.log(JSON.stringify({sx:r.sx,sy:r.sy,W:r.W,H:r.H,cssW:r.cssW,cssH:r.cssH}));
}finally{await b.close()}
