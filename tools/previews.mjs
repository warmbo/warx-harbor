// Deterministic build-time thumbnails. Sample the actual Babylon lot recipes, not a second icon set.
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {deflateSync,crc32} from 'node:zlib';
import {district} from '../src/district.mjs';
import {models} from '../src/map.mjs';
const W=128,H=104,SS=2,w=W*SS,h=H*SS;
function u32(v){let b=Buffer.alloc(4);b.writeUInt32BE(v);return b}
function chunk(id,data){const b=Buffer.concat([Buffer.from(id),data]);return Buffer.concat([u32(data.length),b,u32(crc32(b))])}
function png(pixels){const b=Buffer.alloc(H*(1+W*4));let i=0;for(let y=0;y<H;y++){i++;for(let x=0;x<W;x++)for(let c=0;c<4;c++){
 const j=4*(2*y*w+2*x)+c;b[i++]=Math.round((pixels[j]+pixels[j+4]+pixels[j+4*w]+pixels[j+4*w+4])*.25)
 }}return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(W),u32(H),Buffer.from([8,6,0,0,0])])),chunk('IDAT',deflateSync(b,{level:9})),chunk('IEND',Buffer.alloc(0))]).toString('base64')}
function render(meshes,day,id){
 const pixels=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h).fill(-Infinity),faces=[];
 const project=(x,y,z)=>[(x-z)*.7071,(x+z)*.364-y*.857,(x+z)*.606+y*.515];
 for(const mesh of meshes){
  if(mesh.material?.name==='skip')continue;
  const p=mesh.getVerticesData('position'),n=mesh.getVerticesData('normal'),c=mesh.getVerticesData('color'),idx=mesh.getIndices(),m=mesh.computeWorldMatrix(true).m;
  if(!p||!idx)continue;
  const point=j=>{const [x,y,z]=[p[j*3],p[j*3+1],p[j*3+2]];return project(...[0,1,2].map(k=>x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]))};
  for(let j=0;j<idx.length;j+=3){const t=idx[j],channel=c[t*4+3];if(channel===9)continue;
   const f=[point(t),point(idx[j+1]),point(idx[j+2])],shade=channel===6?1.2:Math.max(.35,.73+.33*n[t*3+1]+.18*n[t*3+2]-.12*n[t*3]);
   faces.push([f,[0,1,2].map(k=>c[t*4+k]*255*shade),channel]);
  }
 }
 const water=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]].map(p=>project(...p));
 if(id==='water')for(const t of [[0,1,2],[2,3,0]])faces.push([t.map(j=>water[j]),day?[45,166,182]:[42,88,112],20]);
 let low=-.375,high=.375;for(const [pts] of faces)for(const pt of pts){low=Math.min(low,pt[1]);high=Math.max(high,pt[1])}
 const scale=Math.min(w*.66,h*.93/(high-low));
 for(const [pts,rgb,k]of faces){const [[a,b,c],[d,e,f],[g,i,j]]=pts.map(([x,y,z])=>[w/2+x*scale,h/2+(y-(low+high)/2)*scale,z]);const det=(e-i)*(a-g)+(g-d)*(b-i);if(Math.abs(det)<1e-7)continue;
 for(let y=Math.max(0,Math.floor(Math.min(b,e,i)));y<=Math.min(h-1,Math.ceil(Math.max(b,e,i)));y++)for(let x=Math.max(0,Math.floor(Math.min(a,d,g)));x<=Math.min(w-1,Math.ceil(Math.max(a,d,g)));x++){
 const u=((e-i)*(x-g)+(g-d)*(y-i))/det,v=((i-b)*(x-g)+(a-g)*(y-i))/det,z=u*c+v*f+(1-u-v)*j,q=y*w+x;if(u<0||v<0||u+v>1||depth[q]>z)continue;depth[q]=z;
 let col=rgb;if(id==='water'&&k===20&&Math.sin(y*.8+Math.sin(x*.1))>.79)col=rgb.map(t=>t+40);
 if(k>=1&&k<=3&&x%7<4&&y%9<4)col=(Math.floor(x/7)+Math.floor(y/9)*3)%5===0?[238,181,109]:[62,104,127];
 for(let r=0;r<3;r++)pixels[4*q+r]=col[r];pixels[4*q+3]=255;
 }}return png(pixels);
}
export function previews(){const engine=new NullEngine(),scene=new Scene(engine),tex={getContext:()=>({fillRect(){},createRadialGradient(){return {addColorStop(){}}}}),getSize:()=>({width:256}),update(){}};
 const out={};try{for(const theme of ['meadow','harbor'])for(const model of Object.keys(models)){
 const tiles=[{id:'sample',name:'',model,x:0,y:0,turn:0,scale:1,monitor:'none',url:''}];
 const city=district(scene,{surface:null,light:null},{tiles},tex,theme);
 out[theme+':'+model]=render(city.meshes,theme==='meadow',model);for(const m of city.meshes)if(!m.isDisposed())m.dispose();
 }}finally{scene.dispose();engine.dispose()}return out}
