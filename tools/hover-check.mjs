import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(20000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-160))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const pts=await p.evaluate(()=>{
   const w=harbor,rect=document.querySelector('#city').getBoundingClientRect();
   const tiles=w.map.tiles;
   const core=tiles.find(t=>t.id==='core');
   const ct=w.project(core.x+0.22,0.10,core.y+0.22);
   const e=w.edges.find(x=>x.road>2)||w.edges[0];
   const mid=e.curve(0.5); const ep=w.project(mid[0],mid[1],mid[2]);
   return {core:[core.x,core.y,core.name,core.service],coreScr:[rect.left+ct.x,rect.top+ct.y],
     edge:{a:e.a,b:e.b,road:e.road,dist:e.dist},edgeScr:[rect.left+ep.x,rect.top+ep.y]};
 });
 console.log(JSON.stringify(pts));
 await p.mouse.move(pts.coreScr[0],pts.coreScr[1]-8);await p.waitForTimeout(500);
 console.log('core tooltip:',JSON.stringify(await p.evaluate(()=>({hidden:document.querySelector('#tooltip').hidden,cls:document.querySelector('#tooltip').className,text:document.querySelector('#tooltip').innerText}))));
 await p.screenshot({path:out+'/hover-building.png'});
 await p.mouse.move(pts.edgeScr[0],pts.edgeScr[1]);await p.waitForTimeout(500);
 console.log('edge tooltip:',JSON.stringify(await p.evaluate(()=>({hidden:document.querySelector('#tooltip').hidden,cls:document.querySelector('#tooltip').className,text:document.querySelector('#tooltip').innerText}))));
 await p.screenshot({path:out+'/hover-connection.png'});
 console.log('errs',JSON.stringify(errs.slice(-4)));
}finally{await b.close()}
