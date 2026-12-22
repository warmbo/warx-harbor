import geometry from './refined.json' with {type:'json'};
import models from '../models.json' with {type:'json'};
// Native Blender local frames are quantized, then instanced into the existing draw batches.
export function refine(batch,key,theme='harbor',opts={}){
 if(!['harbor','meadow'].includes(theme)||(!Object.hasOwn(models,key)&&!Object.hasOwn(geometry,key)))return false;
 const summer=theme==='meadow', scaleY=opts.scaleY??1;
 if(!Number.isFinite(scaleY)||scaleY<=0)throw RangeError('Invalid scale');
 const h=opts.height??models[key]?.height??0;
 const part=(name,x=0,y=0,z=0,s=1)=>{
  for(const [color,channel,vertices,faces] of geometry[name]){
   const r=(color>>16)/255,g=((color>>8)&255)/255,b=(color&255)/255;
   const tint=summer&&channel===0?[1.04,1.06,.94]:[1,1,1];
   for(const [a,c,d,nx,ny,nz]of faces){
    const j=batch.p.length/3, length=Math.hypot(nx,ny/scaleY,nz)||1;
    for(const id of [a,d,c]){
     const v=vertices[id];batch.p.push((opts.x??0)+x+v[0]*s/1e5,(y+v[1]*s/1e5)*scaleY,(opts.z??0)+z+v[2]*s/1e5);
     batch.n.push(nx/length,ny/scaleY/length,nz/length);batch.c.push(r*tint[0],g*tint[1],b*tint[2],channel);batch.u.push(v[0]/1e5,v[2]/1e5);
    }
    batch.i.push(j,j+1,j+2);
   }
  }
 };
 if(['router','ingress','egress','airship','drone','car','ship0','ship1','ship2','ship3'].includes(key))part(key);
 else if(key==='water')part('buoy');
 else if(key==='trail'){part('stone',.30,.001,-.27,.66);part('lantern',-.304,.005,-.242,.93)}
 else if(key==='road')summer?part('stone',.30,0,-.27,.66):part('drain',.248,.004,-.224);
 else if(key==='port'){part('crate',-.115,.038,.149,.94);part('crate',.025,.038,.145,.81)}
 else if(key==='bay'){part('bench',-.204,.038,.125,.76);part('lantern',.32,.035,.18)}
 else if(key==='home'||opts.kind==='cottage'||opts.kind==='barn'||['barn','cottage'].includes(key)){part('cottage',0,0,.26);part('lantern',.116,.001,.32,.84)}
 else if((opts.kind||key)==='fort'){part('door',0,0,.279,.88);part('lantern',.135,.32,.18,.86)}
 else if((opts.kind||key)==='mill'){part('stone',.18,0,-.18);part('crate',-.24,0,-.065,.83)}
 else if((opts.kind||key)==='pond'){part('stone',.042,.009,.302,.84);part('stone',-.208,.009,-.234,.87)}
 else if((opts.kind||key)==='field'){part('crate',-.31,.032,.305,.71)}
 else if(key==='plaza'){part('bench',.17,.002,-.22);part('lantern',-.24,.003,-.22)}
 else if(['pine','woods','bush','bloom','orchard','meadow'].includes(key)){part('hedge',.12,0,.27);part('stone',-.16,0,.223,.74)}
 else if(summer)part('cottage',0,0,.26);
 else switch(models[key]?.shape){
  case 'tower':part('fan',.144,h+.027,.179,.82);part('door',0,0,.337);break;
  case 'office':part('fan',.193,h+.024,.187);part('door',0,0,.34);break;
  case 'twins':part('fan',-.18,h+.024,.16);part('door',0,0,.34);break;
  case 'steps':part('fan',.194,h*.71+.026,.078,.65);part('door',0,0,.369);break;
  case 'tank':part('crate',0,0,0,.8);part('lantern',0,.001,.36);break;
  case 'depot':part('crate',.156,0,.397);part('crate',.30,0,.4,.93);break;
  case 'plant':part('fan',-.23,h+.024,.192);part('door',-.1,0,.375);break;
  default:part('door',0,0,.414,.89);for(const side of [-1,1])part('lantern',side*.33,.22,.314,.82);
 }
 // Distinguish related landscape recipes with their own foreground landmarks.
 if(key==='woods')part('bench',-.11,.003,.308,.92);
 if(key==='bloom')part('lantern',.263,.003,.266,1.45);
 if(summer){
  if(key==='pool')part('bench',-.04,.01,-.325,.88);
  if(key==='relay')part('hedge',.214,0,.258);
  if(key==='block4')part('lantern',-.238,.005,.249,1.55);
  if(key==='vault')part('crate',-.18,.032,.305,.94);
 }
 return true;
}
