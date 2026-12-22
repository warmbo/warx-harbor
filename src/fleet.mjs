import {refine} from './refinements.mjs';
import { Batch, tau } from './mesh.mjs';

const dark = 0x19252b, trim = 0xa8b7ba, glass = 0x294753, lamp = 0xffefbb;
const states = new WeakMap();
const attach = (batch, scene, material, name, parent) => {
  const mesh = batch.mesh(scene, material, name);
  if (parent) mesh.parent = parent;
  return mesh;
};
// An ellipsoid of revolution along +Z, retaining the Batch shader channels.
function hull(b, cx, cy, cz, rx, ry, rz, color, rings = 14, sides = 16) {
  const point = (u, v) => [cx + rx * Math.sin(u) * Math.cos(v), cy + ry * Math.sin(u) * Math.sin(v), cz + rz * Math.cos(u)];
  for (let j = 0; j < rings; j++) for (let k = 0; k < sides; k++) {
    const u = Math.PI*j/rings, U = Math.PI*(j+1)/rings, v = tau*k/sides, V = tau*(k+1)/sides;
    const a=point(u,v), c=point(U,V), d=point(U,v), q=point(u,V);
    const n = [Math.sin((u+U)/2)*Math.cos((v+V)/2)/rx, Math.sin((u+U)/2)*Math.sin((v+V)/2)/ry, Math.cos((u+U)/2)/rz];
    const len=Math.hypot(...n); b.face(a,d,c,q,n.map(x=>x/len),color);
  }
}
function wheel(b, detail, side, z, wx=.051) {
  const y=.022, r=.022, x=side*wx, half=.007, sides=10;
  for(let j=0;j<sides;j++) {
    const a=tau*j/sides, c=tau*(j+1)/sides;
    const p=(xx,t,R=r)=>[xx,y+R*Math.cos(t),z+R*Math.sin(t)];
    b.face(p(x-half,a),p(x+half,a),p(x+half,c),p(x-half,c),[0,Math.cos((a+c)/2),Math.sin((a+c)/2)],0x111719);
    const X=x+side*half;
    b.face(p(X,a),p(X,c),p(X,c,.011),p(X,a,.011),[side,0,0],0x252c2f);
    b.face([X,y,z],p(X,a,.011),p(X,c,.011),[X,y,z],[side,0,0],0x9ba9aa);
    if(j%2===0) detail.beam(p(X+side*.0004,a,.003),p(X+side*.0004,a,.010),.0007,0x37474c);
  }
}
// Cross-sections give the body a flat beltline, tapered bumpers and a defined hood.
function body(b, paint) {
  const sections=[[-.116,.039,.021,.043],[-.099,.049,.014,.049],[-.065,.052,.012,.052],[.061,.052,.012,.052],[.097,.048,.017,.048],[.116,.039,.024,.042]];
  for(let j=0;j<sections.length-1;j++) {
    const [z,w,lo,hi]=sections[j], [Z,W,LO,HI]=sections[j+1];
    for(const s of [-1,1]) b.face([s*w,lo,z],[s*W,LO,Z],[s*W,HI,Z],[s*w,hi,z],[s,0,0],paint);
    b.face([-w,hi,z],[w,hi,z],[W,HI,Z],[-W,HI,Z],[0,1,0],paint);
  }
  for(const [z,w,lo,hi] of [sections[0],sections.at(-1)])
    b.face([-w,lo,z],[w,lo,z],[w,hi,z],[-w,hi,z],[0,0,Math.sign(z)],paint);
}
function rotor(scene, mat, root, x,y,z, radius, axis='y') {
  const b=new Batch();
  if(axis==='y') {
    b.slab(0,-.002,0,radius*2,.004,.015,trim);
    b.slab(0,-.002,0,.015,.004,radius*2,trim);
    b.tube(0,-.003,0,.012,.008,dark,0,.012,10);
  } else {
    b.slab(0,-radius,0,.008,radius*2,.004,trim);
    b.slab(-radius,-.004,0,radius*2,.008,.004,trim);
  }
  const m=attach(b,scene,mat.surface,'fleet rotor',root); m.position.set(x,y,z); return {mesh:m,axis};
}
export function car(scene, mat, i=0) {
  const b=new Batch(i), detail=new Batch(i+100), colors=[0xe3c094,0x758ca0,0xad5b36,0xc6cdd0,0x587c70,0x8d6372], paint=colors[((i%colors.length)+colors.length)%colors.length];
  body(b,paint);
  // The roof and pillars retain the far silhouette. Glass has its own transparent pass.
  const wagon = Math.abs(i)%2 === 1, rearRoof = wagon ? -.072 : -.050;
  b.slab(0,.081,(rearRoof+.022)/2,.074,.005,.022-rearRoof,paint);
  for(const s of [-1,1]) {
    for(const z of [-.068,.068]) wheel(b,detail,s,z);
    b.beam([s*.048,.051,-.079],[s*.036,.083,rearRoof],.0018,paint);
    b.beam([s*.048,.051,.055],[s*.036,.083,.022],.0018,paint);
    b.beam([s*.048,.051,-.012],[s*.037,.083,-.012],.0014,paint);
    // Window seals and chrome beltline.
    detail.beam([s*.047,.054,-.071],[s*.047,.054,.048],.0007,glass);
    detail.beam([s*.036,.080,rearRoof+.004],[s*.036,.080,.018],.0007,glass);
    b.slab(s*.033,.033,.113,.018,.007,.004,lamp,15);
    b.slab(s*.033,.033,-.117,.018,.007,.004,0xff4833,6);
    detail.slab(s*.052,.053,.031,.008,.004,.011,dark);
    detail.slab(s*.053,.043,-.026,.002,.002,.012,trim);
    detail.slab(s*.052,.019,0,.002,.002,.12,trim);
    for(const z of [-.037,.004]) {
      detail.slab(s*.020,.053,z,.022,.006,.026,0x605b52);
      detail.slab(s*.020,.058,z-.010,.022,.019,.006,0x494741);
    }
  }
  detail.slab(0,.055,.035,.075,.007,.012,dark); // dashboard
  // Steering wheel is an open ring, visible through the windscreen opening.
  for(let j=0;j<8;j++) {
    const a=tau*j/8,c=tau*(j+1)/8;
    detail.beam([-.020+.008*Math.cos(a),.068+.008*Math.sin(a),.027],[-.020+.008*Math.cos(c),.068+.008*Math.sin(c),.027],.0007,dark);
  }
  detail.slab(0,.024,.117,.047,.004,.002,trim);
  refine(detail,'car');
  const root=attach(b,scene,mat.surface,'car-'+i), close=attach(detail,scene,mat.surface,'car microdetail',root);
  if(mat.pane){
    const panes=new Batch(),low=(s,f)=>[s*.047,.052,f?.055:-.079],high=(s,f)=>[s*.036,.082,f?.022:rearRoof];
    for(const s of [-1,1])panes.face(low(s,0),low(s,1),high(s,1),high(s,0),[s,.37,0],glass);
    for(const f of [0,1])panes.face(low(-1,f),low(1,f),high(1,f),high(-1,f),[0,(f?.033:.079+rearRoof)/.030,f?1:-1],glass);
    attach(panes,scene,mat.pane,'Cabin glass',close);
  }
  if(mat.beam){
    const shafts=new Batch();
    for(const side of [-1,1])for(const tilt of [-.6,0,.6]){
      const x=side*.038, start=shafts.p.length/3;
      for(const f of [0,1])for(const sign of [-1,1]){
        const width=.011+f*.182;
        shafts.p.push(x+sign*width*Math.cos(tilt),.032-f*.042+sign*width*.47*Math.sin(tilt),.115+f*.96);
        shafts.n.push(0,1,0);shafts.c.push(1,1,1,0);shafts.u.push(sign,f);
      }
      shafts.i.push(start,start+1,start+2,start+2,start+1,start+3);
    }
    attach(shafts,scene,mat.beam,'headlight shafts',root);
  }
  states.set(root,{close,rotors:[],near:2.2,far:4.2}); return root;
}
export function patrol(scene, mat, i=0) {
  const b=new Batch(300+i), d=new Batch(400+i), rotors=[];
  if(i===0) {
    hull(b,0,.02,0,.13,.13,.38,0xb3b9ad,18,20);
    hull(b,0,-.147,.035,.063,.042,.135,0x63767a,12,16);
    hull(b,0,-.138,.085,.052,.027,.095,glass,10,14);
    for(const s of [-1,1]) {
      b.beam([s*.09,-.065,-.14],[s*.045,-.15,-.07],.004,trim);
      b.beam([s*.09,-.065,.12],[s*.045,-.15,.1],.004,trim);
      b.slab(s*.13,-.004,-.27,.10,.009,.13,0x70868a);
      b.slab(s*.15,-.09,-.15,.045,.04,.095,dark);
      for(let j=-2;j<=2;j++) d.slab(s*.060,-.155,j*.035,.003,.014,.017,lamp,6);
    }
    b.slab(0,.12,-.28,.009,.09,.13,0x71868a);
    for(let j=-4;j<=4;j++) { const z=j*.075, r=.13*Math.sqrt(Math.max(0,1-(z/.38)**2)); for(let k=0;k<16;k++) {let a=tau*k/16,c=tau*(k+1)/16; d.beam([r*Math.cos(a),.02+r*Math.sin(a),z],[r*Math.cos(c),.02+r*Math.sin(c),z],.0015,trim); } }
  } else {
    hull(b,0,0,0,.075,.035,.12,0x72898c,12,16);
    hull(b,0,.022,.025,.049,.025,.065,glass,10,14);
    for(const x of [-1,1]) for(const z of [-1,1]) {
      b.beam([x*.04,0,z*.055],[x*.13,.008,z*.12],.011,dark);
      b.tube(x*.13,.001,z*.12,.018,.018,trim,0,.018,10);
      b.slab(x*.135,.018,z*.12,.012,.006,.012,x<0?0xff5040:0x86ffbd,6);
      d.slab(x*.10,-.02,z*.075,.005,.04,.005,trim);
    }
    b.slab(0,-.03,.105,.035,.015,.01,lamp,6);
  }
  refine(b,i?'drone':'airship');
  const root=attach(b,scene,mat.surface,i===0?'patrol airship':'patrol drone');
  const close=attach(d,scene,mat.surface,'patrol microdetail',root);
  if(i===0) for(const x of [-.15,.15]) rotors.push(rotor(scene,mat,root,x,-.07,-.207,.045,'z'));
  else for(const x of [-.13,.13]) for(const z of [-.12,.12]) rotors.push(rotor(scene,mat,root,x,.021,z,.063));
  states.set(root,{close,rotors,near:4,far:7}); return root;
}
// Opacity changes only microdetails; the silhouette and pickable root never change.
export function updateFleet(mesh, eye, time) {
  const state=states.get(mesh); if(!state || mesh.isDisposed()) return;
  mesh.computeWorldMatrix(true);
  const p=mesh.getAbsolutePosition(), distance=Math.hypot(p.x-eye.x,p.y-eye.y,p.z-eye.z);
  const f=Math.max(0,Math.min(1,(state.far-distance)/(state.far-state.near)));
  state.close.visibility=f; state.close.setEnabled(f>0);
  for(let j=0;j<state.rotors.length;j++) { const r=state.rotors[j]; r.mesh.rotation[r.axis]=(j%2? -1:1)*time*18; }
}

export function bus(scene, mat, i=0) {
  const b=new Batch(i+300), detail=new Batch(i+400), colors=[0x2f7aa0,0xcfa93a,0x3f8a5c,0xb0473a], paint=colors[((i%colors.length)+colors.length)%colors.length], pane=0x9fd8e8, trim=0xd9e0e2;
  b.slab(0,.020,0,.128,.092,.52,paint);
  b.slab(0,.112,0,.120,.016,.50,trim);
  b.slab(0,.012,0,.132,.020,.528,0x252d33);
  for(const s of [-1,1]) {
    for(let j=-3;j<=3;j++) b.slab(s*.0635,.060,j*.066,.004,.036,.052,j===0?0xf6e9b8:pane,6);
    b.slab(s*.0645,.030,.185,.003,.080,.05,0x273036);
    for(const z of [-.165,.165]) wheel(b,detail,s,z,.066);
    b.slab(s*.046,.036,.264,.024,.012,.004,0xfff0c2,15);
    b.slab(s*.046,.036,-.264,.022,.012,.004,0xff4a36,6);
  }
  detail.slab(0,.118,-.16,.06,.010,.05,0x8a9498);
  detail.slab(0,.110,.194,.10,.010,.012,0x394246);
  refine(detail,'car');
  const root=attach(b,scene,mat.surface,'bus-'+i), close=attach(detail,scene,mat.surface,'bus detail',root);
  states.set(root,{close,rotors:[],near:2.4,far:4.6}); return root;
}

export function limo(scene, mat, i=0) {
  const b=new Batch(i+500), detail=new Batch(i+600), paint=0x15191d, trim=0xc9a86a, pane=0x9fd4e4;
  b.slab(0,.018,0,.104,.036,.42,paint);
  b.slab(0,.054,0,.098,.030,.24,paint);
  b.slab(0,.050,.150,.096,.010,.122,paint);
  b.slab(0,.060,.150,.090,.004,.116,0x1d2327);
  for(const s of [-1,1]) {
    for(const z of [-.145,.145]) wheel(b,detail,s,z,.056);
    detail.slab(s*.0495,.058,.010,.002,.022,.26,pane,6);
    b.slab(s*.052,.046,-.01,.003,.004,.34,trim);
    b.slab(s*.040,.028,.212,.020,.008,.004,0xfff0c2,15);
    b.slab(s*.040,.028,-.212,.018,.008,.004,0xff4835,6);
  }
  detail.slab(0,.065,.010,.05,.006,.03,0x20272b);
  detail.slab(0,.086,-.070,.060,.004,.012,0x2a3237);
  refine(detail,'car');
  const root=attach(b,scene,mat.surface,'limo-'+i), close=attach(detail,scene,mat.surface,'limo detail',root);
  states.set(root,{close,rotors:[],near:2.4,far:4.6}); return root;
}

export function drone(scene, mat, i=0) {
  const b=new Batch(i+700), detail=new Batch(i+800);
  b.slab(0,0,0,.040,.014,.058,0x2b3338);
  b.slab(0,.014,-.006,.026,.008,.030,0x3b464d);
  b.slab(0,-.010,0,.020,.006,.030,0x1c2226);
  for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
    b.beam([dx*.016,.008,dz*.016],[dx*.056,.012,dz*.056],.0032,0x242b30);
    b.tube(dx*.056,.016,dz*.056,.026,.007,0x15191c,0,.026,10);
    detail.slab(dx*.056,.020,dz*.056,.040,.002,.004,0xa8b3b8,6);
  }
  b.slab(0,-.004,.032,.010,.008,.006,0xff4d5a,6);
  b.slab(0,.004,-.030,.014,.006,.004,0x62f6b3,6);
  refine(detail,'car');
  const root=attach(b,scene,mat.surface,'drone-'+i), close=attach(detail,scene,mat.surface,'drone detail',root);
  states.set(root,{close,rotors:[],near:2.4,far:4.6}); return root;
}
