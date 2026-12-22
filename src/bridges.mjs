import {Batch} from './mesh.mjs';

// Gateway bridges: long causeways from the ingress and egress tiles out into the fog,
// running along the outward side normal of the island edge they are attached to.
export function bridges(board){
  const body=new Batch(), glow=new Batch();
  const land=(board?.tiles||[]).filter(t=>!['water','ingress','egress'].includes(t.model));
  if(!land.length) return {body,glow};
  let cx=0,cz=0; for(const t of land){cx+=t.x;cz+=t.y} cx/=land.length; cz/=land.length;
  for(const t of (board?.tiles||[])){
    if(!['ingress','egress'].includes(t.model)) continue;
    let dx=t.x-cx, dz=t.y-cz;
    if(Math.abs(dx)>=Math.abs(dz)){ dx=Math.sign(dx)||1; dz=0; } else { dx=0; dz=Math.sign(dz)||1; }
    const px=-dz, pz=dx;
    const L=16.8;
    const x0=t.x, z0=t.y;
    const place=(s,l)=>({x:x0+dx*s+px*l, z:z0+dz*s+pz*l});
    const along=(len,wide)=>dx!==0?[len,wide]:[wide,len];
    const slabAt=(s,l,yBase,h,len,wide,col,k)=>{
      const c=place(s,l), [w,ll]=along(len,wide);
      body.slab(c.x,yBase,c.z,w,h,ll,col,k);
    };
    // deck: wet asphalt slab spanning out into the distance
    slabAt(L/2,0,-.02,.085,L-.35,.78,0x2f373d,26);
    // curbs / shoulders
    for(const side of [-1,1]) slabAt(L/2,side*.385,-.02,.115,L-.35,.075,0x4b555c,27);
    // railings
    for(const side of [-1,1]) slabAt(L/2,side*.405,.065,.085,L-.5,.042,0x707b82,27);
    // piers down to the sea bed, and a wider abutment at the shoreline
    slabAt(.55,0,-1.25,1.30,.62,1.06,0x535d63,27);
    for(let s=1.9;s<L-.4;s+=2.35) slabAt(s,0,-1.25,1.30,.46,.98,0x545e64,27);
    // deck lamp posts with soft night halos
    const tops=[2.2,5.2,8.2,11.2,14.2];
    let i=0;
    for(const s of tops){
      const side=(i++%2)?1:-1, c=place(s,side*.405);
      body.slab(c.x,.08,c.z,.06,.52,.06,0x232a2e,27);
      body.slab(c.x,.585,c.z,dx? .02 : -.34, .05, dx? .34 : .02, 0x2c3438,27);
      const g=place(s,side*.405 + (dx?0:-side*.0));
      glow.halo(g.x,.635,g.z,.165,0xffdc9a);
    }
  }
  return {body,glow};
}
