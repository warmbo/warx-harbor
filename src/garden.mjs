import {broadleaf,understory} from './canopy.mjs';
import {moorings} from './moorings.mjs';
import {refine} from './refinements.mjs';
import { Batch } from './mesh.mjs';
import { models, directions, cell } from './map.mjs';
import { gatewayGeometry } from './gateway.mjs';

const names = {
  water:'Water', road:'Country trail', plaza:'Village green', spire:'Hilltop castle',
  radio:'Lookout tower', hub:'Village hall', dome:'Roundhouse', loft:'Farmstead',
  vault:'Kitchen gardens', relay:'Windmill', fin:'Manor house', woods:'Pine grove',
  bloom:'Flower grove', pool:'Mill pond', shop:'Farm shop', block0:'Cottage',
  block1:'Country inn', block2:'Stone cottage', block3:'Barn', block4:'Watermill',
  block5:'Farmhouse', block6:'Village hall', block7:'Twin cottages', block8:'Manor',
  field:'Crop field', bush:'Berry bushes', fort:'Woodland fort', orchard:'Orchard',
  cottage:'Cottage', mill:'Windmill', pond:'Pond', trail:'Country trail', pine:'Pine grove',
  meadow:'Wildflower meadow', barn:'Barn',
};
export function displayName(model, theme = 'harbor') {
  return theme === 'meadow' ? (names[model] || models[model]?.name || model) : (models[model]?.name || model);
}

const kind = {
  spire:'fort', radio:'fort', hub:'cottage', dome:'cottage', loft:'cottage', vault:'field',
  relay:'mill', fin:'cottage', woods:'pine', bloom:'orchard', pool:'pond', shop:'barn',
  block0:'cottage', block1:'cottage', block2:'cottage', block3:'barn', block4:'mill',
  block5:'cottage', block6:'cottage', block7:'cottage', block8:'fort', plaza:'meadow',
};
const route = id => id === 'road' || id === 'trail';

// Countryside lots use a single pickable base batch and one optional detail child.
export function garden(scene, mat, m, tex, theme = 'meadow', initializeTexture = true) {
  const ground = new Batch(), meshes = [], lots = new Map(), anchors = new Map(), details = [];
  const ctx = tex.getContext(), size = tex.getSize().width;
  if (initializeTexture) { ctx.fillStyle = '#0000ff'; ctx.fillRect(0, 0, size, size); }
  const summer = theme === 'meadow';
  const grass = summer ? 0x83a858 : 0x394942;
  const soil = summer ? 0xb99563 : 0x55534a;
  const leaf = summer ? 0x4c974c : 0x304b3c;
  const lightLeaf = summer ? 0x78b957 : 0x496650;
  const trunk = summer ? 0x79563a : 0x41352c;
  for (const [ix, t] of m.tiles.entries()) {
    const x=t.x, z=t.y, conf=models[t.model];
    anchors.set(t.id, 0.08);
    if (conf.shape === 'sea') {
      // Only mark the outside channel, not every water square or a berth.
      if ((m.tiles.length===1 || Math.max(Math.abs(x),Math.abs(z))===7 && (ix%5===1)) && !m.tiles.some(p=>['port','bay'].includes(p.model)&&Math.hypot(x-p.x,z-p.y)<2))
        refine(ground,'water',theme,{x:x+.36,z:z+.34});
      continue;
    }
    if (['router','ingress','egress'].includes(t.model)) {
      const b = new Batch(ix * 7), top = gatewayGeometry(b, t.model, theme);
      const mesh = b.mesh(scene, mat.surface, t.id);
      mesh.position.set(x, 0, z); mesh.rotation.y = t.turn * Math.PI / 2;
      mesh.scaling.y = t.scale; mesh.metadata = { id: t.id }; mesh.isPickable = true;
      lots.set(t.id, mesh); meshes.push(mesh); anchors.set(t.id, top * t.scale);
      continue;
    }
    ground.slab(x,-0.157,z,0.9998,0.15,0.9998,summer?0x827659:0x48515a);
    ground.top(x,-0.006,z,1,1,grass,10);
    // Bake soft contact shadows into the shared ground texture, not one light per prop.
    function shadow(px,pz,r){if(!summer)return;const s=size/15,cx=(x+px+7.5)*s,cz=(z+pz+7.5)*s;
      const grad=ctx.createRadialGradient(cx,cz,0,cx,cz,r*s);grad.addColorStop(0,'#000000');grad.addColorStop(.57,'#000000cc');grad.addColorStop(1,'#00000000');ctx.fillStyle=grad;ctx.fillRect(cx-r*s,cz-r*s,2*r*s,2*r*s)}
    if (route(t.model)) {
      refine(ground,t.model,theme,{x,z});
      ground.top(x,0.001,z,0.38,0.38,soil,11);
      for (const [dx,dz] of directions) if (route(cell(m,x+dx,z+dz)?.model))
        ground.top(x+dx*0.34,0.001,z+dz*0.34,dx?0.32:0.38,dz?0.32:0.38,soil,11);
      continue;
    }
    const B=new Batch(ix*7), D=new Batch(ix*13), R=B.rand;
    const k=kind[t.model] || t.model;
    let top=0.1;
    if(['fort','cottage','barn','mill'].includes(k))shadow(.075,-.042,.55);
    if(summer&&k!=='pond')for(let j=0;j<15;j++){
     const a=(R()-.5)*.74,b=(R()-.5)*.74;
     if(k==='field'||(Math.abs(a)<.28&&Math.abs(b)<.28))continue;
     B.beam([a,0,b],[a+.009,.023+R()*.03,b],.0045,j%2?0x729c41:0xb5d257);
    }
    const tree=(a,b,h=0.46,pine=false,r=0.11) => {
      const angle=(t.turn||0)*Math.PI/2;
      shadow(a*Math.cos(angle)+b*Math.sin(angle)+.048,b*Math.cos(angle)-a*Math.sin(angle)-.026,r*1.75);
      if(!pine){broadleaf(B,D,a,b,h,r,summer);top=Math.max(top,h*1.03);return}
      B.tube(a,0,b,0.018,h*0.66,trunk,0,0.013,5);
      if (pine) {
        for (let j=0;j<3;j++) B.tube(a,h*(0.28+j*0.17),b,r*(1-j*0.15),h*0.43,j%2?lightLeaf:leaf,0,0,7);
      } else {
        B.tube(a,h*0.40,b,r,h*0.32,leaf,0,r*0.88,7);
        B.tube(a,h*0.72,b,r*0.88,h*0.18,lightLeaf,0,0,7);
      }
      for (let j=0;j<3;j++) {
        const u=(j-1)*r*0.55;
        D.tube(a+u,h*(0.53+0.07*(j%2)),b+r*0.45,0.022,0.055,lightLeaf,0,0,5);
      }
      // Branches and irregular outer foliage preserve the crown outline in both LODs.
      for(let j=0;j<6;j++){
        const phi=j*2.4+R()*.5, px=Math.cos(phi)*r,pz=Math.sin(phi)*r;
        const by=h*(.33+j*.057), col=j%3?leaf:lightLeaf;
        D.beam([a,by*.75,b],[a+px*.88,by,b+pz*.88],.0055,trunk);
        B.tube(a+px*.69,by,b+pz*.69,r*(pine?.37:.54),h*(pine?.22:.25),col,0,pine?0:r*.19,5);
        for(let l=0;l<3;l++)D.tube(a+px*(.73+l*.09),by+h*l*.027,b+pz*(.73+l*.09),r*.21,h*.105,l%2?col:lightLeaf,0,0,4);
      }
      top=Math.max(top,h*1.03);
    };
    const house=(wall,roof,height=0.3) => {
      const w=0.55,d=0.49,y=height;
      B.slab(0,0,0,w,height,d,wall);
      const a=w/2+0.025, b=d/2+0.025, peak=y+0.19;
      B.face([-a,y,-b],[0,peak,-b],[0,peak,b],[-a,y,b],[-0.57,0.82,0],roof,12);
      B.face([0,peak,-b],[a,y,-b],[a,y,b],[0,peak,b],[0.57,0.82,0],roof,12);
      B.face([-a,y,b],[a,y,b],[0,peak,b],[0,peak,b],[0,0,1],wall);
      B.face([-a,y,-b],[a,y,-b],[0,peak,-b],[0,peak,-b],[0,0,-1],wall);
      B.slab(0,0,0.253,0.095,0.16,0.012,0x78543b);
      for(const s of [-1,1]) {
        B.slab(s*0.18,0.13,0.253,0.09,0.075,0.012,0x97d6da,14);
        D.slab(s*0.18,0.13,0.261,0.008,0.075,0.008,0xf5e8c8);
        D.slab(s*0.18,0.162,0.261,0.09,0.008,0.008,0xf5e8c8);
        D.slab(s*0.18,0.11,0.27,0.10,0.018,0.025,0xa86445);
      }
      B.slab(0,peak-.014,0,.036,.02,.57,0x7c462d);
      for(const s of [-1,1]){B.slab(s*.27,0,.24,.019,y,.026,0x895736);B.slab(s*.17,y-.044,.256,.136,.019,.022,0xf5e6b3)}
      B.slab(-0.15,y+0.08,-0.1,0.06,0.16,0.06,0xb77959);
      top=peak;
    };
    const flowers=()=>{for(let i=0;i<12;i++){const a=(R()-.5)*.65,b=(R()-.5)*.65;D.slab(a,0,b,.008,.035,.008,0x528849);D.slab(a,.035,b,.025,.015,.025,[0xf5d15c,0xf6eef0,0xe98e9d][i%3]);}};
    if(k==='port'||k==='bay') {
      const cargo=k==='port',steel=0x384c58, rail=cargo?0xf9b347:0xc9e8eb;
      B.slab(0,0,0,.785,.035,.785,cargo?0x77888f:0x907567,8);
      for(let j=-3;j<=3;j++){
        B.tube(.11*j,.035,.35,.018,.046,steel,0,.022,7);
        B.top(.11*j,.037,.278,.06,.022,0xffda78,6);
      }
      if(cargo){
        for(const x of [-.24,.21]){
          for(const z of [-.16,.14])B.slab(x,.035,z,.04,.37,.04,rail);
          B.beam([x,.415,-.32],[x,.415,.36],.023,rail);
          B.beam([x,.41,.35],[x,.62,-.11],.008,steel);
          B.beam([x,.41,-.32],[x,.62,-.11],.009,steel);
          B.slab(x,.4,-.11,.024,.23,.024,rail);B.slab(x,.63,-.11,.026,.02,.026,0xff5925,6);
          B.slab(x,.27,.09,.104,.091,.112,steel);B.slab(x,.31,.097,.108,.033,.115,0x86dfff,6);
        }
        for(const z of [-.16,.14])B.beam([-.27,.4,z],[.24,.4,z],.022,rail);
        for(let j=0;j<3;j++)B.slab(0,.04,-.24+.13*j,.33,.096,.116,[0xc66042,0xd3bd86,0x26798b][j],23);
        D.beam([0,.41,.26],[0,.19,.26],.007,steel);D.slab(0,.18,.26,.18,.025,.03,rail);moorings(B,D);top=.67;
      }else{
        B.slab(-.09,.04,-.1,.47,.18,.31,0xe9e2cd);B.slab(-.09,.13,-.09,.48,.07,.32,0x365e72);B.slab(-.09,.22,-.1,.54,.04,.38,0x347985);
        for(let i=0;i<4;i++)B.tube(.26,.04+.112*i,-.15,.094-i*.01,.114,i%2?0xb73d2c:0xf2ebdc,0,.084-i*.01,12);
        B.tube(.26,.49,-.15,.089,.022,steel);B.tube(.26,.51,-.15,.054,.077,0xffedaf,6);B.tube(.26,.59,-.15,.081,.074,0x365564,0,0,10);
        for(const x of [-.31,-.07,.17])B.slab(x,.04,.18,.047,.026,.34,0xd4c394);top=.67;
      }
    } else if(k==='home') {
      shadow(.04,-.04,.53);house(summer?0xffeaca:0xbacbd2,summer?0x266763:0x213549,.36);
      // Solar array, radio aerial and illuminated circuit motif, not a service status.
      for(const s of [-1,1]){
        for(let j=0;j<4;j++)for(let i=0;i<3;i++){
          const x=.046+i*.08,z=-.208+j*.104,y=a=>.559-a*.633;
          B.face([x*s,y(x),z],[(x+.073)*s,y(x+.073),z],[(x+.073)*s,y(x+.073),z+.095],[x*s,y(x),z+.095],[s*.53,.84,0],i===1?0x236390:0x32587c);
        }
        B.beam([0,.36,.275],[s*.1,.437,.275],.009,0x75e7ff,6);
        B.slab(s*.1,.422,.274,.031,.031,.014,0xb1f4ff,6);
        B.slab(s*.28,.13,0,.015,.119,.31,0xffd390,14);
        for(let j=-1;j<2;j++)D.slab(s*.292,.13,j*.092,.01,.12,.008,0x304755);
      }
      B.tube(0,.55,-.19,.012,.16,0x53717e,0,.009,6);B.tube(0,.708,-.19,.023,.031,0x82edff,6,.02,8);
      B.top(0,.003,.32,.16,.146,0x8a999a);top=.75;
    } else if(k==='pine'||k==='orchard') {
      for(const a of [-0.21,0,0.21]) for(const b of [-0.21,0.08]) tree(a,b,0.42+R()*0.24,k==='pine',0.085);
      understory(D,summer);
      flowers();
    } else if(k==='bush') {
      for(const a of [-0.2,0,0.2]) for(const b of [-0.17,0.13]) {
        B.tube(a,0,b,.095,.13,leaf,0,.055,7);
        for(let j=0;j<3;j++) D.slab(a+(j-1)*.04,.09,b+.035,.018,.018,.018,0xb75f7a);
      }
      top=.13; flowers();
    } else if(k==='field') {
      B.top(0,.002,0,.765,.765,0xb48046);
      for(let j=-2;j<=2;j++)B.slab(j*.181,0,-.371,.023,.11,.023,0x996637);
      for(const h of [.04,.084])B.slab(0,h,-.371,.755,.016,.012,0xd4ad74);
      for(let i=-3;i<=3;i++) { B.slab(i*.1,.003,0,.055,.025,.67,(ix%3?0xdbad3d:0x75a644)); for(let j=-3;j<=3;j++) D.slab(i*.1,.028,j*.09,.014,.055,.014,(ix%3?0xffda71:0xcbd66a)); }
      top=.09;
    } else if(k==='pond') {
      B.tube(0,.001,0,.34,.012,0xb6c899,0,.34,18);
      B.tube(0,.013,0,.29,.006,0x69bbc1,0,.29,18);
      for(let i=0;i<6;i++) D.slab((R()-.5)*.46,.021,(R()-.5)*.35,.055,.003,.008,0xc8ece3);
      top=.08; flowers();
    } else if(k==='meadow') { flowers(); tree(-.20,-.18,.38,false,.09); }
    else if(k==='fort') {
      B.slab(0,0,0,.58,.32,.52,0xb2a188,13);
      for(const sign of [-1,1])for(const j of [-1,0,1]){
       B.slab(sign*.292,.16,j*.12,.008,.087,.022,0x3f3931);
       B.slab(j*.12,.21,sign*.263,.018,.072,.009,0x453e34);
      }
      if(t.model!=='fort'){
       const h=t.model==='radio'?.79:t.model==='spire'?.67:.5;
       B.slab(0,.32,0,.27,h-.32,.27,0xe4ce9f,13);B.tube(0,h,0,.19,.19,0x814835,0,0,8);top=h+.19;
      }
      for(const a of [-.29,.29]) for(const b of [-.26,.26]) {
        B.tube(a,0,b,.085,.43,0xbca989,13,.085,9);
        B.tube(a,.43,b,.10,.13,0xa85f4e,0,0,7);
      }
      B.slab(0,0,.267,.12,.18,.015,0x6d4e3a);
      for(let j=-2;j<=2;j++) D.slab(j*.1,.32,.245,.045,.05,.04,0xd4c5a2);
      top=Math.max(top,.56);
    } else if(k==='mill') {
      B.tube(0,0,0,.22,.43,0xf1dfba,0,.16,8);
      B.tube(0,.43,0,.22,.16,0xa75f48,0,0,8);
      B.slab(0,0,.18,.09,.15,.015,0x74543e);
      // Four sails remain within the plot footprint.
      for(const [a,b,w,h] of [[0,.18,.055,.18],[0,-.18,.055,.18],[.18,0,.18,.055],[-.18,0,.18,.055]])
        B.slab(a,.30+b-h/2,.225,w,h,.018,0xf4e6c4);
      B.tube(0,.29,.24,.025,.035,0x74543e,0,.025,6);
      top=.59;
    } else {
      const [wall,roof,rise]=({
        hub:[0xf0e0b8,0x446e7c,.43],loft:[0xe8cf9d,0x944333,.38],dome:[0xb1c7ba,0x476c68,.31],fin:[0xd7b886,0x5b637a,.52],shop:[0xa34c3b,0x744438,.31],
        block0:[0xc3dcbd,0x51746f,.27],block1:[0xf7dda6,0xa04c2e,.46],block2:[0xc6bba4,0x445564,.29],block3:[0xcc6e58,0x7e4634,.39],block5:[0xffebba,0x836452,.35],block6:[0xd4d9d0,0x965a4e,.42],block7:[0xf2c28d,0x80504b,.32],barn:[0xb65e4e,0x775747,.34]
      })[t.model]||[0xf0deb2,0xb5664c,.29];
      house(wall,roof,rise);
      for(const sign of [-1,1]){
       for(const row of (rise>.4?[.10,.27]:[.115]))for(const col of [-.125,.125]){
        B.slab(sign*.278,row,col,.012,.085,.085,0x6197a4);
        D.slab(sign*.286,row+.038,col,.008,.008,.11,0xffe5ad);
        D.slab(sign*.286,row,col,.008,.085,.009,0xffe5ad);
       }
       if(k==='barn')B.beam([-.24,.05,sign*.249],[.24,rise-.04,sign*.249],.01,0xffe0b5);
      }
      flowers();
    }
    refine(B,t.model,theme,{kind:k});
    const mesh=B.mesh(scene,mat.surface,t.id); mesh.position.set(x,0,z); mesh.rotation.y=(t.turn||0)*Math.PI/2;
    mesh.scaling.y = t.scale ?? 1;
    mesh.metadata={id:t.id}; mesh.isPickable=true; lots.set(t.id,mesh); meshes.push(mesh); anchors.set(t.id,top * mesh.scaling.y);
    if(D.p.length) { const detail=D.mesh(scene,mat.surface,t.id+'-detail'); detail.parent=mesh; detail.setEnabled(false); meshes.push(detail); details.push({mesh:detail,x,z,near:false}); }
  }
  tex.update(false);
  if(ground.p.length) meshes.push(ground.mesh(scene,mat.surface,'countryside ground'));
  function updateLOD(eye) {
    for(const d of details) { const dx=eye.x-d.x,dz=eye.z-d.z, distance=dx*dx+dz*dz+(eye.y||0)**2; const near=d.near?distance<36:distance<25; if(near!==d.near){d.near=near;d.mesh.setEnabled(near);} }
  }
  return {lots,meshes,anchors,updateLOD};
}