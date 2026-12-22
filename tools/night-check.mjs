import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(25000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-160))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.click('#world');await p.click('[role=tab][data-section=world-1]');await p.locator('#climate-hour').evaluate(e=>{e.value=22;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
 await p.waitForFunction(()=>Math.abs(harbor.env.hour-22)<.01);
 const look=async(t,r,a,be)=>{await p.evaluate(async({t,r,a,be})=>{const w=harbor;w.auto=false;Object.assign(w.goal,{x:t[0],z:t[2],h:t[1],r,a,b:be});w.cam.target.set(t[0],t[1],t[2]);w.cam.radius=r;w.cam.alpha=a;w.cam.beta=be;for(let i=0;i<50;i++)await new Promise(r=>requestAnimationFrame(r));},{t,r,a,be})};
 await look([0,.6,0],17,.79,1.02);await p.screenshot({path:out+'/night-windows.png'});
 await look([1,2.2,1],6.5,2.4,1.22);await p.screenshot({path:out+'/night-windows-close.png'});
 // boat far out & scaling
 await p.evaluate(()=>{harbor.paused=true;const s=harbor.actors.filter(a=>a.kind==='ship');s[0].d=.86;s[3].d=.72;});
 await p.waitForTimeout(300);
 const st=await p.evaluate(()=>harbor.actors.filter(a=>a.kind==='ship').map(a=>({id:a.id,state:a.state,sc:+a.obj.scaling.x.toFixed(2),en:a.obj.isEnabled(),x:+a.obj.position.x.toFixed(1),z:+a.obj.position.z.toFixed(1),wake:+(a.wakeLevel||0).toFixed(2)})));
 console.log(JSON.stringify(st));
 console.log('errs',JSON.stringify(errs.slice(-3)));
}finally{await b.close()}
