// One pop-up at a time. Reproject the original object rather than a frozen screen coordinate.
export function callout(ui){
 const el=document.querySelector('#liveChip');let item=null,next=3,end=0,refreshAt=0;
 return function animate({clock,objects,point,pins,ctx,W,H,hide}){
  el.hidden=true;
  if(hide){item=null;next=clock+2;return}
  if(clock>=next){const options=objects.filter(o=>{const p=point(o);return p&&p.z>0&&p.z<1&&p.x>15&&p.x<W-15&&p.y>74&&p.y<H-95});item=options[Math.floor(Math.random()*options.length)];end=clock+4.4;next=end+4+Math.random()*5;refreshAt=0;}
  if(!item||clock>end||!objects.includes(item))return;
  const p=point(item);if(!p||p.z<=0||p.z>=1||p.x<0||p.x>W||p.y<20||p.y>H)return;
  const width=188,height=84;
  for(const [dx,dy] of [[24,-104],[-212,-104],[30,24],[-218,24],[-94,-148],[-94,54]]){
    const x=Math.round(p.x+dx),y=Math.round(p.y+dy);
    if(x<8||y<14||x+width>W-8||y+height>H-(W<761?132:82)||(y<166&&(x<320||x+width>W-360)))continue;
    if(pins.some(([a,b,w])=>x<a+w/2+6&&x+width>a-w/2-6&&y<b+6&&y+height>b-38))continue;
    if(clock>=refreshAt){const text=ui.describe(item);for(const [i,s] of text.entries())el.children[i].textContent=s;refreshAt=clock+.5}
    el.hidden=false;el.style.transform=`translate(${x}px,${y}px)`;el.style.opacity=String(Math.min(1,(end-clock)*3,(clock-end+4.4)*3));ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(x+width/2,y+height/2);ctx.strokeStyle='#e6f5ff94';ctx.stroke();return;
  }
 }
}
