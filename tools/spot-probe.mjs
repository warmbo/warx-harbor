import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(20000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-160))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const r=await p.evaluate(async()=>{
   const w=harbor,{engine,scene,cam}=w,gl=engine._gl;engine.stopRenderLoop();
   const W=engine.getRenderWidth(),H=engine.getRenderHeight();
   cam.target.set(0,.55,0);cam.alpha=.79;cam.beta=1.02;cam.radius=19;cam.getViewMatrix(true);
   const mm=scene.getMaterialByName('facade');
   const snap=()=>{scene.render();const d=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);return d};
   const a=snap();
   mm.setVector3('spotPos',{x:0,y:4,z:0}&&new (cam.position.constructor)(0,4,0));
   mm.setVector3('spotDir',new (cam.position.constructor)(0,-1,0));
   mm.setFloat('spotPower',1);
   const b2=snap();
   let n=0,peak=0;for(let i=0;i<a.length;i+=4){const d=(b2[i]-a[i]+b2[i+1]-a[i+1]+b2[i+2]-a[i+2])/3;if(d>3){n++;peak=Math.max(peak,d)}}
   return {n,peak,gl:gl.getError(),uniforms:Object.keys(mm._uniforms||{}).filter(k=>k.includes('spot')),errs:[]};
 });
 console.log(JSON.stringify(r),JSON.stringify(errs));
}finally{await b.close()}
