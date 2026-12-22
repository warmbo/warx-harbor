// Local-coordinate vegetation. B is the always-visible lot batch; D is its near LOD.
const TAU = Math.PI * 2;
const palettes = {
  summer: { bark:[0x755038,0x896144,0x684936], leaf:[0x3f8142,0x55964b,0x6ea653,0x387343], grass:[0x698e42,0x91aa54,0x527a3d], litter:[0x9d8954,0xb0a268,0x705d42] },
  harbor: { bark:[0x493a30,0x574536,0x3e342d], leaf:[0x354e3e,0x46644b,0x527052,0x30483c], grass:[0x536c49,0x6d8053,0x435e47], litter:[0x746d52,0x8a8060,0x554e40] },
};
const pick=(arr,rand)=>arr[Math.floor(rand()*arr.length)];

// A tapered vertical five-sided trunk, without the redundant caps of Batch.tube.
function trunk(batch,x,z,h,color) {
  const r=h*.032;
  for(let j=0;j<5;j++) {
    const a=j*TAU/5, b=(j+1)*TAU/5;
    batch.face([x+Math.cos(a)*r,0,z+Math.sin(a)*r],
      [x+Math.cos(b)*r,0,z+Math.sin(b)*r],
      [x+Math.cos(b)*r*.55,h*.63,z+Math.sin(b)*r*.55],
      [x+Math.cos(a)*r*.55,h*.63,z+Math.sin(a)*r*.55],
      [Math.cos((a+b)/2),.1,Math.sin((a+b)/2)],color,24);
  }
}

// Each clump is a low-poly irregular diamond, open underneath to save triangles.
function clump(batch,x,y,z,rx,rz,ry,angle,color) {
  const ring=[];
  for(let j=0;j<5;j++) {
    const t=angle+j*TAU/5;
    ring.push([x+Math.cos(t)*rx,y,z+Math.sin(t)*rz]);
  }
  for(let j=0;j<5;j++) {
    const a=ring[j],b=ring[(j+1)%5],top=[x,y+ry,z];
    const mid=angle+(j+.5)*TAU/5;
    batch.face(a,b,top,top,[Math.cos(mid)*.7,.7,Math.sin(mid)*.7],color,25);
  }
}

export function broadleaf(B,D,a,b,h,r,summer) {
  const random=B.rand, pal=summer?palettes.summer:palettes.harbor;
  const rot=random()*TAU;
  trunk(B,a,b,h,pick(pal.bark,random));
  // Asymmetric radiating forks give the silhouette multiple distinct boughs.
  for(let j=0;j<5;j++) {
    const t=rot+j*TAU/5+(random()-.5)*.38;
    const reach=r*(.56+random()*.34), y=h*(.64+random()*.15);
    const tip=[a+Math.cos(t)*reach,y,b+Math.sin(t)*reach];
    B.beam([a,h*(.27+j*.035),b],tip,h*(.010-j*.0006),pick(pal.bark,random),24);
    const rx=r*(.39+random()*.13), rz=r*(.38+random()*.14);
    clump(B,tip[0],y-h*.055,tip[2],rx,rz,h*(.15+random()*.05),t,pick(pal.leaf,random));
    // Small leaf sprays break up the solid crown at close range.
    for(let q=0;q<4;q++) {
      const phi=t+(random()-.5)*1.4, dist=r*(.24+random()*.28);
      const x=tip[0]+Math.cos(phi)*dist,z=tip[2]+Math.sin(phi)*dist;
      const yy=y+h*(.02+random()*.09), size=r*(.10+random()*.08);
      D.face([x-size,yy,z],[x,yy+size*.6,z-size*.5],[x+size,yy,z],[x,yy-size*.25,z+size*.5],
        [0,.85,.53],pick(pal.leaf,random),25);
    }
  }
  clump(B,a,h*.78,b,r*.51,r*.49,h*.20,rot,pick(pal.leaf,random));
}

export function understory(D,summer) {
  const random=D.rand, pal=summer?palettes.summer:palettes.harbor;
  // Widely spaced clumps leave room for trunks and preserve the local lot boundary.
  for(let i=0;i<24;i++) {
    const x=(random()-.5)*.78,z=(random()-.5)*.78;
    for(let j=0;j<3;j++) {
      const t=random()*TAU, w=.004+random()*.003, h=.025+random()*.035;
      const dx=Math.cos(t),dz=Math.sin(t),lean=.009+random()*.012;
      D.face([x-dz*w,.002,z+dx*w],[x+dz*w,.002,z-dx*w],
        [x+dx*lean,h,z+dz*lean],[x+dx*lean,h,z+dz*lean],
        [dz,.35,-dx],pick(pal.grass,random),25);
    }
  }
  // Fern fronds fan out from a common center; tapered blade-like leaflets.
  for(let i=0;i<5;i++) {
    const x=(random()-.5)*.68,z=(random()-.5)*.68;
    for(let j=0;j<5;j++) {
      const t=j*TAU/5+random()*.35,dx=Math.cos(t),dz=Math.sin(t),len=.035+random()*.025;
      D.face([x,.005,z],[x-dz*.009+dx*len*.45,.025,z+dx*.009+dz*len*.45],
        [x+dx*len,.012,z+dz*len],[x+dz*.009+dx*len*.45,.025,z-dx*.009+dz*len*.45],
        [0,1,0],pick(pal.grass,random),25);
    }
  }
  for(let i=0;i<18;i++) {
    const x=(random()-.5)*.80,z=(random()-.5)*.80,t=random()*TAU;
    const dx=Math.cos(t)*.012,dz=Math.sin(t)*.012,w=.005;
    D.face([x-dx,.003,z-dz],[x-dz*w/.012,.004,z+dx*w/.012],
      [x+dx,.003,z+dz],[x+dz*w/.012,.004,z-dx*w/.012],
      [0,1,0],pick(pal.litter,random),25);
  }
  for(let i=0;i<5;i++) {
    const x=(random()-.5)*.72,z=(random()-.5)*.72,t=random()*TAU;
    D.beam([x,.004,z],[x+Math.cos(t)*.045,.006,z+Math.sin(t)*.045],.0015,pick(pal.bark,random),24);
  }
}
