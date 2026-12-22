import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(25000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(-160))});
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const edit=await p.locator('#edit').evaluate(e=>({text:e.textContent.trim(),visible:!!(e.offsetWidth&&e.offsetHeight),title:e.title}));
 console.log('edit button',JSON.stringify(edit));
 await p.screenshot({path:out+'/admin-button.png'});
 await p.click('#edit');await p.waitForTimeout(600);
 const after=await p.evaluate(()=>({dialogOpen:!!document.querySelector('dialog[open]'),body:document.body.innerText.slice(0,180)}));
 console.log('after click',JSON.stringify(after));
 await p.screenshot({path:out+'/admin-button-open.png'});
 console.log('errs',JSON.stringify(errs.slice(-3)));
}finally{await b.close()}
