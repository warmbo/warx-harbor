import {Texture} from '@babylonjs/core/Materials/Textures/texture.js';
import tiles from './breakwater.json' with {type:'json'};
import {squall,waves} from './storm.mjs';
import {lighting} from './lighting.mjs';
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture.js";
import { Color4 } from "@babylonjs/core/Maths/math.color.js";
import { Vector2, Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.js";
import "@babylonjs/core/Rendering/renderingGroup.js";
import "@babylonjs/core/Engines/Extensions/engine.renderTarget.js";
// Vertex colour carries the surface ID in w; UVs are in tile units, not pixels.
const vertexSource = `precision highp float;
attribute vec3 position, normal; attribute vec2 uv; attribute vec4 color;
uniform mat4 world, view, viewProjection; uniform float mirror;
varying vec4 paint;varying vec3 P,N;varying vec2 U;varying vec4 clip;
void main(){
 P=(world*vec4(position,1.)).xyz;N=mat3(world)*normal;U=uv;paint=color;
 vec3 p=P; if(mirror>0.)p.y=-.24-p.y;
 if((color.a>8.5 && color.a<9.5)||(color.a>15.5&&color.a<16.5)){p+=vec3(view[0].x,view[1].x,view[2].x)*uv.x*normal.x+vec3(view[0].y,view[1].y,view[2].y)*uv.y*normal.y;}
 clip=viewProjection*vec4(p,1.);gl_Position=clip;
}`;
// One vertex per sample: only the sea program evaluates the wave spectrum.
const seaVertex = vertexSource.replace('uniform float mirror;', 'uniform float mirror, time, wave;\nuniform vec4 wakeA[8],wakeB[8];uniform float wakeCount;').replace('vec3 p=P;', `
 float amp=mix(min(.09,wave),wave,smoothstep(7.55,10.15,max(abs(P.x),abs(P.z))));
 float elevation=0.;vec2 slope=vec2(0.);
 ${waves.map(([x,z,s,w])=>`{vec2 k=vec2(${x},${z});float a=dot(k,P.xz)-time*${s};elevation+=${w}*sin(a);slope+=${w}*cos(a)*k;}`).join('')}
 P.y+=elevation*amp;N=normalize(vec3(-slope.x*amp,1.,-slope.y*amp));paint.r=elevation;
 // Slight wake physics: sea vertices lift mildly into a stem swell, Kelvin ridges and a crest train aft,
 // masked away from the hull so lifted water never washes over the vessel.
 float wlift=0.;
 for(int wi=0;wi<8;wi++){
  if(float(wi)>=wakeCount)break;
  vec4 A=wakeA[wi];vec4 B=wakeB[wi];
  vec2 dd=A.zw;vec2 rel=P.xz-A.xy;float f=dot(rel,dd);float l=dot(rel,vec2(-dd.y,dd.x));float al=abs(l);
  float hx=B.z,span=B.y,w0=B.w,ampw=B.x;
  float t=hx-f;
  if(ampw>.001&&t>-.3&&t<span){
   float reachv=1.-smoothstep(span*.55,span,t);
   float hullm=smoothstep(.94,1.32,length(vec2(f/hx,al/max(w0*.95,.04))));
   float bow=exp(-pow((f-hx*1.02)/(hx*.9),2.))*exp(-pow(al/(w0*1.2+.08),2.));
   float aft=t-2.*hx;
   float trough=step(0.,aft)*exp(-pow((aft-.22)/(w0*1.2+.32),2.))*exp(-pow(al/(w0*1.05+.18),2.));
   float arm=al-t*.353;
   float ridge=exp(-pow(arm/(.16+.075*t),2.))*exp(-t*.34)*smoothstep(-.08,.4,t);
   float trans=sin(aft*9.-time*2.6)*exp(-pow(al/(w0+aft*.2+.14),2.))*exp(-aft*.38)*step(0.,aft);
   wlift+=ampw*reachv*hullm*(bow*.075+trough*.055+ridge*.07+trans*.026);
  }
 }
 wlift*=.35+.65*smoothstep(7.3,10.2,max(abs(P.x),abs(P.z)));
 P.y+=wlift;
 vec3 p=P;`);
const common = `precision highp float;
varying vec4 paint;varying vec3 P,N;varying vec2 U;varying vec4 clip;
uniform vec3 eye;uniform float time,mirror,daylight,night,warmth,fogAmount,wetness,meadow,flash,gale;
uniform vec3 sunDir,skyTint,spotPos,spotDir;uniform float spotPower;
uniform sampler2D shadowMap;uniform mat4 shadowMatrix;uniform float shadowStrength;
float shadowAt(vec3 p,vec3 n){
 vec4 h=shadowMatrix*vec4(p,1.);vec3 q=h.xyz/h.w*.5+.5;
 if(q.x<=0.||q.x>=1.||q.y<=0.||q.y>=1.||q.z<=0.||q.z>=1.)return 1.;
 float bias=.00026+.00089*(1.-abs(dot(normalize(n),normalize(sunDir))));float s=0.,weight=0.;
 vec2 sub=fract(q.xy*2048.)-.5;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
  vec4 d=texture2D(shadowMap,q.xy+vec2(float(x),float(y))/2048.);
  float z=dot(d,vec4(1.,1./255.,1./65025.,1./16581375.));vec2 w=max(vec2(0.),1.55-abs(vec2(float(x),float(y))-sub));
   s+=w.x*w.y*step(q.z-bias,z);weight+=w.x*w.y;
 }return 1.-shadowStrength*(1.-s/weight);
}
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float mist(vec2 p){return .53*noise(p)+.27*noise(p*2.2)+.14*noise(p*4.9)+.06*noise(p*11.);}
vec3 grade(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.24);c=max(c,0.);vec3 s=clamp(c*1.14-.05,0.,1.45);return mix(c,s,.60);}
vec3 haze(vec3 col,vec3 p){float d=length(eye-p);float edge=smoothstep(8.,24.,length(p.xz));float fog=fogAmount*(1.-.64*daylight);float f=1.-exp(-d*(.003+fog*fog*.032+edge*.037));float low=exp(-max(p.y,0.)*1.6)*fog*.045;return grade(mix(col,skyTint,clamp(f+low+edge*.28,0.,.95)));}
`;
const solid =
  common +
  `
uniform sampler2D detailColor,detailSurface,wharf;
// Guttered world-space materials, separate from the on-demand prop atlas.
vec3 fabric(vec2 uv,vec2 origin,float width){
 vec2 s=fract(uv);vec2 edge=min(s,1.-s);
 vec2 grad=fwidth(uv);float blur=smoothstep(.018,.22,max(grad.x,grad.y));
 vec2 at=(origin*256.+8.5+s*(width*256.-17.))/1024.;
 vec3 albedo=texture2D(wharf,at).rgb;
 return mix(albedo,texture2D(wharf,(origin+width*.5)*.25,4.).rgb,blur);
}
uniform sampler2D stains;uniform vec3 headPositions[10],headDirections[10];uniform float headCount;
void main(){
 float k=paint.a;vec3 base=paint.rgb,n=normalize(N),v=normalize(eye-P);float up=max(n.y,0.);
 float rough=.75;
 if(k>16.5&&k<19.5){
  // Derive the frame from projected edges, retaining mirrored UV islands. V points down in the atlas.
  vec3 dpX=dFdx(P),dpY=dFdy(P);vec2 dX=dFdx(U),dY=dFdy(U);
  vec3 surf=texture2D(detailSurface,U).rgb;
  base=texture2D(detailColor,U).rgb;rough=clamp(surf.b,.06,1.);
  vec2 delta=(surf.rg*2.-1.)*vec2(1.,-1.);
  vec3 T=dpX*dY.y-dpY*dX.y,B=dpY*dX.x-dpX*dY.x;
  float orient=sign(dX.x*dY.y-dX.y*dY.x);
  T*=inversesqrt(max(dot(T,T),1.e-24));B*=inversesqrt(max(dot(B,B),1.e-24));
  n=normalize(n*sqrt(max(.15,1.-dot(delta,delta)))+orient*(T*delta.x+B*delta.y)*1.18);
  up=max(0.,n.y);
 }
 vec3 key=normalize(sunDir);float side=max(0.,dot(n,key));
 float grime=noise(U*29.)*.07+noise(U*6.)*.15+hash(floor(P.xz*470.))*.07;
 vec3 skyDiff=skyTint*vec3(.64,.84,1.08);
 vec3 ambient=mix(vec3(.24,.30,.42),mix(vec3(.56,.64,.72),skyDiff,.72)+vec3(.10,.11,.12),daylight);
 vec3 direct=mix(vec3(.24,.31,.44),mix(vec3(.88,.84,.74),vec3(1.,.50,.20),warmth),daylight);
 float shade=shadowAt(P,n);vec3 c=base*(ambient+direct*side+vec3(.17,.155,.14)*daylight*(1.-up)+up*.12-grime*(1.-meadow*.5))*mix(1.,shade,.95);
 if(k>16.5&&k<19.5){
  float gloss=clamp(1.-rough+wetness*.38,.02,.95);
  float rim=pow(1.-clamp(dot(n,v),0.,1.),4.);
  float highlight=pow(max(0.,dot(reflect(-v,n),key)),mix(10.,105.,gloss));
  vec3 hemi=ambient*(.71+.34*n.y)+vec3(.052,.036,.022)*(1.-up);
  c=base*(hemi+direct*side*.92)*mix(.47,1.,shade)*(1.-.20*wetness);
  c+=direct*highlight*(.06+gloss*.56)*shade+skyTint*(.03+.46*gloss)*rim;
  if(k>17.5){
    vec4 spill=texture2D(stains,(P.xz+7.5)/15.);
    c*=.51+.49*spill.b;c+=night*(vec3(.94,.49,.15)*spill.r+vec3(.31,.66,.91)*spill.g);
  }
 }
 if(k>19.5){
  if(k<25.5)base*=mix(.82,1.16,hash(floor(P.xz*.57)+floor(P.y*.41)));
  vec2 wall=vec2(abs(n.x)>abs(n.z)?P.z:P.x,-P.y);
  if(up>.6)wall=P.xz;
  float grain=hash(floor(P.xz*467.));
  float edge=1.-smoothstep(.0,.14,P.y);
  if(k<20.5){
   vec3 brick=fabric(wall*6.,vec2(0.),2.);
   base=brick*vec3(.91,.85,.79)*(.86+.14*noise(wall*7.))*(1.-.32*edge);
  }else if(k<21.5){
   float shine=pow(1.-clamp(abs(dot(n,v)),0.,1.),3.);
   vec2 pane=floor(wall*vec2(24.,16.));
   base=mix(vec3(.105,.18,.22),skyTint,.26+shine*.42)*(.66+.34*noise(wall*vec2(90.,6.)));
   base+=vec3(.70,.42,.18)*night*step(.36,hash(pane));
  }else if(k<22.5){
   vec3 rock=fabric(vec2(P.x+.47*P.z,P.z-.42*P.x-P.y)*2.8,vec2(0.,2.),2.);
   base=mix(base,rock,.76)*(.52+.45*smoothstep(-.12,.025,P.y));
  }else if(k<23.5){
   vec3 oxide=fabric(wall*4.6,vec2(3.,2.),1.);
   base=mix(base,oxide,.20+.52*smoothstep(.47,.78,noise(wall*vec2(34.,8.))));
  }else if(k<24.5){
   base=fabric(vec2((P.x+P.z)*7.,-P.y*3.),vec2(2.,2.),1.)*vec3(.83,.81,.76);
  }else if(k<25.5){
   float leaf=noise((P.xz+vec2(.75,-.4)*P.y)*110.);
   base*=.68+.60*leaf+.13*grain;
  }else{
   vec2 q=P.xz;
   vec3 asphalt=fabric(q*.93,vec2(2.,0.),2.);
   if(k<26.5){
    base=asphalt*vec3(.52,.61,.66);
    float pool=smoothstep(.61,.71,noise(q*vec2(4.,8.))*.66+noise(q*21.)*.34)*(.11+.89*wetness);
    base=mix(base,skyTint*(.22+.54*pow(1.-abs(dot(n,v)),2.)),pool);
   }else if(k<27.5){base=fabric(q*3.1,vec2(2.,3.),1.)*.71;}
   else if(k<28.5){base=mix(asphalt*.58,base,.25+.72*smoothstep(.15,.57,noise(q*95.)*.72+grain*.28));}
   else base*=.74+.38*grain;
  }
  c=base*(ambient+direct*side*.84+up*.085)*mix(.23,1.,shade);
  if(k>25.5){vec4 dirt=texture2D(stains,(P.xz+7.5)/15.);c*=.47+.53*dirt.b;
   c+=vec3(1.,.55,.26)*dirt.r*night+vec3(.32,.62,.85)*dirt.g*night;
   c+=wetness*skyTint*.39*pow(1.-abs(dot(n,v)),3.);}
 }
 vec3 headlights=vec3(0.);
 if(night>.001&&P.y<1.1)for(int j=0;j<10;j++){
   if(float(j)>=headCount)break;
   vec3 delta=P-headPositions[j];float d2=dot(delta,delta);if(d2>4.84)continue;
   vec3 axis=headDirections[j];float reach=dot(delta,axis);if(reach<=0.)continue;
   float lateral=abs(dot(delta.xz,vec2(axis.z,-axis.x)));
   // Shallow dipped core with an upper spill on non-horizontal receivers.
   float wall=1.-smoothstep(.22,.81,abs(n.y));
   float vert=delta.y+mix(.092,-.042,wall)*reach;
   float width=.028+.245*reach;
   float beam=(1.-smoothstep(.28,1.,length(vec2(max(0.,lateral-.04),vert*mix(1.68,.93,wall)))/width));
   float fall=pow(max(0.,1.-reach/2.2),2.);
   float facing=max(0.,dot(n,-delta*inversesqrt(max(d2,.0001))));
   headlights+=vec3(1.,.855,.61)*beam*fall*(.32+facing*.46)*night;
 }
 if(up>.65 && k<5.5 && wetness>.01){
   vec2 pool=P.xz*6.;float age=fract(time*1.45+hash(floor(pool)));
   float ring=abs(length(fract(pool)-.5)-.46*age);
   c+=skyTint*wetness*(1.-age)*(1.-smoothstep(.0,.045,ring))*.29*(1.-smoothstep(3.,11.,length(eye-P)));
 }
 if(k<16.5)c+=pow(max(.0,dot(reflect(-v,n),key)),36.)*vec3(.16,.185,.2);
 if(k>3.5&&k<5.5){c*=1.-wetness*.2;c+=wetness*up*skyTint*pow(1.-abs(dot(n,v)),3.)*.65;}
 if(k>0.5&&k<3.5){
   vec2 grid=U*vec2(k<1.5?24.:k<2.5?28.:18.,k<1.5?15.:k<2.5?17.:11.);
   vec2 f=fract(grid),i=floor(grid);float a=hash(i+37.),b=hash(i*7.05+31.),band=hash(vec2(i.y,floor(i.x/5.)));
   vec2 block=floor(P.xz+.5),seed=i+block*139.;
   float timer=time/17.+hash(seed)*31.,period=floor(timer);
   float old=step(.17,hash(seed+vec2(period-1.,(period-1.)*.37)));
   float switching=mix(old,step(.17,hash(seed+vec2(period,period*.37))),smoothstep(0.,.05,fract(timer)));
   float lit=step(k<2.5?.60:.66,a+band*.19)*switching;
   float glass=smoothstep(.02,.13,f.x)*(1.-smoothstep(.88,.99,f.x))*smoothstep(.09,.23,f.y)*(1.-smoothstep(.85,.96,f.y));
   float glint=pow(1.-abs(dot(n,v)),3.);float streak=noise(vec2(U.x*8.,U.y*.83));
   vec3 window=vec3(.021,.045,.065)+vec3(.12,.2,.23)*(streak*.6+glint*.7)*(.45+side);
   window+=vec3(.02,.03,.048)*b;window*=.75+.25*step(.42,f.y);
   // Mostly white/yellow interior light, with occasional blue, yellow, green or red lamps in random spots.
   vec3 warm=mix(vec3(1.,.80,.50),vec3(1.,.93,.80),b);
   float pick=hash(i*1.37+vec2(11.,23.));
   vec3 glow=(pick<.032?vec3(1.,.15,.09):pick<.062?vec3(.12,.79,.28):pick<.094?vec3(.15,.50,1.):pick<.13?vec3(1.,.80,.14):warm)*(.42+.70*b);
   float blind=smoothstep(.14,.29,f.y)*(1.-.49*step(b*.9+.12,f.y));
   window+=glow*lit*blind*(.96+.04*sin(time*.33+43.*a))*(1.-daylight)*(.85+.15*step(.12,fract(f.x*3.)))*1.12;
   c=mix(c,window,glass)+lit*.13*glow*(1.-daylight);
   c*=.58+.42*smoothstep(.03,.55,P.y);c+=vec3(.09,.038,.009)*exp(-abs(P.y-.13)*5.);
 }else if(k>3.5&&k<4.5){
   vec2 q=P.xz;float lines=max(step(.976,fract(q.x*8.)),step(.976,fract(q.y*8.)));
   c*=1.-.35*lines; c+=vec3(.036,.049,.063)*noise(q*23.);
 }else if(k>4.5&&k<5.5){
   vec2 q=P.xz;float r=mist(q*vec2(3.2,7.));float speckle=noise(q*145.);
   c*=.655+.38*speckle;c+=vec3(.04,.061,.082)*smoothstep(.24,.72,r)*shade;
   vec4 dirt=texture2D(stains,(q+7.5)/15.);c=c*(.25+dirt.b*.75)+vec3(1.,.49,.16)*dirt.r*(.47+.53*speckle)*night+vec3(.3,.67,.78)*dirt.g*night;
 }else if(k>5.5&&k<6.5){c=base*(.16+.84*night);}
 else if(k>6.5&&k<7.5){c=base*(.56+.44*smoothstep(.01,.5,P.y));}
 else if(k>7.5&&k<8.5){float f=fract(U.x*38.);c*=.78+.22*smoothstep(.03,.11,f);}
 if(k<5.5||k>7.5)c*=mix(.84+.16*smoothstep(.0,.28,P.y),1.,meadow);
 if(k>9.5&&k<11.5){
   vec2 q=P.xz; float d=noise(q*6.)*.11+noise(q*22.)*.095+noise(q*118.)*.16;
   c*=.83+d; if(k<10.5){c*=vec3(.91,1.03,.79); c*=.69+.31*texture2D(stains,(q+7.5)/15.).b;}
   else c+=vec3(.11,.083,.054)*smoothstep(.78,.89,noise(q*69.));
 }
 if(k>11.5&&k<12.5){vec2 shingle=vec2(U.x*12.,U.y*8.);shingle.x+=.5*mod(floor(shingle.y),2.);c*=.87+.13*hash(floor(shingle))+.095*smoothstep(.0,.2,fract(shingle.y));}
 if(k>12.5&&k<13.5){vec2 brick=vec2((P.x+P.z)*12.,P.y*23.);brick.x+=.5*mod(floor(brick.y),2.);vec2 seam=fract(brick);c*=.81+.16*hash(floor(brick))+.09*smoothstep(.0,.07,min(seam.x,seam.y));}
 if(k>13.5&&k<14.5)c=mix(c,vec3(1.,.62,.24),night*step(.18,hash(floor(P.xz*3.)+floor(time/21.+hash(floor(P.xz))))));
 if(k>14.5&&k<15.5)c=mix(base*.19,base,night);
 if(k<5.5||k>7.5)c+=headlights*(base+.36);
 vec3 srel=P-spotPos;float slen=length(srel);vec3 sdir=srel/max(slen,.0001);
 float sd=dot(sdir,normalize(spotDir));float scone=smoothstep(.70,.995,sd);scone*=scone;
 float sfall=1./(1.+slen*slen*.028);
 c+=base*vec3(.76,.88,1.)*scone*sfall*(.20+.80*night)*spotPower*1.1*(.45+.55*max(0.,dot(n,-sdir)));
 c+=flash*vec3(.28,.34,.43)*(.12+.62*up+.3*side);
 gl_FragColor=vec4(haze(c,P),1.);
}`;
const sand=common+`
uniform sampler2D wharf;
void main(){
 vec2 q=P.xz;vec3 grit=texture2D(wharf,(vec2(776.5)+fract(q*.91)*239.)/1024.).rgb;
 float ridge=.84+.12*sin(37.*q.y+noise(q*3.)*4.)+.10*noise(q*83.);
 vec3 c=mix(vec3(.025,.048,.054),grit*vec3(.51,.52,.44),.34+.66*U.x);
 gl_FragColor=vec4(haze(c*ridge*(.33+.67*daylight),P),1.);
}`;
const sea =
  common +
  `
uniform sampler2D reflection,foamTex;uniform float edit;uniform vec4 wakeA[8],wakeB[8];uniform float wakeCount;
void main(){
 vec2 q=P.xz;vec2 st=clip.xy/clip.w*.5+.5;
 float d=length(eye-P)-length(eye);vec3 V=normalize(eye-P);
 vec2 w=q*vec2(3.,14.);float a=mist(w+vec2(time*.064,time*.35));float b=noise(w*3.+vec2(time*.26,time*.49));float r=a*.71+b*.29;
 float grain=noise(q*vec2(16.,108.)+time*.63);
 vec2 shift=vec2(b-.5,r-.5)*vec2(.019,.075);shift.y+=(grain-.5)*.018;
 shift+=N.xz*(.036+.061*gale);
 vec3 rdir=reflect(-V,normalize(N));float ry=clamp(rdir.y,0.,1.);
 vec3 skyReflect=mix(skyTint,mix(vec3(.012,.022,.05),vec3(.13,.36,.72),daylight),smoothstep(0.,.8,ry));
 skyReflect+=vec3(1.,.74,.40)*pow(max(0.,dot(rdir,sunDir)),180.)*daylight*1.6;
 vec3 refl=mix(texture2D(reflection,clamp(st+shift,.002,.998)).rgb,skyReflect,.72);
 // Occlusion attenuates incident light, never the reflected sky or emissive shoreline.
 float light=shadowAt(P,vec3(0.,1.,0.));
 float visibility=mix(1.,light,daylight*(1.-gale*.58)*smoothstep(.02,.13,sunDir.y));
 float fresnel=pow(1.-clamp(V.y,0.,1.),3.);
 vec3 c=vec3(.017,.036,.051)+vec3(.074,.105,.124)*(r*r+grain*.14);
 c+=vec3(.09,.13,.15)*pow(smoothstep(.36,.95,r),4.);
 c+=vec3(.036,.052,.073)*smoothstep(-4.,6.,d);
 c=mix(c,vec3(.03,.43,.56)+vec3(.11,.2,.19)*(r+grain*.2)+pow(r,4.)*.26,daylight*meadow);
 float shimmer=pow(max(0.,dot(reflect(-V,normalize(vec3((b-.5)*.35,1.,(grain-.5)*.35))),sunDir)),52.);
 c*=mix(.59,1.,visibility);
 c+=refl*mix((.23+.25*grain)+.32*fresnel,.24,daylight*meadow);
 c+=visibility*shimmer*mix(vec3(.21,.34,.50),vec3(1.,.75,.41),daylight)*(.15+.50*r);
 c+=daylight*vec3(.035,.069,.062)*U.x*visibility;
 float shoal=smoothstep(.91,.999,U.x)*smoothstep(.57,.85,grain*.5+b*.5);
 c+=shoal*vec3(.20,.25,.23)*(.32+gale);
 float lip=smoothstep(.962,.998,U.x)*(.35+.65*noise(q*24.+time*.8));
 c+=vec3(.34,.46,.50)*lip*(.22+.30*daylight+gale*.35);
 vec3 normal=normalize(N);float crest=smoothstep(.41,.88,paint.r+.55*(r-.52));
 float froth=min(1.4,crest*smoothstep(.2,.65,grain*.5+b*.65)*gale);
 c+=vec3(.06,.14,.2)*gale*(.5+.5*dot(normal,normalize(vec3(.6,.4,.8))));
 // Vessel wake: a narrow churned trail behind the stern and two Kelvin arms from the stem, built on the
 // ambientCG Foam002 (CC0) foam lace, masked out of the hull footprint and fading before the span ends.
 float wakeFoam=0.;
 for(int wi=0;wi<8;wi++){
  if(float(wi)>=wakeCount)break;
  vec4 A=wakeA[wi];vec4 B=wakeB[wi];
  vec2 d=A.zw;vec2 rel=q-A.xy;float f=dot(rel,d);float l=abs(dot(rel,vec2(-d.y,d.x)));
  float hx=B.z,span=B.y,w0=B.w,amp=B.x;
  float t=hx-f;
  if(amp>.001&&t>0.&&t<span){
   float reach=1.-smoothstep(span*.5,span,t);
   float hull=smoothstep(.98,1.32,length(vec2(f/hx,l/max(w0*.9,.04))));
   vec2 fuv=vec2(l*1.5,(t-time*.16)*.9+float(wi)*.37);
   float art=texture2D(foamTex,fuv).r,art2=texture2D(foamTex,fuv*2.6+vec2(.31,.17)-time*.09).r;
   float lace=smoothstep(.28,.70,art*.6+art2*.4);
   float arm=l-t*.353,armW=.045+.055*t;
   float arms=exp(-pow(arm/armW,2.))*exp(-t*.42)*smoothstep(.02,.30,t);
   float aft=t-2.*hx;
   float trail=step(0.,aft)*exp(-pow(l/(w0*(.40+aft*.15)+.03),2.))*exp(-aft*.45);
   wakeFoam+=amp*reach*hull*(arms*.70*(.62+.38*lace)+trail*.78*(.30+.70*lace));
  }
 }
 c+=vec3(.70,.78,.80)*wakeFoam*(.26+.74*daylight+.12*night);
 c+=vec3(.48,.64,.71)*froth+vec3(.23,.3,.42)*flash*(.45+.55*r);
 vec3 bsrel=P-spotPos;float bslen=length(bsrel);vec3 bsdir=bsrel/max(bslen,.0001);
 float bsd=dot(bsdir,normalize(spotDir));float bscone=smoothstep(.70,.995,bsd);bscone*=bscone;
 c+=vec3(.07,.12,.165)*bscone/(1.+bslen*bslen*.032)*(.20+.80*night)*spotPower*1.1;
 c=haze(c,P);if(edit>.5&&max(abs(q.x),abs(q.y))<7.5)c+=vec3(.018,.036,.04);
 float transmission=clamp(.42*exp(-max(0.,P.y-U.y)*4.4/max(.22,V.y))*(1.-.85*gale)*(.5+.5*daylight),0.,.18);
 gl_FragColor=vec4(c,1.-transmission);
}`;
const glow =
  common +
  `
void main(){float r=length(U);float a=(exp(-r*5.4)*.85+exp(-r*24.))*(1.-smoothstep(.78,1.,r));if(paint.a>15.5||(paint.a>8.5&&paint.a<9.5))a*=night;gl_FragColor=vec4(paint.rgb*vec3(1.24,1.20,1.32),min(1.,a*1.12));}`;
const glazing=common+`
void main(){
 vec3 v=normalize(eye-P),n=normalize(N);float angle=abs(dot(n,v));
 float fresnel=pow(1.-min(angle,1.),3.);
 vec3 ray=reflect(-v,n);
 float sun=pow(max(0.,dot(ray,sunDir)),68.)*daylight;
 vec3 c=mix(vec3(.07,.145,.18),skyTint,smoothstep(-.2,.65,ray.y)*.88)+vec3(.94,.85,.67)*sun;
 gl_FragColor=vec4(c,.25+.44*fresnel+.25*sun);
}`;
const shafts = `precision highp float;
varying vec2 U;uniform float night,fogAmount;
void main(){float v=clamp(U.y,0.,1.);float fade=(1.-smoothstep(.0,1.,v))*(1.-smoothstep(.4,1.,abs(U.x)));
 gl_FragColor=vec4(1.,.86,.63,night*(.038+.105*fogAmount)*fade);}`;
const skyVertex = `precision highp float;
attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 direction;
void main(){direction=position;gl_Position=worldViewProjection*vec4(position,1.);}`;
const skyFragment = `precision highp float;
varying vec3 direction;uniform float time,daylight,warmth,cloudiness,flash,gale;uniform vec2 drift;uniform vec3 sunDir,skyTint;
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cloud(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(direction);float h=clamp(d.y,0.,1.);
 vec3 zenith=mix(vec3(.015,.026,.055),vec3(.23,.48,.72),daylight);
 vec3 c=mix(skyTint,zenith,smoothstep(0.,.85,h));
 c+=vec3(.38,.15,.04)*warmth*pow(1.-h,5.);
 float s=max(dot(d,sunDir),0.);float moon=s;
 float disc=smoothstep(.99915,.99972,s);
 c+=mix(vec3(1.,.48,.16),vec3(1.,.92,.74),smoothstep(.9992,.9998,s))*disc*2.1*daylight;
 c+=vec3(1.,.62,.30)*(pow(s,46.)*.28+pow(s,7.)*.075)*daylight;
 float mdisc=smoothstep(.9994,.99985,moon);
 c+=vec3(.84,.90,1.)*mdisc*1.15*(1.-daylight);
 c+=vec3(.65,.73,.9)*(pow(moon,1100.)*.55+pow(moon,64.)*.22+pow(moon,10.)*.05)*(1.-daylight);
 vec2 uv=d.xz/(max(d.y,0.)+.25)*2.3-time*drift;
 vec2 starCell=d.xz/(h+.36)*135.;
 float seed=hash2(floor(starCell));
 float star=step(.978,seed)*(1.-smoothstep(.025,.14,length(fract(starCell)-.5)));
 c+=vec3(.67,.81,1.)*star*(.55+.19*sin(time*.8+seed*512.))*smoothstep(.02,.3,h)*(1.-daylight)*(1.-cloudiness);
 float bank=cloud(uv)*.7+cloud(uv*2.1)*.3;
 float clouds=smoothstep(.60-.36*cloudiness,.84-.28*cloudiness,bank)*smoothstep(-.02,.16,d.y)*cloudiness;
 c=mix(c,mix(vec3(.07,.09,.13),vec3(.78,.81,.82),daylight),clouds*.7);
 c=mix(c,vec3(.024,.042,.069)+vec3(.098,.119,.142)*bank,gale*.74);
 c+=flash*vec3(.24,.31,.45)*(.52+bank*.65);
 gl_FragColor=vec4(c,1.);}`;

export function atmosphere(env = {}) {
  const hour = Number.isFinite(env.hour) ? ((env.hour % 24) + 24) % 24 : 21;
  const angle = (hour - 6) * Math.PI / 12;
  const elevation = Math.sin(angle);
  const gale=squall(env,0).force;
  const daylight = Math.max(0, Math.min(1, (elevation + .12) * 2.2))*(1-.63*gale);
  const warmth = Math.max(0, 1 - Math.abs(elevation) * 4) * daylight;
  const weather = env.weather || 'clear';
  const cover=env.station?.cover;
  const bearing=env.station?.bearing, wind=env.station?.wind;
  const speed=Number.isFinite(wind)?Math.min(40,Math.max(0,wind))*.0015:.006+gale*.067;
  const az=Number.isFinite(bearing)?bearing*Math.PI/180:Math.PI/2;
  const drift=[-Math.sin(az)*speed,Math.cos(az)*speed];
  const cloudiness = Number.isFinite(cover)?Math.max(0,Math.min(1,cover)):({clear:.24, cloudy:.72, rain:.85, snow:.8, fog:.72, storm:1, downpour:.94, violent:1})[weather] ?? .24;
  const wetness = weather === 'rain' ? .8 : gale>=.43 ? 1 : 0;
  const fog = Math.max(weather==='fog'?.94:weather==='violent'?.69:weather==='storm'?.58:weather==='downpour'?.48:0, Math.min(1, Number.isFinite(env.fog) ? env.fog : .15));
  const gloom = 1 - cloudiness * .25;
  const tint = [(.08 + daylight * .54) * gloom, (.12 + daylight * .57) * gloom, (.17 + daylight * .56) * gloom];
  return {night: Math.min(1,Math.max(0,-elevation*9)), daylight, warmth, cloudiness, drift, wetness, fog, tint, meadow: env.theme === 'meadow' ? 1 : 0,
    sun: [Math.cos(angle), Math.max(.04, Math.abs(elevation)), .35]};
}
const spotConeVertex=`precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 worldViewProjection;varying vec2 U;void main(){U=uv;gl_Position=worldViewProjection*vec4(position,1.);}`;
const spotConeFragment=`precision highp float;varying vec2 U;uniform float time,night,daylight,spotPower;
void main(){
 float v=clamp(U.y,0.,1.);
 float body=smoothstep(0.,.32,v)*(1.-smoothstep(.34,1.,v));
 float soft=body*body*(3.-2.*body);
 float streak=.94+.06*sin(v*11.-time*1.1+U.x*9.);
 float lit=.18+.82*night;
 gl_FragColor=vec4(vec3(.62,.80,1.),soft*(.015+.026*streak)*lit*spotPower);
}`;
export function materials(scene, tex) {
  const make = (name, fragmentSource, alpha = false) => {
    const m = new ShaderMaterial(
      name,
      scene,
      { vertexSource:name==='sea'?seaVertex:vertexSource, fragmentSource },
      {
        attributes: ["position", "normal", "uv", "color"],
        uniforms: [
          "world",
          "view",
          "viewProjection",
          "mirror","wave","flash","gale",
          "time",
          "eye",
          "edit", "daylight", "night", "warmth", "fogAmount", "wetness", "meadow", "sunDir", "skyTint", "spotPos", "spotDir", "spotPower", "shadowMatrix", "shadowStrength", "headPositions", "headDirections", "wakeA", "wakeB", "wakeCount", "headCount",
        ],
        samplers:
          name === "sea" ? ["reflection","shadowMap","foamTex"] : name === "facade" ? ["stains","shadowMap","detailColor","detailSurface","wharf"] : name==="sand"?["wharf"]:[],
        needAlphaBlending: alpha,
      },
    );
    m.backFaceCulling = false;
    m.setFloat("mirror", 0);
    m.setFloat("time", 0);
    m.setFloat("edit", 0);
    return m;
  };
  const surface = make("facade", solid),
    water = make("sea", sea,true),
    bed = make("sand",sand),
    light = make("bloom", glow, true);
  water.setTexture('foamTex',tex);
  water.setArray4('wakeA',new Float32Array(32));water.setArray4('wakeB',new Float32Array(32));water.setFloat('wakeCount',0);
  const pane=make('Cabin glass',glazing,true);pane.disableDepthWrite=true;
  const spotCone=new ShaderMaterial('spot cone',scene,{vertexSource:spotConeVertex,fragmentSource:spotConeFragment},{attributes:['position','uv'],uniforms:['worldViewProjection','time','night','daylight','spotPower'],needAlphaBlending:true});
  spotCone.alphaMode=1;spotCone.backFaceCulling=false;spotCone.disableDepthWrite=true;
  spotCone.setFloat('time',0);spotCone.setFloat('night',1);spotCone.setFloat('daylight',0);spotCone.setFloat('spotPower',0);
  const beam=make('vehicle haze',shafts,true);
  beam.alphaMode=1;beam.disableDepthWrite=true;
  light.alphaMode = 1;
  light.disableDepthWrite = true;
  for(const mm of [surface,water]){mm.setVector3('spotPos',new Vector3(0,6,0));mm.setVector3('spotDir',new Vector3(0,-1,0));mm.setFloat('spotPower',0);}
  surface.setTexture("stains", tex);
  // Valid, already-resident fallback samplers until a complete pair is available.
  surface.setTexture('detailColor',tex);surface.setTexture('detailSurface',tex);
  water.forceDepthWrite=true;
  if(tex){
    const cloth=new Texture('data:image/webp;base64,'+tiles.atlas,scene,false,false,Texture.TRILINEAR_SAMPLINGMODE);
    cloth.anisotropicFilteringLevel=4;surface.setTexture('wharf',cloth);bed.setTexture('wharf',cloth);
    const foamTex=new Texture('data:image/webp;base64,'+tiles.foam,scene,true,false,Texture.BILINEAR_SAMPLINGMODE);foamTex.wrapU=Texture.WRAP_ADDRESSMODE;foamTex.wrapV=Texture.WRAP_ADDRESSMODE;foamTex.anisotropicFilteringLevel=1;water.setTexture('foamTex',foamTex);
  }
  const lamps=lighting(scene,surface,water);
  const mirror = new RenderTargetTexture(
    "harbor reflection",
    1024,
    scene,
    false,
  );
  mirror.clearColor = new Color4(0, 0, 0, 1);
  mirror.renderList = [];
  mirror.refreshRate = 0;
  mirror.onBeforeRenderObservable.add(() => surface.setFloat("mirror", 1));
  mirror.onAfterRenderObservable.add(() => surface.setFloat("mirror", 0));
  scene.customRenderTargets.push(mirror);
  water.setTexture("reflection", mirror);
  const skyMaterial = new ShaderMaterial('atmosphere', scene,
    {vertexSource: skyVertex, fragmentSource: skyFragment},
    {attributes:['position'], uniforms:['worldViewProjection','time','daylight','warmth','cloudiness','drift','sunDir','skyTint','flash','gale']});
  skyMaterial.backFaceCulling = false;
  skyMaterial.disableDepthWrite = true;
  const sky = CreateSphere('atmosphere sky', {diameter: 120, segments: 24}, scene);
  sky.material = skyMaterial;
  sky.isPickable = false;
  sky.infiniteDistance = false;
  sky.alwaysSelectAsActiveMesh = true;
  const update = (eye, t = 0, env = {}) => {
    const a = atmosphere(env), front=squall(env,t); water.setFloat('wave',front.wave);
    const sun = new Vector3(...a.sun).normalize(), tint = new Vector3(...a.tint);
    lamps.update(sun,a.daylight,env.quality,env,a.night);
    sky.position.copyFrom(eye);skyMaterial.setVector2('drift',new Vector2(...a.drift));
    for (const m of [surface, water, bed, light, pane, beam, skyMaterial]) {
      m.setFloat('flash',front.flash);m.setFloat('gale',front.force);
      m.setVector3('eye', eye); m.setFloat('time', t);
      m.setFloat('night',a.night); m.setFloat('daylight', a.daylight); m.setFloat('warmth', a.warmth);
      m.setFloat('fogAmount', a.fog); m.setFloat('wetness', a.wetness);
      m.setFloat('meadow', a.meadow); m.setFloat('cloudiness', a.cloudiness);
      m.setVector3('sunDir', sun); m.setVector3('skyTint', tint);
    }
    mirror.clearColor.set(a.tint[0], a.tint[1], a.tint[2], 1);
  };
  update(Vector3.Zero(), 0);
  return { surface, water, bed, light, pane, beam, spotCone, mirror, sky, update, relight:lamps.relight, shadow:lamps.shadow };
}