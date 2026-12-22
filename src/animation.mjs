import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import { models } from './map.mjs';

const TAU = Math.PI * 2;
const mod = (n, d) => ((n % d) + d) % d;
// Compute the cyclic route once, then sample it from the simulation clock.
export function flightPlan(map, anchors, index = 0) {
  const tiles = map?.tiles || [];
  const important = tiles.filter(t => t.name || t.service || (t.monitor && t.monitor !== 'none'));
  const roads = tiles.filter(t => t.model === 'road' || t.model === 'trail');
  const remaining = [...important, ...roads.filter(t => !important.includes(t))];
  let points = [];
  if (remaining.length) {
    points.push(remaining.splice(mod(index, remaining.length), 1)[0]);
    while (remaining.length) {
      const last = points.at(-1);
      let nearest = 0, distance = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const t = remaining[i], d = (last.x-t.x)**2 + (last.y-t.y)**2;
        if (d < distance) { nearest = i; distance = d; }
      }
      points.push(remaining.splice(nearest, 1)[0]);
    }
  }
  if (!points.length) points.push({id:null,x:0,y:0});
  if (index === 0) {
    // Watch airship: one broad oval across the island, no sharp corners.
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const t of tiles) if (Number.isFinite(t.x) && Number.isFinite(t.y)) { minX = Math.min(minX, t.x); maxX = Math.max(maxX, t.x); minZ = Math.min(minZ, t.y); maxZ = Math.max(maxZ, t.y); }
    if (!(maxX - minX > 1.5 && maxZ - minZ > 1.5)) { minX = -4; maxX = 4; minZ = -4; maxZ = 4; }
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const rx = Math.max(2.6, Math.min(6.2, (maxX - minX) / 2 - 1.8));
    const rz = Math.max(2.2, Math.min(5.4, (maxZ - minZ) / 2 - 2.6));
    points = Array.from({ length: 8 }, (_, i) => { const t = i / 8 * TAU; return { x: cx + Math.cos(t) * rx, y: cz + Math.sin(t) * rz, id: null }; });
  }
  const heights = tiles.map(t=>({x:t.x,z:t.y,h:anchors?.get(t.id)??(models[t.model]?.height||0)*(t.scale??1)*1.8+.7}));
  // Keep actual roof clearances, rather than flying above an imaginary six-storey ceiling everywhere.
  const altitude=Math.max(1.45, ...heights.map(p=>p.h+.6));
  // Each stop is a circle joined to the next by a common tangent. Unlike
  // point splines, these have a nonzero turn radius even at a 180-degree reversal.
  const n=points.length,short=n<=4,r=n===1?.58:index?.32:1.6;
  const legs=points.map((p,i)=>{
    const prev=points[mod(i-1,n)],next=points[(i+1)%n];
    const dx=next.x-p.x,dz=next.y-p.y;
    const cross=(p.x-prev.x)*dz-(p.y-prev.y)*dx;
    const turn=short?1:Math.sign(cross)||(index?-1:1);
    const loop=n===1||important.includes(p)&&(i===0||i%3===0);
    return {x:p.x,z:p.y,dx,dz,turn,loop,id:p.id};
  });
  for(let i=0;i<n;i++){
    const a=legs[i],b=legs[(i+1)%n],dist=Math.hypot(a.dx,a.dz),offset=r*(b.turn-a.turn);
    a.out=Math.atan2(a.dz,a.dx)-Math.asin(offset/(dist||1));
    a.line=Math.sqrt(Math.max(0,dist*dist-offset*offset));
  }
  let total=0;
  for(let i=0;i<n;i++){
    const a=legs[i];a.start=total;a.incoming=legs[mod(i-1,n)].out;
    let sweep=mod((a.out-a.incoming)*a.turn,TAU);if(sweep>TAU-1e-7)sweep=0;
    a.arc=(sweep+(a.loop?TAU:0))*r;
    a.length=a.arc+a.line;a.duration=short?10:a.length/(index?.48:.22);
    total+=a.duration;
  }
  const plan={points,periods:legs,heights,altitude,index,total,r};
  // Anticipate a roof on approach and descend gradually after it. Extend
  // the clearance plateau past the hull and sampling span before smoothing.
  const count=Math.max(48,Math.ceil(total*5)),height=new Float32Array(count);
  const roofs=heights.filter(q=>q.h>.42);
  for(let i=0;i<count;i++){
    const p=horizontal(plan,i*total/count);let y=Math.max(index?1.54:4.2,short?altitude:0);
    for(const q of roofs){
      const dx=p.x-q.x,dz=p.z-q.z,d2=dx*dx+dz*dz;if(d2>144)continue;
      const fall=Math.max(0,Math.sqrt(d2)-(index?1.25:1.62));
      y=Math.max(y,q.h+(index?.52:2.35)-fall*.68);
    }
    height[i]=y;
  }
  // A cyclic forward/backward slope limit propagates a tall obstacle beyond
  // its local search window instead of producing a sudden climb at the edge.
  const slope=(index?.29:.18)*total/count;
  for(const dir of [1,-1])for(let j=1;j<=count*2;j++){
    const i=mod(dir*j,count);height[i]=Math.max(height[i],height[mod(i-dir,count)]-slope);
  }
  plan.levels=height.map((_,i)=>{
    let sum=0;for(let j=-4;j<=4;j++)sum+=height[mod(i+j,count)]*(5-Math.abs(j));return sum/25;
  });
  return plan;
}
function horizontal(plan,t){
  const legs=plan.periods,r=plan.r;
  let lo=0,hi=legs.length;
  while(lo+1<hi){const m=(lo+hi)>>1;if(legs[m].start<=t)lo=m;else hi=m}
  const a=legs[lo],s=(t-a.start)*a.length/a.duration,tail=Math.max(0,s-a.arc);
  const theta=a.incoming+a.turn*Math.min(s,a.arc)/r,dx=Math.cos(theta),dz=Math.sin(theta);
  return {x:a.x+dz*a.turn*r+tail*dx,z:a.z-dx*a.turn*r+tail*dz,theta,focus:a.loop&&s<TAU*r?a.id:null};
}
function pose(plan,phase){
 const t=mod(phase+(plan.index?2.3:0),plan.total),p=horizontal(plan,t),h=plan.levels;
 const u=t*h.length/plan.total,i=Math.floor(u),f=u-i;
 p.y=h[i]*(1-f)+h[(i+1)%h.length]*f+.022*Math.sin(TAU*t/plan.total*Math.round(plan.total/6));return p;
}
export function fly(a,phase){
 const plan=a.plan,p=pose(plan,phase),prev=pose(plan,phase-.38),next=pose(plan,phase+.38);
 a.obj.position.set(p.x,p.y,p.z);
 const yaw=Math.PI/2-p.theta,prior=a.obj.rotation.y||0;
 a.obj.rotation.y=prior+Math.atan2(Math.sin(yaw-prior),Math.cos(yaw-prior));
 a.obj.rotation.x=-.20*Math.tanh((next.y-prev.y)*2.8);
 a.obj.rotation.z=(plan.index?.30:.14)*Math.sin(next.theta-prev.theta);
 a.focusId=p.focus;a.flight=p.focus?'orbit':'patrol';
}

// Existing harbor plant stacks and flat-roof ventilation caps. Meadow uses
// different geometry for the same model ids, so its emitters are disabled.
export function atmosphereFX(scene, mat, map, city) {
  const smokeMat = new StandardMaterial('rooftop exhaust', scene);
  smokeMat.diffuseColor = new Color3(.42,.46,.48);
  smokeMat.emissiveColor = new Color3(.12,.13,.14);
  smokeMat.alpha = .17; smokeMat.backFaceCulling = false; smokeMat.disableDepthWrite = true;
  const emitters = [];
  for (const t of map.tiles) {
    if(emitters.length>=20)break;
    const shape = models[t.model]?.shape, h = (models[t.model]?.height || 0) * (t.scale ?? 1);
    let local;
    if (shape === 'plant') local = [[.295, h*1.73, -.19], [.295, h*1.73, .19]];
    else if (shape === 'office') local = [[-.2175,h+.081,0]];
    else continue;
    const angle=(t.turn || 0)*Math.PI/2, c=Math.cos(angle), s=Math.sin(angle);
    for (const [x,y,z] of local) {
      const origin={x:t.x+x*c+z*s,y:y+.012,z:t.y+z*c-x*s};
      const puffs=[];
      for(let i=0;i<4;i++) {
        const mesh=MeshBuilder.CreateSphere('exhaust puff',{diameter:1,segments:5},scene);
        mesh.material=smokeMat;mesh.isPickable=false;puffs.push(mesh);
      }
      emitters.push({origin,puffs});
    }
  }
  let disposed=false;
  return {
    update(phase, env={}, eye) {
      if(disposed)return;
      for (const [j,e] of emitters.entries()) for (const [i,p] of e.puffs.entries()) {
        const enabled=env.theme!=='meadow' && (env.quality!=='eco' || i%2===0);
        p.setEnabled(enabled); if(!enabled)continue;
        const age=mod(phase*.14+i/4+j*.173,1), size=.045+age*.16;
        p.position.set(e.origin.x+age*(.13+(env.weather==='violent'?.42:0))+Math.sin(phase*.86+i+j)*age*.042,e.origin.y+age*.71,e.origin.z+Math.cos(phase*.3+i)*age*.035);
        p.scaling.setAll(size);p.visibility=Math.sin(Math.PI*age)*.75;
      }
    },
    dispose() { if(disposed)return;disposed=true;for(const e of emitters)for(const p of e.puffs)p.dispose();smokeMat.dispose(); }
  };
}

export function embers(ctx, point, phase, color, seed=0, kind='link') {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
  ctx.save(); ctx.fillStyle=color;
  const count=kind==='pin'?3:2;
  for(let i=0;i<count;i++) {
    const t=mod(phase*.35 + i/count + seed*.137,1), angle=seed*2.17+i*2.4;
    ctx.globalAlpha=.45*Math.sin(Math.PI*t);
    ctx.beginPath();ctx.arc(point.x+Math.cos(angle)*t*7,point.y-t*(kind==='pin'?12:7)+Math.sin(angle)*t*3,.65+(1-t)*.5,0,TAU);ctx.fill();
  }
  ctx.restore();
}
