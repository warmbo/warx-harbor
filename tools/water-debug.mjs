import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1120,height:810}});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=12;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 const r=await p.evaluate(async()=>{
  const w=harbor,{engine,scene,cam}=w;engine.stopRenderLoop();const gl=engine._gl,W=engine.getRenderWidth(),H=engine.getRenderHeight();
  const snap=()=>{scene.render();const d=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);return d};
  const shadow=scene.customRenderTargets.find(t=>t.name==='directional shadow');
  const drone=w.actors.find(a=>a.id==='A-02').obj;
  const mat=scene.getMaterialByName('sea');
  cam.target.set(-3.5,.02,-3.5);cam.radius=3.1;cam.beta=.55;cam.alpha=-Math.PI/2;cam.getViewMatrix(true);
  drone.position.set(-3.5,1.7,-3.5);drone.computeWorldMatrix(true);
  const all=[...shadow.renderList];const no=all.filter(m=>m!==drone&&!m.isDescendantOf(drone));
  shadow.renderList=no;shadow.resetRefreshCounter();const base=snap();
  shadow.renderList=all;shadow.resetRefreshCounter();const sh=snap();
  let cx=0,cy=0,n=0,peak=0;
  for(let py=0;py<H;py++)for(let px=0;px<W;px++){const i=(py*W+px)*4;const d=(base[i]-sh[i]+base[i+1]-sh[i+1]+base[i+2]-sh[i+2])/3;if(d>3){n++;cx+=px;cy+=H-1-py;peak=Math.max(peak,d)}}
  return {shadowStrength:mat?._floats?.shadowStrength??mat?._uniforms?.shadowStrength??null,
   inList:shadow.renderList.includes(drone),listLen:all.length,n,peak,centroid:n?[cx/n,cy/n]:null,W,H,
   dronePos:drone.position.asArray(),shadowRTSize:shadow.getSize?.()};
 });
 console.log(JSON.stringify(r));
}finally{await b.close()}
