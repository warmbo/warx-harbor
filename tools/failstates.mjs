import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio']});
try{
 // 1) block harbor.js
 {
  const p=await b.newPage({viewport:{width:1000,height:700}});
  await p.route('**/harbor-*.js',r=>r.abort());
  await p.goto('https://warx.org/index.html',{waitUntil:'load'}).catch(()=>{});
  await p.waitForTimeout(12000);
  console.log('blocked-script:',JSON.stringify(await p.evaluate(()=>({load:document.querySelector('#load')?.textContent,hidden:document.querySelector('#load')?.hidden,hasHarbor:!!window.harbor}))));
  await p.close();
 }
 // 2) block pulse.json
 {
  const p=await b.newPage({viewport:{width:1000,height:700}});
  await p.route('**/pulse.json',r=>r.abort());
  await p.goto('https://warx.org/index.html',{waitUntil:'load'});
  await p.waitForTimeout(9000);
  console.log('blocked-pulse:',JSON.stringify(await p.evaluate(()=>({status:document.querySelector('#status span')?.textContent,title:document.querySelector('#status')?.title}))));
  await p.close();
 }
 // 3) no WebGL
 {
  const p=await b.newPage({viewport:{width:1000,height:700}});
  await p.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...a){if(/webgl/i.test(type))return null;return orig.call(this,type,...a)}});
  await p.goto('https://warx.org/index.html',{waitUntil:'load'});
  await p.waitForTimeout(6000);
  console.log('no-webgl:',JSON.stringify(await p.evaluate(()=>({load:document.querySelector('#load')?.textContent,hidden:document.querySelector('#load')?.hidden}))));
  await p.close();
 }
}finally{await b.close()}
