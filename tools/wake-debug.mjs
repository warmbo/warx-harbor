import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(25000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 await p.waitForTimeout(800);
 const r=await p.evaluate(()=>{const m=harbor.scene.getMaterialByName('sea');const ships=harbor.actors.filter(a=>a.kind==='ship').map(a=>({id:a.id,w:+(a.wakeLevel||0).toFixed(2),x:+a.obj.position.x.toFixed(2),z:+a.obj.position.z.toFixed(2)}));
  return {floats:m&&m._floats?{wakeCount:m._floats.wakeCount}:null,v4:m&&m._vectors4Arrays?Object.keys(m._vectors4Arrays):null,
    wakeA:m&&m._vectors4Arrays&&m._vectors4Arrays.wakeA?Array.from(m._vectors4Arrays.wakeA).slice(0,16):null,ships,frame:harbor.scene.getFrameId()}});
 console.log(JSON.stringify(r));
}finally{await b.close()}
