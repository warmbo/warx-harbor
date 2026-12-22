import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(25000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');await p.locator('#climate-hour').evaluate(e=>{e.value=22;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.waitForFunction(()=>Math.abs(harbor.env.hour-22)<.01);
 const bp=await p.evaluate(async()=>{const a=harbor.actors.find(x=>String(x.id)==='A-01'||x.plan?.index===0);const p=a?a.obj.position.asArray():[0,4,0];
   const t=[p[0]*.6,.6+p[1]*.5,p[2]*.6],r=13,al=Math.atan2(p[0]-t[0],p[2]-t[2])+Math.PI,be=1.15;
   const w=harbor;w.auto=false;Object.assign(w.goal,{x:t[0],z:t[2],h:t[1],r,a:al,b:be});w.cam.target.set(t[0],t[1],t[2]);w.cam.radius=r;w.cam.alpha=al;w.cam.beta=be;
   for(let i=0;i<70;i++)await new Promise(r=>requestAnimationFrame(r));return p});
 console.log('ship',JSON.stringify(bp));
 await p.screenshot({path:out+'/design-blimp-glow.png'});
}finally{await b.close()}
