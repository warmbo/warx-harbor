import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1200,height:760}});p.setDefaultTimeout(20000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,140)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-140))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const r=await p.evaluate(()=>({title:document.title,name:document.querySelector('#cityName')?.textContent,scope:document.querySelector('#cityScope')?.textContent,
   pins:[...document.querySelectorAll('#pins .pin')].slice(0,10).map(e=>e.title),
   cities:window.harbor?.map?.cities?.length??null,
   hasHarborCity:!!window.harbor?.map?.tiles?.find(t=>t.id==='beacon')}));
 console.log(JSON.stringify(r));console.log('errs',JSON.stringify(errs.slice(-3)));
}finally{await b.close()}
