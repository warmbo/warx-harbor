import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--disable-features=IsolateOrigins']});
try{
 const ctx=await b.newContext({viewport:{width:1000,height:700},serviceWorkers:'block'});
 const p=await ctx.newPage();
 await p.route('**/*harbor-*.js',r=>r.abort());
 await p.goto('https://warx.org/index.html',{waitUntil:'load'}).catch(()=>{});
 await p.waitForTimeout(14000);
 console.log('blocked-script:',JSON.stringify(await p.evaluate(()=>({load:document.querySelector('#load')?.textContent,hidden:document.querySelector('#load')?.hidden,scripts:[...document.scripts].map(s=>s.src)}))));
 await ctx.close();
}finally{await b.close()}
