import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 // blocked script
 {
  const ctx=await b.newContext({viewport:{width:1000,height:700}});const p=await ctx.newPage();
  await p.route('**/harbor-*/harbor.js',r=>r.abort());
  await p.goto('http://127.0.0.1:8123/index.html',{waitUntil:'load'}).catch(()=>{});
  await p.waitForTimeout(4000);
  console.log('blocked:',JSON.stringify(await p.evaluate(()=>({load:document.querySelector('#load')?.textContent,hidden:document.querySelector('#load')?.hidden}))));
  await ctx.close();
 }
 // normal
 {
  const ctx=await b.newContext({viewport:{width:1000,height:700}});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,120)));
  await p.goto('http://127.0.0.1:8123/index.html',{waitUntil:'load'});
  await p.waitForFunction(()=>window.__harborReady===true,{timeout:20000}).catch(()=>{});
  const r=await p.evaluate(()=>({ready:window.__harborReady,loadHidden:document.querySelector('#load')?.hidden,loadText:document.querySelector('#load')?.textContent}));
  await p.waitForTimeout(13500);
  const r2=await p.evaluate(()=>({loadHidden:document.querySelector('#load')?.hidden,loadText:document.querySelector('#load')?.textContent}));
  console.log('normal:',JSON.stringify({r,r2,errs}));
  await ctx.close();
 }
}finally{await b.close()}
