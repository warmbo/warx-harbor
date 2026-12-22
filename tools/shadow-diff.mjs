import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:760}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const setHour=async n=>{await p.click('#world');await p.click('[role=tab][data-section=world-1]');
  await p.locator('#climate-hour').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},n);await p.click('#close');
  await p.waitForFunction(n=>harbor.env.hour===n,n)};
 for(const hour of [13,15,10]){
  await setHour(hour);
  const r=await p.evaluate(async hour=>{
   const w=harbor,{engine,scene,cam}=w;engine.stopRenderLoop();const gl=engine._gl,W=engine.getRenderWidth(),H=engine.getRenderHeight();
   cam.target.set(0,.55,0);cam.radius=26;cam.alpha=.79;cam.beta=1.02;cam.getViewMatrix(true);
   const sea=scene.getMaterialByName('sea');
   const snap=()=>{scene.render();const d=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);return d};
   const ss=sea._floats.shadowStrength;
   const on=snap();sea.setFloat('shadowStrength',0);const off=snap();sea.setFloat('shadowStrength',ss);
   // diff: where water darkened by shadow (on darker than off)
   let n=0,sx=0,sy=0,x0=W,y0=H,x1=0,y1=0,peak=0;const vis=new Uint8Array(W*H*4);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;const d=(off[i]-on[i]+off[i+1]-on[i+1]+off[i+2]-on[i+2])/3;
    if(d>2){n++;sx+=x;sy+=y;x0=Math.min(x0,x);y0=Math.min(y0,H-1-y);x1=Math.max(x1,x);y1=Math.max(y1,H-1-y);peak=Math.max(peak,d);vis[i]=255;vis[i+1]=vis[i+2]=0;vis[i+3]=255;}}
   // draw vis to canvas for png
   const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');const img=ctx.createImageData(W,H);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;img.data[i]=vis[i];img.data[i+1]=vis[i+1];img.data[i+2]=vis[i+2];img.data[i+3]=255}
   ctx.putImageData(img,0,0);
   return {hour,n,centroid:n?[sx/n,sy/n]:null,bbox:[x0,y0,x1,y1],peak,vis:c.toDataURL('image/png').split(',')[1],W,H,ss,sun:sea._floats?.sunDir??null};
  },hour);
  fs.writeFileSync(`${out}/shadowmask-${hour}.png`,Buffer.from(r.vis,'base64'));delete r.vis;
  console.log(JSON.stringify(r));
 }
}finally{await b.close()}
