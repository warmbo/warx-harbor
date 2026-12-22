import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:760}});p.setDefaultTimeout(30000);
 await p.goto('https://warx.org/index.html',{waitUntil:'load',timeout:30000});
 await p.waitForTimeout(7000);
 await p.screenshot({path:out+'/live-default.png'});
 console.log('live default shot taken');
}finally{await b.close()}
