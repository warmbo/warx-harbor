import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { Camera } from '@babylonjs/core/Cameras/camera.js';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture.js';
import { Texture } from '@babylonjs/core/Materials/Textures/texture.js';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial.js';
import { Color4 } from '@babylonjs/core/Maths/math.color.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';

// Packed depth in a color target makes the pass usable without a depth-texture extension.
const depthVertex=`precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;void main(){gl_Position=worldViewProjection*vec4(position,1.);}`;
const depthFragment=`precision highp float;void main(){float d=min(gl_FragCoord.z,.999999);vec4 p=fract(d*vec4(1.,255.,65025.,16581375.));p-=p.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=p;}`;

export function lighting(scene, surface, water) {
 const camera=new FreeCamera('shadow camera',new Vector3(0,20,0),scene);
 camera.mode=Camera.ORTHOGRAPHIC_CAMERA; camera.orthoLeft=-12;camera.orthoRight=12;camera.orthoTop=12;camera.orthoBottom=-12;camera.minZ=.1;camera.maxZ=70;
 const depth=new ShaderMaterial('shadow depth',scene,{vertexSource:depthVertex,fragmentSource:depthFragment},{attributes:['position'],uniforms:['worldViewProjection']});
 depth.backFaceCulling=false;
 const shadow=new RenderTargetTexture('directional shadow',2048,scene,false,true);
 shadow.updateSamplingMode(Texture.NEAREST_SAMPLINGMODE);
 shadow.activeCamera=camera;shadow.renderList=[];shadow.clearColor=new Color4(1,1,1,1);
 scene.customRenderTargets.unshift(shadow);
 for(const m of [surface,water]) m.setTexture('shadowMap',shadow);
 let cars=[],previousSun=null,lastCast=-Infinity,wasPaused=false;
 const positions=new Array(30).fill(0),directions=new Array(30).fill(0);
 const front=new Vector3(0,.04,.12),axis=new Vector3(0,-.12,1),p=new Vector3(),d=new Vector3();
 function relight(actors=[]) {
  lastCast=-Infinity;shadow.resetRefreshCounter();
  cars=actors.filter(a=>a.kind==='car'&&a.obj).slice(0,10);
  shadow.renderList=scene.meshes.filter(m=>m.material===surface&&!m.isDisposed());
  for(const mesh of shadow.renderList) shadow.setMaterialForRendering(mesh,depth);
 }
 function update(sun,daylight,quality,env={},night=1) {
  const {paused=false,clock=0}=env;
  const rate=paused?0:quality==='eco'?2:quality==='auto'?0:1;
  const changed=shadow.refreshRate!==rate;
  if(changed)shadow.refreshRate=rate;
  // Store the transform that belongs to the last depth pass; never project a
  // new sun through a cached shadow map. High retains per-frame updates.
  if(!previousSun || changed || env.invalidateShadow || wasPaused!==paused ||
    !previousSun.equalsWithEpsilon(sun,.0003) || (!paused && (!Number.isFinite(env.clock)||rate!==0||clock-lastCast>=1/72))){
  if(!rate)shadow.resetRefreshCounter();
  previousSun=sun.clone();lastCast=clock;wasPaused=paused;
  camera.position.copyFrom(sun.scale(30));camera.setTarget(Vector3.Zero());
  const matrix=camera.getViewMatrix(true).multiply(camera.getProjectionMatrix(true));
  for(const m of [surface,water]) {m.setMatrix('shadowMatrix',matrix);m.setFloat('shadowStrength',.43+.32*daylight);}
  }
  if(night<=.001){surface.setFloat('headCount',0);return}
  let i=0;
  for(const a of cars) {
   const o=a.obj;if(o.isDisposed()||!o.isEnabled())continue;
   const matrix=o.computeWorldMatrix(true);
   Vector3.TransformCoordinatesToRef(front,matrix,p);Vector3.TransformNormalToRef(axis,matrix,d);d.normalize();
   p.toArray(positions,i);d.toArray(directions,i);i+=3;
  }
  const count=i/3;
  surface.setArray3('headPositions',positions);surface.setArray3('headDirections',directions);surface.setFloat('headCount',count);
 }
 return {shadow,relight,update};
}
