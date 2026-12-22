import {Texture} from '@babylonjs/core/Materials/Textures/texture.js';
import {address} from './map.mjs';
import {level,lotBatch,stops} from './strata.mjs';

// The online editions share the public, versioned art file. No draft or external paths.
async function packData(signal){
 const local=document.getElementById('detailPack');
 if(local)return JSON.parse(local.textContent);
 const css=document.querySelector('link[rel=stylesheet]');
 const url=new URL('strata.json',css.href);
 if(url.origin!==location.origin||!/^\/harbor-[a-f0-9]{14}\/strata\.json$/.test(url.pathname))throw Error('Unexpected asset root');
 const res=await fetch(url,{signal,credentials:'omit',redirect:'error'});
 if(!res.ok)throw Error('Missing artwork');
 return res.json();
}
function loadTexture(scene,src,owned){
 return new Promise((resolve,reject)=>{
  if(typeof src!=='string'||src.length>1800000)throw Error('Invalid texture');
  const t=new Texture('data:image/webp;base64,'+src,scene,false,false,Texture.TRILINEAR_SAMPLINGMODE,
   ()=>{const {width,height}=t.getSize();if(width===2048&&height===2048)resolve(t);else reject(Error('Wrong image dimensions'))},()=>reject(Error('Texture decode failed')));
  t.anisotropicFilteringLevel=4;owned.push(t);
 });
}
export function detailTour({scene,mat,tex,cam,canvas,goal,ui,map,environment:baseEnv,invalidate,suspend,resume}){
 const panel=document.createElement('section');panel.id='study';panel.hidden=true;panel.setAttribute('aria-label','Tile detail tour');
 panel.innerHTML=`<div class="study-title"><div><small id="studyStep">Detail tour</small><strong id="studyLot" aria-live="polite">Loading artwork…</strong></div><button id="studyExit" title="Return to map">Exit</button></div>
 <div class="study-dock"><div class="study-nav"><button id="studyPrev" aria-label="Previous tile">←</button><button id="studyNext" aria-label="Next tile">Next →</button></div>
 <div class="study-switch"><button id="studyBase" aria-pressed="false">Original</button><button id="studyDetail" aria-pressed="true">Detailed</button></div>
 <select id="studyLight" aria-label="Preview lighting"><option value="day">Day</option><option value="night">Night</option><option value="world">City time</option></select>
 <button id="studyReset" title="Reset camera">Reframe</button></div>`;
 canvas.parentElement.append(panel);
 const $=id=>panel.querySelector('#study'+id);
 let session=null,cache=null;
 function show(s){
  for(const row of s.rows){
   const d=Math.hypot(cam.position.x-row.stop.pose.x,cam.position.z-row.stop.pose.z,cam.position.y);
   // Portrait framing can back the selected lot past the normal near threshold.
   const focused=row===s.rows[s.index] && cam.radius<=s.fit*1.05 && d<=s.fit*1.15+.1;
   const current=focused?0:level(d,row.lod);if(row.lod===current&&row.visible===s.detailed)continue;
   row.lod=current;row.visible=s.detailed;
   for(let j=0;j<2;j++)row.meshes[j].setEnabled(s.detailed&&row.lod===j);
  }
 }
 function compare(enabled){
  const s=session;if(!s?.ready)return;
  // The meadow's secondary batch holds flower heads and stems inside the trial footprint.
  // Keep its distance controller intact; restore visibility for Original and on every exit.
  if(s.garden)s.garden.isVisible=!enabled&&s.wasVisible;
  s.detailed=enabled;$('Base').setAttribute('aria-pressed',String(!enabled));$('Detail').setAttribute('aria-pressed',String(enabled));
  show(s);mat.shadow.resetRefreshCounter();mat.mirror.resetRefreshCounter();
 }
 function align(pose){
  Object.assign(goal,pose);cam.target.set(pose.x,pose.h,pose.z);cam.alpha=pose.a;cam.beta=pose.b;cam.radius=pose.r;
  cam.getViewMatrix(true);mat.mirror.resetRefreshCounter();
 }
 // Solve perspective fit against prop vertices, not the full lot or ground plane.
 function fittedRadius(row){
  const {stop,meshes}=row,pose=stop.pose,m=meshes[0];
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  const tan=Math.tan(cam.fov*.5),xSlope=tan*w/h*.90;
  const top=panel.querySelector('.study-title').getBoundingClientRect().bottom-canvas.getBoundingClientRect().top;
  const foot=h-(panel.querySelector('.study-dock').getBoundingClientRect().top-canvas.getBoundingClientRect().top);
  const yTop=tan*Math.max(.32,1-2*(top+12)/h),yBottom=tan*Math.max(.32,1-2*(foot+15)/h);
  const c=Math.cos(stop.a),s=Math.sin(stop.a),e=Math.sin(stop.b),f=Math.cos(stop.b);
  const v=m.getVerticesData('position'),k=m.getVerticesData('color');let radius=pose.r;
  for(let j=0;j<v.length;j+=3){
   if(k[j/3*4+3]!==17)continue;
   const x=v[j]-stop.target[0],y=v[j+1]-pose.h,z=v[j+2]-stop.target[2];
   const radial=c*x+s*z,depth=radial*e+f*y,up=y*e-radial*f;
   radius=Math.max(radius,depth+Math.abs(x*s-z*c)/xSlope,depth+Math.abs(up)/(up>0?yTop:yBottom));
  }
  return radius;
 }
 function next(delta){
  const s=session;if(!s?.ready)return;
  s.index=(s.index+delta+s.rows.length)%s.rows.length;
  const stop=s.rows[s.index].stop;
  $('Step').textContent=`Detail tour  /  ${s.index+1} of ${s.rows.length}`;
  $('Lot').textContent=`${address(stop.tile)} · ${stop.name}`;
  s.fit=fittedRadius(s.rows[s.index]);s.width=canvas.clientWidth;s.height=canvas.clientHeight;
  align({...stop.pose,r:s.fit});
  show(s);
 }
 function close(){
  const s=session;if(!s)return;
  if(s.garden&&!s.garden.isDisposed())s.garden.isVisible=s.wasVisible;
  session=null;s.controller.abort();clearTimeout(s.timer);
  mat.surface.setTexture('detailColor',tex);mat.surface.setTexture('detailSurface',tex);
  mat.mirror.renderList=mat.mirror.renderList.filter(m=>!s.meshes.includes(m));
  for(const m of s.meshes)m.dispose();for(const t of s.textures)t.dispose();
  panel.hidden=true;panel.dataset.ready='no';delete document.body.dataset.study;
  align(s.original);resume(s.state);invalidate();canvas.focus({preventScroll:true});
 }
 async function open(){
  if(session)return;
  const places=stops(map(),baseEnv().theme);
  if(!places.length){ui.toast('This city needs a port, plaza or urban road for the detail tour.');return;}
  const s=session={controller:new AbortController(),state:suspend(),original:{...goal},textures:[],rows:[],meshes:[],index:0,detailed:true};
  document.body.dataset.study='on';panel.hidden=false;panel.dataset.ready='no';$('Light').value='day';$('Lot').textContent='Loading artwork…';$('Step').textContent='Detail tour';$('Exit').focus({preventScroll:true});
  s.timer=setTimeout(()=>{if(session===s){close();ui.toast('Artwork took too long. Try opening Detail tour again.')}},20000);
  try{
   const pack=cache||await packData(s.controller.signal);
   if(session!==s)return;
   const [color,relief]=await Promise.all([pack.albedo,pack.relief].map(b=>loadTexture(scene,b,s.textures)));
   if(session!==s)return;
   mat.surface.setTexture('detailColor',color);mat.surface.setTexture('detailSurface',relief);
   for(const stop of places){
    const {tile}=stop;
    if(stop.meadow&&stop.model==='plaza'){
     s.garden=scene.getMeshByName(tile.id+'-detail');s.wasVisible=s.garden?.isVisible;
    }
    const meshes=[0,1].map(j=>{
     const m=lotBatch(stop,j,pack).mesh(scene,mat.surface,`strata:${address(tile)}:${j}`);
     s.meshes.push(m);m.setEnabled(false);m.position.set(tile.x,0,tile.y);m.rotation.y=stop.rot;m.metadata={id:tile.id};m.isPickable=true;
     return m;
    });s.rows.push({stop,meshes,lod:1});
   }
   clearTimeout(s.timer);cache=pack;s.ready=true;mat.mirror.renderList.push(...s.meshes);invalidate();
   $('Prev').disabled=$('Next').disabled=places.length<2;
   panel.dataset.ready='yes';next(0);compare(true);
  }catch(e){if(session===s){cache=null;close();ui.toast('Detail tour unavailable. The original map is unchanged.');console.warn('Detail assets unavailable',e.name)}}
 }
 $('Prev').onclick=()=>next(-1);$('Next').onclick=()=>next(1);$('Reset').onclick=()=>next(0);$('Base').onclick=()=>compare(false);$('Detail').onclick=()=>compare(true);$('Exit').onclick=close;
 $('Light').onchange=()=>{mat.shadow.resetRefreshCounter();mat.mirror.resetRefreshCounter()};
 return {open,close,next,get active(){return !!session},frame(){if(session?.ready){
   if(canvas.clientWidth&&canvas.clientHeight&&(session.width!==canvas.clientWidth||session.height!==canvas.clientHeight))next(0);
   else show(session);
  }},environment(env){
  if(!session?.ready)return env;
  const mode=$('Light').value;
  return mode==='world'?env:{...env,hour:mode==='night'?22:14};
 }};
}
