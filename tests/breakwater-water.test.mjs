import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
const out='proof/breakwater/lighting';fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1120,height:810}});p.setDefaultTimeout(12000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,120)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-135))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=12;e.dispatchEvent(new Event('input',{bubbles:true}))});
 await p.click('#close');
 const result=await p.evaluate(async()=>{
  const w=harbor,{engine,scene,cam}=w;engine.stopRenderLoop();
  const gl=engine._gl,W=engine.getRenderWidth(),H=engine.getRenderHeight();
  const snap=()=>{scene.render();const d=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);return d};
  const frame=()=>engine.getRenderingCanvas().toDataURL('image/png').split(',')[1];
  const shadow=scene.customRenderTargets.find(t=>t.name==='directional shadow');
  const drone=w.actors.find(a=>a.id==='A-02').obj;
  const bed=scene.getMeshByName('Dark sand shelf'),water=scene.getMeshByName('Tidal basin');
  // camera over open water west of the island near (-4.55,-2), looking down-ish at the surface
  cam.target.set(-4.55,.02,-2);cam.radius=3.1;cam.beta=.55;cam.alpha=-Math.PI/2;cam.getViewMatrix(true);
  // water shadow: drone above water casts onto surface
  drone.position.set(-4.55,1.7,-2);drone.computeWorldMatrix(true);
  const all=[...shadow.renderList];
  const noDrone=all.filter(m=>m!==drone&&!m.isDescendantOf(drone));
  shadow.renderList=noDrone;shadow.resetRefreshCounter();const base=snap();
  shadow.renderList=all;shadow.resetRefreshCounter();const shaded=snap();
  // measure delta restricted to lower-center water region
  let count=0,peak=0,x=0,y=0;
  for(let py=0;py<H;py++)for(let px=0;px<W;px++){
   const i=(py*W+px)*4;const d=(base[i]-shaded[i]+base[i+1]-shaded[i+1]+base[i+2]-shaded[i+2])/3;
   if(d>3){count++;peak=Math.max(peak,d);x+=px;y+=H-1-py}
  }
  const shadowDelta={count,peak,centroid:count?[x/count,y/count]:null};
  // seafloor visibility: bed on vs off through transmission alpha
  bed.setEnabled(false);shadow.resetRefreshCounter();const noBed=snap();
  bed.setEnabled(true);shadow.resetRefreshCounter();const withBed=snap();
  let bedDelta=0,bedPeak=0;
  for(let py=Math.floor(H*.45);py<Math.floor(H*.82);py++)for(let px=Math.floor(W*.3);px<Math.floor(W*.7);px++){
   const i=(py*W+px)*4;const d=Math.abs(withBed[i]-noBed[i])+Math.abs(withBed[i+1]-noBed[i+1])+Math.abs(withBed[i+2]-noBed[i+2]);
   if(d>4)bedDelta++;bedPeak=Math.max(bedPeak,d);
  }
  const seafloor={visiblePixels:bedDelta,peak:bedPeak};
  const surface=frame();
  return {shadowDelta,seafloor,surface,W,H,glerr:gl.getError(),
    waterAlpha:water.material?._alpha!==undefined?water.material._alpha:null,
    transmissionUsed:!!scene.getMaterialByName('sea')};
 });
 fs.writeFileSync(out+'/water.png',Buffer.from(result.surface,'base64'));
 console.log(JSON.stringify({shadowDelta:result.shadowDelta,seafloor:result.seafloor,glerr:result.glerr,W:result.W}));
 assert.ok(result.shadowDelta.count>4000&&result.shadowDelta.peak>20,'water received no shadow from drone');
 assert.ok(result.seafloor.visiblePixels>200,'seafloor not visible through water');
 assert.equal(result.glerr,0);assert.deepEqual(errors,[]);
 console.log('PASS water shadow + seafloor');
}finally{await b.close()}
