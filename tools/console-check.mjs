import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{const p=await b.newPage({viewport:{width:800,height:600}});
 p.on('console',m=>console.log('CONSOLE',m.type(),m.text().slice(0,400)));p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,300)));
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForTimeout(1500);
}finally{await b.close()}
