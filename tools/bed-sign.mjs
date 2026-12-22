import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:760}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=12;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 const r=await p.evaluate(async()=>{
   const w=harbor,{engine,scene,cam}=w;engine.stopRenderLoop();const gl=engine._gl,W=engine.getRenderWidth(),H=engine.getRenderHeight();
   cam.target.set(0,.55,0);cam.radius=26;cam.alpha=.79;cam.beta=1.02;cam.getViewMatrix(true);
   const bed=scene.getMeshByName('Dark sand shelf'),sea=scene.getMaterialByName('sea');
   const snap=()=>{scene.render();const d=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);return d};
   const on=snap();bed.setEnabled(false);const off=snap();bed.setEnabled(true);
   let darker=0,lighter=0,sum=0;
   for(let i=0;i<on.length;i+=4){const d=((off[i]+off[i+1]+off[i+2])-(on[i]+on[i+1]+on[i+2]))/3;if(d>2){darker++;sum+=d}else if(d<-2)lighter++}
   const frame=()=>{scene.render();return engine.getRenderingCanvas().toDataURL('image/png').split(',')[1]};
   bed.setEnabled(true);const withBed=frame();bed.setEnabled(false);const noBed=frame();bed.setEnabled(true);
   // sample what the water alpha is: read transmission indirectly not possible; return material floats
   return {darker,lighter,avg:sum/Math.max(1,darker),withBed,noBed,W,H,
     sandAlpha:scene.getMaterialByName('sand')?.needAlphaBlending?.(), waterAlpha:sea.needAlphaBlending?.()};
 });
 fs.writeFileSync(out+'/bed-on.png',Buffer.from(r.withBed,'base64'));fs.writeFileSync(out+'/bed-off.png',Buffer.from(r.noBed,'base64'));
 delete r.withBed;delete r.noBed;console.log(JSON.stringify(r));
}finally{await b.close()}
