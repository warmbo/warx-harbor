import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseBoard } from '../src/atlas.mjs';
import { flightPlan, fly } from '../src/animation.mjs';

function sample(plan, time) {
  const obj={position:{set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{x:0,y:0,z:0}};
  const actor={plan,obj}; fly(actor,time); return { ...obj.position, yaw:obj.rotation.y, pitch:obj.rotation.x, bank:obj.rotation.z, flight:actor.flight, focusId:actor.focusId };
}
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*180/Math.PI;

test('starter full cycles have continuous headings at 60 Hz including wrap',()=>{
 const failures=[];
 for(const city of ['harbor','narrows']) for(const index of [0,1]) {
  const plan=flightPlan(baseBoard(city,true),new Map(),index);
  let prev=sample(plan,0),worst=0;
  const frames=Math.ceil(plan.total*60);
  for(let i=1;i<=frames+1;i++) { const now=sample(plan,Math.min(i/60,plan.total+1/60)); worst=Math.max(worst,angle(now.yaw??now.y,prev.yaw??prev.y));prev=now; }
  console.log(`${city} craft ${index} worst heading ${worst.toFixed(2)}°`);
  if(worst>=12) failures.push(`${city} craft ${index}: ${worst} degrees`);
 }
 assert.deepEqual(failures,[]);
});

test('sparse maps do not reverse heading or stop over a full cycle',()=>{
 const map={tiles:[{id:'one',x:0,y:0,model:'block0',name:'One'}]};
 const plan=flightPlan(map,new Map(),0); let prev=sample(plan,0),worst=0,min=Infinity;
 for(let i=1;i<=Math.ceil(plan.total*60);i++) {
  const now=sample(plan,Math.min(i/60,plan.total));
  worst=Math.max(worst,angle(now.yaw,prev.yaw));min=Math.min(min,Math.hypot(now.x-prev.x,now.z-prev.z));prev=now;
 }
 assert.ok(worst<12,`heading jump ${worst}`);
 assert.ok(min>1e-5,`stopped: ${min}`);
});

test('tangent joins maintain cruise, anticipate roofs and cap vertical speed',()=>{
 const board=baseBoard('harbor',true),tall=board.tiles.find(t=>t.model==='road');
 for(const index of [0,1]){
  const route=flightPlan(board,new Map([[tall.id,6]]),index);let prev=sample(route,0),peak=0,clear=false;
  for(let i=1;i<=Math.ceil(60*route.total);i++){
   const p=sample(route,i/60),speed=60*Math.hypot(p.x-prev.x,p.z-prev.z);
   assert.ok(Math.abs(speed-(index?.48:.22))<.002,'unexpected change in forward speed');
   if(Math.hypot(tall.x-p.x,tall.y-p.z)<(index?.85:route.r+.4)){assert.ok(p.y>6.38);clear=true}
   peak=Math.max(peak,60*Math.abs(p.y-prev.y));prev=p;
  }
  assert.ok(clear);assert.ok(peak<.4,'vertical speed '+peak);
 }
});

test('transit avoids needless full loops at ordinary intersections',()=>{
 for(const city of ['harbor','narrows'])for(const index of [0,1]){
  const p=flightPlan(baseBoard(city,true),new Map(),index);
  const over=p.periods.filter(a=>a.arc/p.r-(a.loop?2*Math.PI:0)>Math.PI*1.45);
  assert.ok(over.length<=2,`${city} ${index}: ${over.length} unnecessary turns`);
 }
});
