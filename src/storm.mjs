// The shader and boats share this wave spectrum. Keep the inside of the quay below street level.
export const waves=[[2.8,1.9,2.28,.56],[-1.7,4.4,2.92,.29],[6.1,-3.6,3.6,.15]];
export function swell(x,z,t,wave){
 const u=Math.max(0,Math.min(1,(Math.max(Math.abs(x),Math.abs(z))-7.55)/2.6));
 const amplitude=Math.min(.09,wave)+Math.max(0,wave-.09)*u*u*(3-2*u);
 let y=0;for(const [kx,kz,speed,w] of waves)y+=w*Math.sin(kx*x+kz*z-t*speed);return y*amplitude;
}
export function squall(env,t){
 const force=({violent:1,storm:.68,downpour:.43,rain:.17})[env.weather]||0;
 const gust=force*(.56+.31*Math.sin(1.53*t)+.13*Math.sin(3.71*t));
 const period=force===1?6.8:11.4,cycle=Math.floor(t/period),age=t%period-1.2-1.4*(.5+.5*Math.sin(cycle*48.3));
 const flash=env.lightning&&force>=.68&&age>=0&&age<.8?Math.exp(-5.2*age)*Math.min(1,age*40):0;
 const wave=.012+force*force*.253+.092*gust;
 return {force,gust,wave,flash,cycle};
}
function bolt(ctx,W,H,{flash,cycle}){
 if(!flash)return;
 const noise=i=>Math.sin((i+cycle*113)*385.713),x=W*(.5+.32*noise(72)),y=H*(.27+.22*(noise(14)+1)*.5);
 ctx.save();ctx.beginPath();
 function fork(px,py,n,dx){ctx.moveTo(px,py);for(let i=0;i<n;i++){
   px+=dx+noise(i+n*7)*H*.019;py+=y/22;ctx.lineTo(px,py);
   if(n>10&&(i===5||i===11)){fork(px,py,8,(i===5?-1:1)*H*.012);ctx.moveTo(px,py)}
 }}
 fork(x,0,22,noise(8)*W*.0025);ctx.shadowColor='#a6c9ff';ctx.shadowBlur=18;ctx.strokeStyle=`rgba(133,188,255,${flash*.45})`;ctx.lineWidth=6;ctx.stroke();ctx.lineWidth=1.8;ctx.strokeStyle=`rgba(235,251,255,${Math.sqrt(flash)})`;ctx.stroke();ctx.restore();
}
export function stormRain(ctx,W,H,t,env){
 const s=squall(env,t),{force,gust}=s;
 bolt(ctx,W,H,s);
 const wind=env.station?.bearing,dir=Number.isFinite(wind)?-Math.sin(wind*Math.PI/180):-.84;
 const density=Math.min(1.7,Math.max(.32,W*H/950000))*(env.quality==='eco'?.5:1);
 const offset=dir*force*(t*420-78*Math.cos(1.53*t)-13*Math.cos(3.71*t));
 const slant=dir*(.32+.52*gust+.12*force);
 for(let layer=0;layer<3;layer++){
  const depth=.55+layer*.38,count=Math.ceil(density*(150+215*force)*(1-layer*.32));
  ctx.beginPath();ctx.strokeStyle=`rgba(177,210,233,${.099+layer*.057})`;ctx.lineWidth=.72+layer*.38;
  for(let i=0;i<count;i++){
   const seed=i+layer*809,rate=depth*(.89+.21*Math.sin(seed*145.7));
   const x=((seed*1987.19+offset*rate)%(W+80)+W+80)%(W+80)-40;
   const y=(seed*750.387+t*(480+force*285)*rate)%(H+72)-60;
   const length=(14+force*19)*rate;ctx.moveTo(x,y);ctx.lineTo(x+length*slant,y+length);
  }ctx.stroke();
 }
}
