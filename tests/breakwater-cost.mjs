import fs from 'node:fs';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import {chromium} from 'playwright-core';import {createHash} from 'node:crypto';
const id=process.argv[2]||'after',out='proof/breakwater/',file=(id==='before'?out+'before-harbor-738388c12f3363/':'')+'release/Warx-Harbor.html';
fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
const p=await b.newPage({viewport:{width:1100,height:800},reducedMotion:'no-preference'}),errors=[];await p.context().setOffline(true);p.on('pageerror',e=>errors.push(e.message.slice(-130)));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external')});
await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>window.harbor?.scene.getFrameId()>25);await p.click('#world');await p.click('[data-section=world-1]');await p.locator('#climate-hour').evaluate(e=>{e.value=12;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#close');
const data=await p.evaluate(async()=>{
 const w=harbor,s=w.scene,gl=w.engine._gl,ext=gl.getExtension('WEBGL_debug_renderer_info'),renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
 let draws=0,tris=0,casts=0,mirrors=0,pass='',byPass={},cpu=0,rendered=0;
 for(const r of s.customRenderTargets){r.onBeforeRenderObservable.add(()=>{pass=r.name;if(pass.includes('shadow'))casts++;else mirrors++});r.onAfterRenderObservable.add(()=>pass='')}
 for(const method of ['drawElements','drawArrays']){const orig=gl[method];gl[method]=function(...a){draws++;const k=pass||'color',q=byPass[k]??={draws:0,tris:0};q.draws++;if(a[0]===gl.TRIANGLES){const n=a[method==='drawElements'?1:2]/3;tris+=n;q.tris+=n}return orig.apply(this,a)}}
 const render=s.render;s.render=function(...args){const t=performance.now();const r=render.apply(this,args);cpu+=performance.now()-t;rendered++;return r};
 const frame=()=>new Promise(r=>requestAnimationFrame(r)),rows=[];
 for(const [name,x,z,h,r,a,b,paused] of [['city',0,0,.55,17,.79,1.02,false],['quay',-1.6,-4.1,.12,2.7,-2.1,1.13,false],['paused',-1.6,-4.1,.12,2.7,-2.1,1.13,true]]){
 if(w.paused!==paused)w.toggle('pause');Object.assign(w.goal,{x,z,h,r,a,b});w.cam.target.set(x,h,z);w.cam.alpha=a;w.cam.beta=b;w.cam.radius=r;for(let i=0;i<45;i++)await frame();
 let last=await frame();const samples=[];draws=tris=casts=mirrors=cpu=rendered=0;byPass={};
 for(let i=0;i<120;i++){const t=await frame();samples.push(t-last);last=t}samples.sort((a,b)=>a-b);
 rows.push({name,draws:draws/120,tris:tris/120,casts,mirrors,byPass:structuredClone(byPass),rendered,ms:cpu/120,p50:samples[59],p95:samples[113],gl:gl.getError(),quality:w.env.quality,hour:w.env.hour,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]});
 }return {renderer,rows};
});assert.deepEqual(errors,[]);for(const row of data.rows){assert.ok(Math.abs(Object.values(row.byPass).reduce((n,v)=>n+v.draws,0)-row.draws*120)<.001);assert.ok(Math.abs(Object.values(row.byPass).reduce((n,v)=>n+v.tris,0)-row.tris*120)<.01)}assert.ok(data.rows.every(q=>!q.gl&&q.rendered>0&&q.draws>0));data.hash=createHash('sha256').update(fs.readFileSync(file)).digest('hex');data.browser=b.version();fs.writeFileSync(out+id+'-cost.json',JSON.stringify(data,null,2));console.log(JSON.stringify(data));}finally{await b.close()}
