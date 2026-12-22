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
   const mirror=scene.customRenderTargets.find(t=>t.name==='harbor reflection');
   const snap=()=>{scene.render();const d=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);return d};
   const on=snap();
   const c=mirror.clearColor;
   c.r=1;c.g=1;c.b=1;c.a=1;mirror.resetRefreshCounter();const white=snap();c.r=c.g=c.b=0;mirror.resetRefreshCounter();scene.render();
   let n=0,sum=0,peak=0;const vis=document.createElement('canvas');vis.width=W;vis.height=H;const ctx=vis.getContext('2d');const img=ctx.createImageData(W,H);
   for(let i=0;i<on.length;i+=4){const d=((white[i]+white[i+1]+white[i+2])-(on[i]+on[i+1]+on[i+2]))/3;if(Math.abs(d)>2){n++;sum+=Math.abs(d);peak=Math.max(peak,Math.abs(d));img.data[i]=Math.min(255,Math.abs(d)*3);img.data[i+1]=img.data[i+2]=0}img.data[i+3]=255}
   ctx.putImageData(img,0,0);
   return {n,avg:sum/Math.max(1,n),peak,W,H,vis:vis.toDataURL('image/png').split(',')[1]};
 });
 fs.writeFileSync(out+'/close-reflmask.png',Buffer.from(r.vis,'base64'));delete r.vis;console.log(JSON.stringify(r));
}finally{await b.close()}
