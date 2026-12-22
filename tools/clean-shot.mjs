import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:760}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');
 await p.locator('#climate-hour').evaluate(e=>{e.value=12;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.evaluate(async g=>{const w=harbor;Object.assign(w.goal,g);w.cam.target.set(g.x,g.h,g.z);w.cam.alpha=g.a;w.cam.beta=g.b;w.cam.radius=g.r;
   for(let i=0;i<80;i++)await new Promise(r=>requestAnimationFrame(r));},{x:0,z:0,h:.55,r:26,a:.79,b:1.02});
 const shot=await p.evaluate(()=>{const w=harbor;w.engine.stopRenderLoop();w.scene.render();return w.engine.getRenderingCanvas().toDataURL('image/png').split(',')[1]});
 fs.writeFileSync(out+'/v2-wide-clean.png',Buffer.from(shot,'base64'));console.log('saved clean');
}finally{await b.close()}
