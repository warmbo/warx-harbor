import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Batch } from './mesh.mjs';
import { address } from './map.mjs';

const PASS = new Set(['road','trail','plaza','field','bush','meadow','woods','pine','orchard','bloom']);
const WATER = new Set(['water','pond']);
const R = .035;
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const lookup = (board,x,z) => board?.tiles?.find(t => t.x === x && t.y === z);
const building = t => t && !PASS.has(t.model) && !WATER.has(t.model);
export function safeDestination(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || /[\x00-\x20\x7f]/.test(value)) return null;
  try { const u = new URL(value); return ['http:','https:'].includes(u.protocol) && !u.username && !u.password && !u.search && !u.hash ? u.href : null; } catch { return null; }
}
// The circular player's conservative square footprint keeps it clear of lot boundaries.
export function walkable(board,x,z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  for (let ix=Math.floor(x-R+.5); ix<=Math.floor(x+R+.5); ix++) for(let iz=Math.floor(z-R+.5); iz<=Math.floor(z+R+.5); iz++) {
    const t=lookup(board,ix,iz);
    if (!t || WATER.has(t.model)) return false;
    if (building(t) && Math.abs(x-ix)<.39+R && Math.abs(z-iz)<.39+R) return false;
  }
  return true;
}
export function moveOnBoard(board,position,dx,dz) {
  let {x,z}=position;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.018));
  for(let i=0;i<n;i++) {
    const a=dx/n,b=dz/n;
    if (walkable(board,x+a,z)) x+=a;
    if (walkable(board,x,z+b)) z+=b;
  }
  return {x,z};
}
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
export function doorwayFor(board,t) {
  const start=((t.turn || 0)%4+4)%4;
  const options=DIRS.map((_,i)=>DIRS[(start+i)%4]).map(([nx,nz])=> {
    const other=lookup(board,t.x+nx,t.y+nz);
    const distance=building(t)?(walkable(board,t.x+nx*.635,t.y+nz*.635)?.635:.46):.39;
    const x=t.x+nx*(building(t)?.395:.20), z=t.y+nz*(building(t)?.395:.20);
    const sx=t.x+nx*distance, sz=t.y+nz*distance;
    const clear=walkable(board,sx,sz);
    return {tile:t,nx,nz,x,z,sx,sz,clear,score:(clear?100:0)+(other?.model==='road'?20:other?.model==='trail'?19:PASS.has(other?.model)?10:0)};
  });
  return options.sort((a,b)=>b.score-a.score)[0];
}
export function findSpawn(board,selectedId) {
  const selected=board?.tiles?.find(t=>t.id===selectedId);
  if (selected && safeDestination(selected.url)) {
    const d=doorwayFor(board,selected);
    if(d.clear) return {x:d.sx,z:d.sz,yaw:Math.atan2(-d.nx,-d.nz)};
  }
  if(selected&&walkable(board,selected.x,selected.y))return {x:selected.x,z:selected.y,yaw:0};
  if(selected&&building(selected)){const d=doorwayFor(board,selected);if(d.clear)return {x:d.sx,z:d.sz,yaw:Math.atan2(-d.nx,-d.nz)}}
  const tiles=[...(board?.tiles||[])].sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y));
  for (const t of [...tiles.filter(t=>t.model==='road'),...tiles.filter(t=>PASS.has(t.model)&&t.model!=='road')])
    if(walkable(board,t.x,t.y)) return {x:t.x,z:t.y,yaw:0};
  // Even a fully built board may have a narrow, safe shared frontage.
  for (const t of tiles) for(const [nx,nz] of DIRS) {
    const x=t.x+nx*.46,z=t.y+nz*.46;
    if(walkable(board,x,z)) return {x,z,yaw:Math.atan2(-nx,-nz)};
  }
  return null;
}

export function createWalk({scene,canvas,orbit,mat,onExit=()=>{}}) {
  const camera=new FreeCamera('Walk',new Vector3(0,.105,0),scene);
  camera.minZ=.008; camera.maxZ=140; camera.fov=.9;
  const viewport=document.getElementById('viewport') || canvas.parentElement;
  const hud=document.createElement('div'); hud.className='walk-hud'; hud.hidden=true;
  hud.innerHTML='<div class="walk-top"><div><strong>STREET LEVEL</strong><span>Explore the harbor</span></div><button type="button" class="walk-exit">Exit walk <kbd>Esc</kbd></button><span class="walk-release" hidden>Esc · Exit walk</span></div><div class="walk-cross" aria-hidden="true"></div><div class="walk-prompt" hidden><span class="walk-prompt-name"></span><span class="walk-prompt-url"></span><button type="button" class="walk-open">Open destination <kbd>F</kbd> ↗</button></div><div class="walk-help">WASD move · Shift sprint · Ctrl crouch · Space jump · move mouse to look · Esc exit</div><div class="walk-touch"><div class="walk-stick" aria-label="Move joystick"><i></i></div><div class="walk-touch-actions"><button type="button" class="walk-jump">Jump</button><button type="button" class="walk-crouch">Crouch</button></div></div>';
  viewport.append(hud);
  const prompt=hud.querySelector('.walk-prompt'), name=hud.querySelector('.walk-prompt-name'), url=hud.querySelector('.walk-prompt-url'), stick=hud.querySelector('.walk-stick'), knob=stick.querySelector('i');
  let active=false, board=null, doors=[], meshes=[], near=null, yaw=0,pitch=0,targetYaw=0,targetPitch=0,vx=0,vz=0,vertical=0,jumpHeight=0,crouch=0,drag=null,stickPointer=null,stickX=0,stickY=0,touchCrouch=false,disposed=false;
  const keys=new Set(), listeners=[];
  const listen=(node,event,fn,options)=>{node.addEventListener(event,fn,options);listeners.push(()=>node.removeEventListener(event,fn,options));};
  function clearInput(){keys.clear();vx=vz=0;drag=null;stickPointer=null;stickX=stickY=0;touchCrouch=false;knob.style.transform='';}
  function clearMeshes(){for(const m of meshes)m.dispose();meshes=[];doors=[];}
  function rebuild(next) {
    board=next; clearMeshes();
    const solid=new Batch(), glow=new Batch();
    for(const t of board?.tiles || []) {
      const dest=safeDestination(t.url); if(!dest) continue;
      const d=doorwayFor(board,t); d.dest=dest; doors.push(d);
      // Original geometry: a dark inset, brass uprights and a luminous diamond.
      const x=d.x,z=d.z,nx=d.nx,nz=d.nz,sideX=-nz,sideZ=nx;
      const part=(b,along,height,width,deep,h,color,k=0)=>{
        const px=x+sideX*along+nx*.004,pz=z+sideZ*along+nz*.004;
        b.slab(px,height,pz,nx?deep:width,h,nx?width:deep,color,k);
      };
      part(solid,0,.008,.15,.012,.23,0x17242c);
      part(solid,-.079,.008,.009,.018,.24,0xa48056);
      part(solid,.079,.008,.009,.018,.24,0xa48056);
      part(solid,0,.24,.167,.018,.009,0xa48056);
      part(solid,0,.138,.045,.022,.045,0x88d9ed,6);
      glow.halo(x+nx*.022,.16,z+nz*.022,.045,0x8be8ff,.045,10);
    }
    if(solid.p.length) meshes.push(solid.mesh(scene,mat.surface,'Walk doorways'));
    if(glow.p.length && mat.light) meshes.push(glow.mesh(scene,mat.light,'Walk doorway glow'));
    if(active && !walkable(board,camera.position.x,camera.position.z)) {
      const p=findSpawn(board,null); if(!p){exit();return;} camera.position.x=p.x;camera.position.z=p.z;
    }
    near=null;prompt.hidden=true;
  }
  function enter(next,selectedId,device='mouse') {
    if(disposed)return false;
    if(next!==board)rebuild(next);
    const p=findSpawn(board,selectedId); if(!p)return false;
    clearInput(); yaw=targetYaw=p.yaw;pitch=targetPitch=0;vertical=jumpHeight=crouch=0;
    camera.position.set(p.x,.105,p.z);camera.rotation.set(0,yaw,0);
    hud.querySelector('.walk-top span').textContent=document.querySelector('#cityName')?.textContent||'Explore';active=true;hud.hidden=false;document.body.classList.add('walking');scene.activeCamera=camera;
    mouseMode=device!=='touch' && device!=='pen';
    capture();
    return true;
  }
  function exit(){
    if(!active)return; active=false;mouseMode=locked=false;showLock(false);clearInput();hud.hidden=true;prompt.hidden=true;near=null;
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    scene.activeCamera=orbit;document.body.classList.remove('walking');onExit();
  }
  function selectDoor(){
    let best=null,bestD=Infinity;
    for(const d of doors){
      if(!d.clear)continue;
      const dx=d.x-camera.position.x,dz=d.z-camera.position.z,dist=Math.hypot(dx,dz);
      if(dist>.28 || dist<.001 || (dx*Math.sin(yaw)+dz*Math.cos(yaw))/dist<.72)continue;
      // Approach from outside, not through the wall or from behind a freestanding sign.
      if((camera.position.x-d.x)*d.nx+(camera.position.z-d.z)*d.nz<0)continue;
      if(dist<bestD){best=d;bestD=dist;}
    }
    near=best; prompt.hidden=!best;
    if(best){name.textContent=best.tile.name || address(best.tile);url.textContent=best.dest;}
  }
  function openDoor(){if(!active)return;selectDoor();if(near)window.open(near.dest,'_blank','noopener,noreferrer');}
  function step(dt){
    if(!active)return;
    dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
    const ease=1-Math.exp(-dt*18);yaw+=(targetYaw-yaw)*ease;pitch+=(targetPitch-pitch)*ease;
    const forward=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)-stickY;
    const strafe=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+stickX;
    const length=Math.hypot(forward,strafe), f=length>1?forward/length:forward,s=length>1?strafe/length:strafe;
    const duck=keys.has('ControlLeft')||keys.has('ControlRight')||keys.has('KeyC')||touchCrouch;
    const speed=duck?.38:(keys.has('ShiftLeft')||keys.has('ShiftRight'))?1.45:.85;
    const tx=(Math.sin(yaw)*f+Math.cos(yaw)*s)*speed,tz=(Math.cos(yaw)*f-Math.sin(yaw)*s)*speed;
    const accel=1-Math.exp(-dt*(length?12:16));vx+=(tx-vx)*accel;vz+=(tz-vz)*accel;
    const p=moveOnBoard(board,camera.position,vx*dt,vz*dt);camera.position.x=p.x;camera.position.z=p.z;
    vertical-=2.3*dt;jumpHeight+=vertical*dt;if(jumpHeight<0){jumpHeight=0;vertical=0;}
    crouch+=((duck?1:0)-crouch)*(1-Math.exp(-dt*12));
    camera.position.y=.105-crouch*.036+jumpHeight;camera.rotation.set(pitch,yaw,0);selectDoor();
  }
  function jump(){if(active && jumpHeight===0 && vertical===0)vertical=.55;}
  listen(window,'keydown',e=>{if(!active)return;if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ControlLeft','ControlRight','KeyC','Space','KeyF','Escape'].includes(e.code)){e.preventDefault();e.stopPropagation();}if(e.code==='Escape'){exit();return;}if(e.code==='KeyF'&&!e.repeat)openDoor();if(e.code==='Space'&&!e.repeat)jump();keys.add(e.code);},true);
  listen(window,'keyup',e=>keys.delete(e.code),true);listen(window,'blur',clearInput);
  const leave=hud.querySelector('.walk-exit');
  // Consume the touch before hiding the HUD. Otherwise Chromium can dispatch
  // a synthetic click to the newly exposed toolbar, or drop it after a swipe.
  listen(leave,'touchend',e=>{
    const t=e.changedTouches[0];
    if(!active || !t || !e.cancelable)return;
    e.preventDefault();
    const r=leave.getBoundingClientRect();
    if(t.clientX>=r.left&&t.clientX<=r.right&&t.clientY>=r.top&&t.clientY<=r.bottom)exit();
  },{passive:false});
  listen(leave,'click',exit);listen(hud.querySelector('.walk-open'),'click',openDoor);listen(hud.querySelector('.walk-jump'),'click',jump);
  const crouchButton=hud.querySelector('.walk-crouch');listen(crouchButton,'pointerdown',e=>{e.preventDefault();touchCrouch=true;crouchButton.setPointerCapture(e.pointerId);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(crouchButton,ev,()=>touchCrouch=false);
  function look(dx,dy){targetYaw+=dx*.003;targetPitch=clamp(targetPitch+dy*.003,-1.35,1.35);}
  // The entry click carries the user activation required by Pointer Lock. A denied
  // request leaves ordinary unpressed mouse motion active over the canvas.
  let mouseMode=false, locked=false;
  function showLock(on){
    leave.hidden=on;
    hud.querySelector('.walk-release').hidden=!on;
    hud.classList.toggle('is-locked',on);
  }
  function capture(){
    if(!active||!mouseMode||document.pointerLockElement)return;
    try{canvas.requestPointerLock?.()?.catch?.(()=>{});}catch{ /* embedded browser */ }
  }
  listen(document,'pointerlockchange',()=>{
    if(document.pointerLockElement===canvas){
      if(!active||!mouseMode){document.exitPointerLock?.();return;}
      locked=true;showLock(true);
    }else if(locked){locked=false;exit();}
  });
  listen(document,'mousemove',e=>{
    if(!active||document.pointerLockElement!==canvas)return;
    look(e.movementX,e.movementY);
  });
  listen(canvas,'pointerdown',e=>{
    if(!active)return;
    if(e.pointerType==='mouse'){if(e.button===0){mouseMode=true;capture();}return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);
  });
  listen(canvas,'pointermove',e=>{
    if(!active||document.pointerLockElement)return;
    if(e.pointerType==='mouse'){if(!drag)look(e.movementX,e.movementY);return;}
    if(drag?.id===e.pointerId){look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;}
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,ev,e=>{if(drag?.id===e.pointerId)drag=null;});
  function stickMove(e){const r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.32,k=Math.min(1,max/(Math.hypot(dx,dy)||1));stickX=dx*k/max;stickY=dy*k/max;knob.style.transform=`translate(${dx*k}px,${dy*k}px)`;}
  listen(stick,'pointerdown',e=>{e.preventDefault();stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e);});listen(stick,'pointermove',e=>{if(e.pointerId===stickPointer)stickMove(e);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(stick,ev,e=>{if(e.pointerId===stickPointer){stickPointer=null;stickX=stickY=0;knob.style.transform='';}});
  return {enter,exit,step,rebuild,dispose(){if(disposed)return;exit();disposed=true;clearMeshes();for(const off of listeners)off();hud.remove();camera.dispose();},get active(){return active;},get camera(){return camera;},get position(){return camera.position;}};
}