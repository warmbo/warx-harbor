import test from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { materials } from '../src/shaders.mjs';

test('rebuild registers opaque casters and discards disposed meshes', () => {
 const engine=new NullEngine(), scene=new Scene(engine);
 const mat=materials(scene,null), a=new Mesh('first',scene); a.material=mat.surface;
 assert.equal(typeof mat.relight,'function');
 mat.relight([]); assert.ok(mat.shadow.renderList.includes(a));
 a.dispose(); const b=new Mesh('second',scene); b.material=mat.surface;
 mat.relight([]); assert.ok(!mat.shadow.renderList.includes(a)); assert.ok(mat.shadow.renderList.includes(b));
 assert.ok(!mat.shadow.renderList.includes(mat.sky));
 mat.update(Vector3.Zero(),0,{hour:12}); scene.dispose(); engine.dispose();
});

test('headlights follow enabled cars in local +Z and quality changes refresh rate', () => {
 const engine=new NullEngine(),scene=new Scene(engine),mat=materials(scene,null);
 const car=new Mesh('car',scene);car.material=mat.surface;car.position.set(2,0,3);car.rotation.y=Math.PI/2;
 mat.relight([{kind:'car',obj:car}]);mat.update(Vector3.Zero(),0,{hour:22,quality:'eco'});
 const d=mat.surface._vectors3Arrays.headDirections,p=mat.surface._vectors3Arrays.headPositions;
 assert.ok(d[0]>.99);assert.ok(Math.abs(d[2])<.001);assert.ok(p[0]>2.1);assert.equal(mat.surface._floats.headCount,1);assert.equal(mat.shadow.refreshRate,2);
 car.setEnabled(false);mat.update(Vector3.Zero(),1,{hour:12,quality:'high'});
 assert.equal(mat.surface._floats.headCount,0);assert.equal(mat.shadow.refreshRate,1);
 scene.dispose();engine.dispose();
});
test('Night lamps depend on sun angle, not storm darkness, and car shafts are camera independent geometry',async()=>{
 const {atmosphere}=await import('../src/shaders.mjs');
 assert.equal(atmosphere({hour:14,weather:'violent'}).night,0);assert.equal(atmosphere({hour:23}).night,1);
 const {car}=await import('../src/fleet.mjs');const engine=new NullEngine(),scene=new Scene(engine),mat=materials(scene,null);
 const root=car(scene,mat,0);const beam=root.getChildMeshes().find(m=>m.name==='headlight shafts');assert.ok(beam&&!beam.isPickable&&beam.getTotalVertices()>=12);root.dispose();assert.ok(beam.isDisposed());scene.dispose();engine.dispose();
});
