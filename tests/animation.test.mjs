import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { patrol } from '../src/fleet.mjs';
import { flightPlan, fly, atmosphereFX, embers } from '../src/animation.mjs';

test('patrol follows a safe moving route using the actual mesh', () => {
 const engine=new NullEngine(), scene=new Scene(engine);
 const map={tiles:[{id:'a',x:0,y:0,model:'block0',name:'A',service:'',scale:2},{id:'r',x:2,y:0,model:'road',scale:1},{id:'b',x:4,y:0,model:'block1',service:'web',scale:1}]};
 const plan=flightPlan(map,new Map([['a',4],['b',2]]),0), obj=patrol(scene,{surface:null},0), a={plan,obj};
 fly(a,0); const start=obj.position.clone();
 for(let i=0;i<500;i++){fly(a,i*.1);assert.ok(obj.position.y>4.3);assert.ok(Number.isFinite(obj.rotation.y));}
 assert.ok(!obj.position.equals(start)); assert.ok(a.flight); assert.ok('focusId' in a);
 scene.dispose();engine.dispose();
});

test('airship follows one smooth broad loop across the island without per-tile orbits', () => {
 const engine=new NullEngine(),scene=new Scene(engine),obj=patrol(scene,{surface:null},0);
 const map={tiles:[{id:'service',x:0,y:0,model:'block0',service:'web'}, {id:'road',x:2,y:0,model:'road'}, {id:'named',x:4,y:0,model:'block0',name:'other'}]};
 const plan=flightPlan(map,new Map(),0), a={plan,obj};
 assert.equal(plan.points.length,8);assert.ok(plan.points.every(p=>p.id===null));
 let orbit=false,xs=[],zs=[],last=null;
 for(let tt=0;tt<plan.total;tt+=.5){fly(a,tt);xs.push(obj.position.x);zs.push(obj.position.z);if(a.flight==='orbit')orbit=true;
  if(last){const step=Math.hypot(obj.position.x-last.x,obj.position.z-last.z);assert.ok(step>0.02,'airship stopped')}last={x:obj.position.x,z:obj.position.z};}
 assert.ok(!orbit);assert.ok(Math.max(...xs)-Math.min(...xs)>3);assert.ok(Math.max(...zs)-Math.min(...zs)>1);
 scene.dispose();engine.dispose();
});

test('exhaust uses rotated real stack positions, freezes with phase, respects eco and disposes', () => {
 const engine=new NullEngine(),scene=new Scene(engine);
 const map={tiles:[{id:'plant',x:3,y:4,model:'pool',scale:2,turn:1}]};
 const fx=atmosphereFX(scene,{},map,{anchors:new Map()}), puffs=scene.meshes.filter(m=>m.name==='exhaust puff');
 assert.equal(puffs.length,8);fx.update(0,{quality:'high',theme:'harbor'});
 const p=puffs[0].position.clone();assert.ok(Math.abs(p.x-2.81)<.01);assert.ok(p.y>1.38);assert.ok(Math.abs(p.z-3.705)<.01);
 fx.update(0,{quality:'high',theme:'harbor'});assert.ok(puffs[0].position.equals(p));
 fx.update(1,{quality:'eco',theme:'harbor'});assert.equal(puffs.filter(m=>m.isEnabled()).length,4);
 fx.update(1,{theme:'meadow'});assert.equal(puffs.filter(m=>m.isEnabled()).length,0);
 fx.dispose();assert.equal(scene.meshes.length,0);fx.dispose();scene.dispose();engine.dispose();
});

test('canvas embers restore state and are deterministic for a paused phase', () => {
 const calls=[],ctx={save(){calls.push('save')},restore(){calls.push('restore')},beginPath(){},arc(...v){calls.push(v)},fill(){}};
 embers(ctx,{x:10,y:20},3,'#ffffff',2,'pin');const first=JSON.stringify(calls);calls.length=0;
 embers(ctx,{x:10,y:20},3,'#ffffff',2,'pin');assert.equal(JSON.stringify(calls),first);assert.equal(calls.filter(Array.isArray).length,3);assert.equal(calls.at(-1),'restore');
});
test('airborne transit does not spend five seconds parked above each street',()=>{
 const engine=new NullEngine(),scene=new Scene(engine),obj=patrol(scene,{surface:null},1);
 const map={tiles:[0,1,2,3].map(x=>({id:'r'+x,x,y:1,model:'road'}))};const a={plan:flightPlan(map,new Map(),0),obj};
 fly(a,1);const start=obj.position.clone();fly(a,4);assert.ok(obj.position.subtract(start).length()>.1);scene.dispose();engine.dispose();
});
