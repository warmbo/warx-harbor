import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/lighting';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1120,height:810}});p.setDefaultTimeout(12000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,120)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-135))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=13;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 // street-level waterfront block view near (-1.6,-4.1) quay edge
 const street=await p.evaluate(async()=>{
  const w=harbor,{cam}=w;Object.assign(w.goal,{x:-1.6,z:-4.1,h:.35,r:4.2,a:-1.9,b:1.18});
  for(let i=0;i<90;i++)await new Promise(r=>requestAnimationFrame(r));
  return w.scene.meshes.filter(m=>['Breakwater coast','Dark sand shelf','Tidal basin'].includes(m.name)).map(m=>m.name);
 });
 const streetShot=await p.evaluate(()=>harbor.engine.getRenderingCanvas().toDataURL('image/png').split(',')[1]);
 fs.writeFileSync(out+'/block-street.png',Buffer.from(streetShot,'base64'));
 // walk mode near the shore
 const walk=await p.evaluate(async()=>{
  const w=harbor;w.enter('t93','desktop');
  for(let i=0;i<70;i++)await new Promise(r=>requestAnimationFrame(r));
  const c=w.scene.activeCamera;
  return {active:!!w.walk?.active,pos:c?c.position.asArray():null,gl:w.engine._gl.getError()};
 });
 const walkShot=await p.evaluate(()=>harbor.engine.getRenderingCanvas().toDataURL('image/png').split(',')[1]);
 fs.writeFileSync(out+'/block-walk.png',Buffer.from(walkShot,'base64'));
 console.log(JSON.stringify({streetMeshes:street,walk,errors:errors.slice(-4)}));
}finally{await b.close()}
