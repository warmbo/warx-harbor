import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import fs from 'node:fs';
const out='proof/breakwater/audit';
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(20000);
 await p.context().setOffline(true);await p.goto(pathToFileURL('release/Warx-Harbor.html').href);
 await p.waitForSelector('#load',{state:'hidden'});await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>30);
 const info=await p.evaluate(()=>{
   const s=harbor.scene,res={};
   for(const n of ['distant city','distant land','neighbor silhouettes']){
     const m=s.getMeshByName(n);if(!m){res[n]='missing';continue}
     const bb=m.getBoundingInfo().boundingBox;
     res[n]={min:bb.minimumWorld.asArray().map(v=>+v.toFixed(1)),max:bb.maximumWorld.asArray().map(v=>+v.toFixed(1)),verts:m.getTotalVertices()};
   }
   return res;
 });
 console.log(JSON.stringify(info));
}finally{await b.close()}
