import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:760}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=13;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.evaluate(async g=>{const w=harbor;Object.assign(w.goal,g);w.cam.target.set(g.x,g.h,g.z);w.cam.alpha=g.a;w.cam.beta=g.b;w.cam.radius=g.r;
   for(let i=0;i<80;i++)await new Promise(r=>requestAnimationFrame(r));},{x:3.4,z:3.2,h:.1,r:6,a:.6,b:1.32});
 const r=await p.evaluate(async()=>{
   const w=harbor,{engine,scene,cam}=w;engine.stopRenderLoop();const gl=engine._gl,W=engine.getRenderWidth(),H=engine.getRenderHeight();
   const sea=scene.getMaterialByName('sea');
   const snap=()=>{scene.render();const d=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);return d};
   const ss=sea._floats.shadowStrength;const on=snap();sea.setFloat('shadowStrength',0);const off=snap();sea.setFloat('shadowStrength',ss);
   let n=0,sum=0,peak=0,darker=0,lighter=0;const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');const img=ctx.createImageData(W,H);
   for(let i=0;i<on.length;i+=4){const d=((off[i]+off[i+1]+off[i+2])-(on[i]+on[i+1]+on[i+2]))/3;if(Math.abs(d)>2){n++;sum+=d;peak=Math.max(peak,Math.abs(d));if(d>0)darker++;else lighter++;img.data[i]=255;img.data[i+2]=d>0?0:255;img.data[i+1]=0}img.data[i+3]=255}
   ctx.putImageData(img,0,0);const vis=c.toDataURL('image/png').split(',')[1];
   return {n,avg:sum/Math.max(1,n),peak,darker,lighter,W,H,vis,ss};
 });
 fs.writeFileSync(out+'/close-shadowmask.png',Buffer.from(r.vis,'base64'));delete r.vis;console.log(JSON.stringify(r));
}finally{await b.close()}
