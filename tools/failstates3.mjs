import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio']});
try{
 const ctx=await b.newContext({viewport:{width:1000,height:700}});
 const p=await ctx.newPage();
 await p.route('**/harbor-*/harbor.js',r=>r.abort());
 await p.goto('https://warx.org/index.html',{waitUntil:'load'}).catch(()=>{});
 await p.waitForTimeout(4000);
 console.log('blocked-script:',JSON.stringify(await p.evaluate(()=>({load:document.querySelector('#load')?.textContent,hidden:document.querySelector('#load')?.hidden,scripts:[...document.scripts].map(s=>s.getAttribute('src'))}))));
 await ctx.close();
 const ctx2=await b.newContext({viewport:{width:1000,height:700}});const p2=await ctx2.newPage();
 await p2.route('**/pulse.json',r=>r.abort());
 await p2.goto('https://warx.org/index.html',{waitUntil:'load'});
 await p2.waitForTimeout(8500);
 console.log('blocked-pulse:',JSON.stringify(await p2.evaluate(()=>({status:document.querySelector('#status span')?.textContent}))));
 await ctx2.close();
}finally{await b.close()}
