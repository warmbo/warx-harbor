import {refine} from './refinements.mjs';
import { Batch } from './mesh.mjs';
import { cell, address } from './map.mjs';
import { squall, swell } from './storm.mjs';

const fleet = [
  ['Solstice','Hybrid container feeder',0xdf7347],
  ['Pelican','Autonomous survey catamaran',0xffbd42],
  ['Aurora','Electric hydrofoil ferry',0x40bfd2],
  ['Kestrel','Waterjet rescue launch',0xff6332],
];
const smooth=x=>x*x*(3-2*x);
const headings=[[0,1],[1,0],[0,-1],[-1,0]];

// One boat per unobstructed pier. Reserve every water cell of each corridor,
// including the turning area, so a second pier cannot send a boat across it.
export function routes(board){
  const busy=new Set(), result=[];
  const ports=board.tiles.filter(t=>t.model==='port'||t.model==='bay')
    .sort((a,b)=>a.model.localeCompare(b.model)||a.x-b.x||a.y-b.y);
  let cargo=0,small=0;
  for(const port of ports){
    const [dx,dz]=headings[port.turn], corridor=[];
    const reach=24;
    for(let j=1;j<=Math.ceil(reach+.45);j++){
      const x=port.x+j*dx,z=port.y+j*dz;
      const lot=cell(board,x,z),key=x+','+z;
      if((lot&&lot.model!=='water')||busy.has(key))break;
      corridor.push(key);
    }
    if(corridor.length<Math.ceil(reach+.45))continue;
    for(const k of corridor)busy.add(k);
    const type=port.model==='port'?[0,2][cargo++%2]:[1,3][small++%2];
    const [name,design,paint]=fleet[type];
    result.push({port,dx,dz,reach,type,name,design,paint,berth:port.name||`${port.model==='port'?'Cargo port':'Marina bay'} ${address(port)}`});
    if(result.length===8)break;
  }
  return result;
}

export function voyage(route,d){
  const {port,dx,dz,reach}=route, heading=Math.atan2(dx,dz);
  let range,yaw,state,wake=0;
  if(d<.37){
    const t=d/.37;range=reach-(reach-1.04)*smooth(t);yaw=heading+Math.PI-Math.PI*.5*smooth(Math.max(0,(t-.79)/.21));
    state='Inbound';wake=Math.sin(Math.PI*t);
  }else if(d<.53){range=1.04;yaw=heading+Math.PI*.5;state='Berthed'}
  else if(d<.9){
    const t=(d-.53)/.37;range=1.04+(reach-1.04)*smooth(t);yaw=heading+Math.PI*.5*(1-smooth(Math.min(1,t/.21)));
    state='Outbound';wake=Math.sin(Math.PI*t);
  }else{range=reach;yaw=heading-Math.PI*smooth((d-.9)*10);state='Turning'}
  return {x:port.x+dx*range,z:port.y+dz*range,yaw,state,wake};
}

function hull(b,x,width,length,color){
  // Tapered bow, red antifouling strip and flared topsides. Local +Z is forward.
  const stations=[[-.5,.7],[-.43,1],[.22,1],[.38,.72],[.5,.04]];
  const profiles=[[-.082,.56],[-.006,.86],[.019,.88],[.088,1]];
  const point=(i,j,side)=>[x+side*width*stations[i][1]*profiles[j][1],profiles[j][0]+(i===4?.025:0),stations[i][0]*length];
  for(let i=0;i<stations.length-1;i++){
    for(const side of [-1,1])for(let j=0;j<3;j++)b.face(point(i,j,side),point(i+1,j,side),point(i+1,j+1,side),point(i,j+1,side),[side,.1,i>1?.35:0],j===0?0x9a3f32:j===1?0xd8e3df:color);
    b.face(point(i,3,-1),point(i,3,1),point(i+1,3,1),point(i+1,3,-1),[0,1,0],0x667786);
  }
  for(const i of [0,4])b.face(point(i,0,-1),point(i,0,1),point(i,3,1),point(i,3,-1),[0,0,i?1:-1],color);
}
function vessel(scene,mat,route,id){
  const b=new Batch(180+route.type), {type,paint}=route;
  const twin=type===1||type===2,white=0xd9e3e4,dark=0x192e40;
  const length=[.98,.64,.87,.68][type];
  if(twin){for(const side of [-1,1])hull(b,side*.117,.055,length,paint);b.slab(0,.065,0,.292,.035,length*.69,white)}
  else hull(b,0,type===0?.17:.143,length,paint);
  const cab=(z,y,w,l)=>{
    b.slab(0,y,z,w,.062,l,white);b.slab(0,y+.062,z,w+.01,.056,l+.014,dark);b.slab(0,y+.118,z,w+.036,.02,l+.024,white);
    for(const s of [-1,1]){
      b.slab(s*(w/2+.012),y+.078,z,.006,.022,l*.88,0x65b5d0,6);
      b.slab(s*(w/2+.009),y+.125,z+l*.36,.022,.02,.02,s===1?0x62f6b3:0xff5234,6);
      for(let j=0;j<4;j++)b.slab(s*(w/2+.016),y+.063,z+l*(j/4-.375),.006,.055,.009,white);
    }
  };
  let mastZ=0,mastY=.24;
  if(type===0){
    cab(-.326,.127,.256,.14);b.slab(0,.088,-.326,.219,.05,.132,white);mastZ=-.33;mastY=.269;
    for(let row=0;row<3;row++)for(let col=0;col<3;col++)for(let tier=0;tier<(col+row===2?2:1);tier++){
      b.slab((col-1)*.092,.09+tier*.078,-.135+row*.168,.085,.074,.157,[0x507d94,0xc34f36,0xe1a552,0xc5d4da,0x247472][(col+row*3+tier)%5],8);
    }
    b.slab(-.08,.19,-.417,.065,.116,.045,dark);b.slab(-.08,.287,-.417,.066,.023,.046,paint);
  }else if(type===1){
    cab(.055,.10,.18,.19);mastZ=.05;
    for(const s of [-1,1])b.beam([s*.119,.09,-.21],[s*.102,.25,-.165],.012,paint);
    b.slab(0,.245,-.165,.226,.022,.04,paint);b.tube(0,.12,-.155,.043,.075,0x36a7be);
    b.tube(.056,.245,.045,.044,.045,white,0,.024,10);
  }else if(type===2){
    cab(-.02,.10,.266,.51);cab(.063,.24,.181,.238);mastZ=.08;mastY=.38;
    for(const s of [-1,1])for(const z of [-.25,.24])b.slab(s*.12,-.042,z,.12,.024,.079,dark);
    for(let i=0;i<4;i++)b.top(0,.245,-.245+i*.038,.22,.032,0x225585);
  }else{
    cab(-.045,.087,.184,.22);mastZ=-.085;mastY=.23;
    for(const s of [-1,1]){b.slab(s*.131,.079,-.04,.032,.039,.416,dark);b.tube(s*.066,.23,.023,.021,.024,0x57bbff,6);b.slab(s*.064,.088,-.25,.061,.061,.065,dark)}
    b.slab(0,.112,.17,.119,.024,.132,paint);
  }
  b.tube(0,mastY,mastZ,.009,.107,dark,0,.006,7);b.slab(0,mastY+.072,mastZ,.135,.012,.022,white);b.tube(0,mastY+.103,mastZ,.014,.019,0xffe9be,6);
  for(const s of [-1,1])b.beam([s*.113,.111,length*.29],[0,.139,length*.46],.005,white);
  refine(b,'ship'+type);
  const obj=b.mesh(scene,mat.surface,id);obj.isPickable=true;obj.metadata={actor:id};
  const halfBeam=twin?.172:(type===0?.17:.143);
  return {obj,hull:length,halfBeam};
}
export function shipping(scene,mat,board){
  return routes(board).map((route,i)=>{
    const id='S-'+String(i+1).padStart(2,'0');
    return {id,kind:'ship',name:route.name,route,...vessel(scene,mat,route,id),velocity:1/([58,44,47,38][route.type]*(route.reach-1.04)/(5.5-1.04)),d:[.31,.42,.36,.27,.61,.74,.49,.17][i]};
  });
}
export function floatVessel(a,time,env){
  const p=voyage(a.route,a.d),{x,z,yaw}=p,w=squall(env,time).wave;
  const dx=Math.sin(yaw),dz=Math.cos(yaw),sample=(f,r)=>swell(x+dx*f+dz*r,z+dz*f-dx*r,time,w);
  const fore=sample(.285,0),aft=sample(-.285,0),h=.5*sample(0,0)+.25*(fore+aft);
  a.state=p.state;
  const range=Math.hypot(x-a.route.port.x,z-a.route.port.y),fade=Math.max(0,Math.min(1,(a.route.reach-range)/6));
  const on=env.ships!==false&&fade>0.02;
  a.obj.setEnabled(on);a.obj.scaling.setAll(Math.max(.001,fade));a.obj.position.set(x,-.12+h,z);
  a.obj.rotation.set(Math.atan2(aft-fore,.57)*.68,yaw,Math.atan2(sample(0,.15)-sample(0,-.15),.3)*.55);
  a.wakeLevel=p.wake*fade;a.wakeDir=[Math.sin(yaw),Math.cos(yaw)];
}
