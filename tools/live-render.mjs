import {chromium} from 'playwright-core';import fs from 'node:fs';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1120,height:760}});p.setDefaultTimeout(30000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,140)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-140))});
 await p.goto('https://warx.org/index.html',{waitUntil:'load',timeout:30000});
 await p.waitForTimeout(6000);
 // wait for canvas to have rendered non-uniform pixels
 let stats=await p.evaluate(()=>{const c=document.querySelector('canvas');if(!c)return null;const gl=c.getContext('webgl2')||c.getContext('webgl');return {w:c.width,h:c.height}});
 const shot=await p.evaluate(()=>{const c=document.querySelector('canvas');return c?c.toDataURL('image/png').split(',')[1]:null});
 // sample pixel variance via offscreen 2d copy
 const varr=await p.evaluate(()=>{const c=document.querySelector('canvas');const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const x=o.getContext('2d');x.drawImage(c,0,0);const d=x.getImageData(0,0,o.width,o.height).data;let mn=255,mx=0,sum=0;for(let i=0;i<d.length;i+=4){const l=(d[i]+d[i+1]+d[i+2])/3;mn=Math.min(mn,l);mx=Math.max(mx,l);sum+=l}return {min:mn,max:mx,mean:sum/(d.length/4),w:o.width,h:o.height}});
 if(shot)fs.writeFileSync('proof/breakwater/lighting/live.png',Buffer.from(shot,'base64'));
 console.log(JSON.stringify({canvas:stats,variance:varr,errors:errors.slice(-5)}));
}finally{await b.close()}
