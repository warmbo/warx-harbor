import assert from 'node:assert/strict';
import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const out='proof/breakwater/lighting';fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1120,height:810}});p.setDefaultTimeout(12000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,120)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-135))});p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external')});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const hour=async n=>{await p.click('#world');await p.click('[role=tab][data-section=world-1]');await p.locator('#climate-hour').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},n);await p.click('#close');await p.waitForFunction(n=>harbor.env.hour===n,n)};
 await hour(12);
 const flight=await p.evaluate(async()=>{
  const w=harbor,a=w.actors.find(a=>a.id==='A-02'),smoke=w.scene.meshes.find(m=>m.name==='exhaust puff'),t=w.scene.customRenderTargets.find(t=>t.name==='directional shadow');
  const sample=()=>[...a.obj.position.asArray(),...smoke.position.asArray(),a.flight];
  const x=sample();await new Promise(r=>setTimeout(r,520));const y=sample();if(!w.paused)w.toggle('pause');w.plan();
  return {x,y,shadow:t?.renderList.length,pass:t?.renderList.includes(a.obj),beams:w.scene.meshes.filter(m=>m.name==='headlight shafts').length,gl:w.engine.webGLVersion};
 });console.log(flight,errors.slice(-3));assert.ok(flight.pass&&flight.beams&&flight.gl);assert.notDeepEqual(flight.x.slice(0,3),flight.y.slice(0,3));assert.notDeepEqual(flight.x.slice(3,6),flight.y.slice(3,6));assert.deepEqual(errors,[]);
 const result=await p.evaluate(async()=>{
  const w=harbor,{engine,scene,cam}=w,shadow=scene.customRenderTargets.find(t=>t.name==='directional shadow'),drone=w.actors.find(a=>a.id==='A-02').obj,car=w.actors.find(a=>a.id==='C-01').obj;
  engine.stopRenderLoop();const gl=engine._gl,W=engine.getRenderWidth(),H=engine.getRenderHeight(),canvas=engine.getRenderingCanvas();
  const snapshot=()=>{scene.render();const data=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,data);return data};
  const compare=(a,b)=>{let count=0,x=0,y=0,peak=0,soft=0;for(let i=0;i<a.length;i+=4){let d=(a[i]-b[i]+a[i+1]-b[i+1]+a[i+2]-b[i+2])/3;if(d>3){count++;x+=(i/4)%W;y+=H-1-Math.floor(i/4/W);peak=Math.max(d,peak);if(d<9)soft++}}return {count,x:x/count,y:y/count,peak,soft}};
  const frame=()=>canvas.toDataURL('image/png').split(',')[1];
  const camera=(x,z,h,r,beta,alpha=-Math.PI/2)=>{cam.target.set(x,h,z);cam.radius=r;cam.beta=beta;cam.alpha=alpha;cam.getViewMatrix(true);snapshot();snapshot()};
  const casters=[...shadow.renderList],without=casters.filter(m=>m!==drone&&!m.isDescendantOf(drone));
  camera(0,-2,0,2.9,.22);let positions=[];
  for(const x of [-.22,.22]){
    drone.position.set(x,1.54,-2+.35*1.54);drone.rotation.set(0,.35,0);drone.computeWorldMatrix(true);
    shadow.renderList=without;shadow.resetRefreshCounter();let base=snapshot();shadow.renderList=casters;shadow.resetRefreshCounter();let shaded=snapshot();positions.push(compare(base,shaded));
  }
  const street=frame();camera(.05,-1.75,.75,3.85,.78,-.9);const both=frame();
  if(!positions.every(p=>Number.isFinite(p.x))) throw Error("Missing shadow");
  return {positions,street,both,W,H,glerr:gl.getError()};
 });
 for(const k of ['street','both'])fs.writeFileSync(`${out}/${k}.png`,Buffer.from(result[k],'base64'));
 console.log('noon street differences',result.positions,result.W,result.H,result.glerr);
 assert.ok(result.positions.every(x=>x.count>60&&x.peak>7&&x.soft>0)&&result.positions[1].x>result.positions[0].x+30,'matched drone shadow did not move');assert.deepEqual(errors,[]);
 await p.reload();await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>24);await hour(22);
 const light=await p.evaluate(()=>{
  const w=harbor,{engine,scene,cam}=w;engine.stopRenderLoop();const m=scene.getMaterialByName('facade'),car=w.actors.find(a=>a.id==='C-01').obj,canvas=engine.getRenderingCanvas(),gl=engine._gl,W=engine.getRenderWidth(),H=engine.getRenderHeight();
  const snap=()=>{scene.render();const data=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,data);return data};
  const frame=()=>canvas.toDataURL('image/png').split(',')[1];
  const diff=(on,off)=>{let count=0,peak=0;for(let i=0;i<on.length;i+=4){const delta=on[i]-off[i];if(delta>5)count++;peak=Math.max(peak,delta)}return {count,peak}};
  cam.target.set(1,.11,-1.64);cam.alpha=-Math.PI/2+.35;cam.radius=1.82;cam.beta=.94;car.position.set(1,.015,-2.17);car.rotation.set(0,0,0);car.computeWorldMatrix(true);
  const shaft=car.getChildMeshes().find(m=>m.name==='headlight shafts');shaft.setEnabled(false);m.setFloat('headCount',0);snap();snap();const off=snap();
  m.setArray3('headPositions',[1,.06,-2.04,...Array(27).fill(0)]);m.setArray3('headDirections',[0,-.12,.993,...Array(27).fill(0)]);m.setFloat('headCount',1);const on=snap(),projected=diff(on,off);shaft.setEnabled(true);const fog=diff(snap(),on),night=frame();
  m.setFloat('time',0);const t0=snap();m.setFloat('time',47);const windows=diff(snap(),t0);
  // Isolate a front-facing wall from road and atmospheric scattering.
  shaft.setEnabled(false);car.position.set(1,.015,-1.83);car.rotation.y=Math.PI;
  cam.target.set(1,.095,-2.69);cam.alpha=Math.PI/2+.38;cam.beta=1.29;cam.radius=1.15;
  m.setArray3('headPositions',[1,.06,-1.96,...Array(27).fill(0)]);m.setArray3('headDirections',[0,-.12,-.993,...Array(27).fill(0)]);
  m.setFloat('headCount',0);snap();const base=snap();m.setFloat('headCount',1);const lit=snap();
  let wall=0;for(let y=Math.ceil(H*.53);y<Math.floor(.73*H);y++)for(let x=Math.floor(W*.23);x<Math.floor(W*.75);x++){const i=(y*W+x)*4;if(lit[i]-base[i]>5)wall++}
  const facade=frame();return {night,facade,wall,projected,fog,windows,error:gl.getError()};
 });
 fs.writeFileSync(`${out}/night.png`,Buffer.from(light.night,'base64'));delete light.night;fs.writeFileSync(`${out}/facade.png`,Buffer.from(light.facade,'base64'));delete light.facade;console.log('night',light);assert.ok(light.projected.count>200&&light.fog.count>15&&light.windows.count>50&&light.wall>100);assert.deepEqual(errors,[]);
 await p.reload();await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>20);
 await p.click('#world');await p.click('.climate-meadow');await p.waitForFunction(()=>harbor.env.theme==='meadow');
 assert.ok(await p.evaluate(()=>{const t=harbor.scene.customRenderTargets.find(t=>t.name==='directional shadow');return t.renderList.includes(harbor.actors.find(a=>a.id==='A-02').obj)&&!t.renderList.some(m=>m.isDisposed())}));assert.deepEqual(errors,[]);
 fs.writeFileSync(`${out}/acceptance.json`,JSON.stringify({flight,shadows:result.positions,light,errors},null,2));console.log('PASS WebGL rendering and rebuild');
}finally{await b.close()}
