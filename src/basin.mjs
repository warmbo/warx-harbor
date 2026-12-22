import {Batch} from './mesh.mjs';
// Vertex UV.x is a continuous shallow-water weight, UV.y is seabed elevation.
// A coarse sand shelf and the wave mesh query the same shoreline, including user edits.
export function basin(board){
 const land=new Set(board.tiles.filter(t=>!['water','ingress','egress'].includes(t.model)).map(t=>t.x*32+t.y));
 function shelf(x,z){
  if(Math.max(Math.abs(x),Math.abs(z))>9)return 0;
  let d=1.05;
  for(let a=Math.round(x)-2;a<=Math.round(x)+2;a++)for(let b=Math.round(z)-2;b<=Math.round(z)+2;b++){
   if(!land.has(a*32+b))continue;
   const u=Math.max(0,Math.abs(x-a)-.5),v=Math.max(0,Math.abs(z-b)-.5);d=Math.min(d,Math.sqrt(u*u+v*v));
  }
  const u=1-d/1.05;return u*u*(3-2*u);
 }
 function grid(n,bottom){
  const batch=new Batch(),tail=[13,15,18,24,36,70],axis=[...tail.map(x=>-x).reverse(),...Array.from({length:2*n+1},(_,i)=>(i-n)*12/n),...tail],w=axis.length;
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
   const x=axis[i],z=axis[j],k=j*w+i,shore=shelf(x,z),bed=-1.22+.85*shore+.04*Math.sin(x*3.7+z)*Math.sin(5.8*z);
   batch.p.push(x,bottom?bed:-.12,z);batch.n.push(0,1,0);batch.c.push(0,0,0,0);batch.u.push(shore,bed);
   if(i&&j)batch.i.push(k-w-1,k-w,k,k-w-1,k,k-1);
  }
  return batch;
 }
 return {sea:grid(60,false),floor:grid(20,true)};
}
