import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1120,height:810}});p.setDefaultTimeout(30000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-160))});
 const resp=await p.goto('https://warx.org/index.html',{waitUntil:'load',timeout:30000});
 let ok=false;
 try{await p.waitForFunction(()=>window.harbor&&window.harbor.scene&&window.harbor.scene.getFrameId()>20,{timeout:30000});ok=true}catch(e){}
 const r=await p.evaluate(()=>{
  const w=window.harbor;
  return {hasHarbor:!!w,frame:w?.scene?.getFrameId?.(),loadHidden:document.querySelector('#load')?.hidden??document.querySelector('#load')?.classList?.contains('hidden'),
   meshes:w?.scene?.meshes?.filter(m=>['Breakwater coast','Dark sand shelf','Tidal basin'].includes(m.name)).map(m=>m.name)??[],
   gl:w?.engine?._gl?.getError?.(),bundleScripts:[...document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src'))};
 });
 console.log(JSON.stringify({status:resp.status(),ok,...r,errors:errors.slice(-6)}));
}finally{await b.close()}
