import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(25000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,140)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-140))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 console.log('keys',JSON.stringify(await p.evaluate(()=>Object.keys(window.harbor))));
 await p.screenshot({path:out+'/design-default.png'});
 const look=async(t,r,a,be)=>{await p.evaluate(async({t,r,a,be})=>{const w=harbor;w.auto=false;Object.assign(w.goal,{x:t[0],z:t[2],h:t[1],r,a,b:be});w.cam.target.set(t[0],t[1],t[2]);w.cam.radius=r;w.cam.alpha=a;w.cam.beta=be;for(let i=0;i<70;i++)await new Promise(r=>requestAnimationFrame(r));},{t,r,a,be})};
 await look([-11,.4,0],15,1.95,1.14);await p.screenshot({path:out+'/design-bridge-west.png'});
 await look([11,.4,0],15,1.19,1.14);await p.screenshot({path:out+'/design-bridge-east.png'});
 const setHour=async n=>{await p.click('#world');await p.click('[role=tab][data-section=world-1]');await p.locator('#climate-hour').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},n);await p.click('#close');await p.waitForFunction(n=>Math.abs(harbor.env.hour-n)<.01,n)};
 await setHour(22);
 await look([0,.5,0],19,.79,1.02);await p.screenshot({path:out+'/design-night.png'});
 const bp=await p.evaluate(()=>harbor.actors?harbor.actors[0].obj.position.asArray():null);
 console.log('blimp',JSON.stringify(bp));
 if(bp){await look([bp[0]*.55,.4,bp[2]*.55],13,Math.atan2(bp[0]-bp[0]*.55,bp[2]-bp[2]*.55),1.18);await p.screenshot({path:out+'/design-blimp-night.png'})}
 console.log('errs',JSON.stringify(errs.slice(-4)));
}finally{await b.close()}
