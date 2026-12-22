import {Batch} from './mesh.mjs';
import {address} from './map.mjs';

// Keep the comparison layer out of the atlas, palette, history and monitoring graph.
// x, z, ground, longest side, yaw. The quay's +Z faces the water.
const samples=[
 {name:'Cargo quay',model:'port',preferred:'G04',target:[.299,.081,.017],a:.31,b:1.18,r:.51,
  objects:[['crate',.303,.035,.015,.168,1.51],['barrel',.302,.035,.166,.115,-.32],['barrel',.306,.035,-.135,.113,2.75]]},
 {name:'Stone garden',model:'plaza',preferred:'G12',target:[.031,.051,.128],a:1.90,b:1.20,r:.71,
  objects:[['stone',.116,-.018,.096,.275,1.08],['stump',-.104,-.008,.151,.237,-.22],['stone',.239,-.009,.19,.118,.34],['stone',-.005,-.006,.221,.074,-1.1]]},
 {name:'Curbside',model:'road',preferred:'I06',target:[.123,.054,.379],a:5.02,b:1.19,r:.395,
  objects:[['hydrant',.116,.002,.392,.116,.6]]}
];
export function stops(board,theme){
 const out=[];
 for(const recipe of samples){
  if(theme==='meadow'&&recipe.model==='road')continue;
  const options=board.tiles.filter(t=>t.model===recipe.model);
  const tile=options.find(t=>address(t)===recipe.preferred)||options[0];if(!tile)continue;
  const meadow=theme==='meadow';
  const rot=tile.model==='port'||(meadow&&tile.model==='plaza')?tile.turn*Math.PI/2:0;
  const floor=tile.model==='port'?.035*(tile.scale-1):0;
  const [x,h,z]=recipe.target;
  out.push({...recipe,meadow,tile,rot,floor,pose:{x:tile.x+x*Math.cos(rot)+z*Math.sin(rot),z:tile.y+z*Math.cos(rot)-x*Math.sin(rot),h:h+floor,a:recipe.a-rot,b:recipe.b,r:recipe.r}});
 }
 return out;
}
export const level=(distance,previous)=>distance<(previous===0?3.1:2.2)?0:1;
function bytes(str){return Uint8Array.from(atob(str),c=>c.charCodeAt(0))}
function append(b,asset,rect,prop,floor){
 const [,x,y,z,size,angle]=prop,c=Math.cos(angle),s=Math.sin(angle),base=b.p.length/3;
 const v=new DataView(bytes(asset.v).buffer),i=new DataView(bytes(asset.i).buffer);
 if(v.byteLength%16||i.byteLength!==asset.tris*6||asset.tris>6500)throw Error('Invalid geometry');
 for(let j=0;j<v.byteLength;j+=16){
  const get=k=>v.getInt16(j+k,true)/32767;
  b.p.push(x+size*(get(0)*c+get(4)*s),floor+y+size*get(2),z+size*(get(4)*c-get(0)*s));
  b.n.push(get(6)*c+get(10)*s,get(8),get(10)*c-get(6)*s);
  b.u.push(rect[0]+rect[2]*v.getUint16(j+12,true)/65535,rect[1]+rect[2]*(1-v.getUint16(j+14,true)/65535));
  b.c.push(1,1,1,17);
 }
 for(let j=0;j<i.byteLength;j+=6)for(const k of [0,4,2]){
  const idx=i.getUint16(j+k,true);if(idx>=v.byteLength/16)throw Error('Bad index');b.i.push(base+idx);
 }
}
export function lotBatch(stop,lod,pack){
 const b=new Batch();
 for(const prop of stop.objects)append(b,pack.models[prop[0]][lod],pack.rects[prop[0]],prop,stop.floor);
 const road=stop.model==='road';
 if(!stop.meadow&&(road||stop.model==='plaza')){
  // Lay below road paint and curbs; garden paving is above the old joint strips.
  const y=road?-.003:.0024,half=road?.499:.444;
  const [u,v,size]=pack.rects[road?'road':'paving'];
  const start=b.u.length;
  b.face([-half,y,-half],[-half,y,half],[half,y,half],[half,y,-half],[0,1,0],0xffffff,road?18:19);
  b.u.splice(start,8,u,v,u,v+size,u+size,v+size,u+size,v);
 }
 return b;
}
