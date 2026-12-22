import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { car, updateFleet } from '../src/fleet.mjs';

test('motorcar has bounded distant and near geometry and fading detail', () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  const root = car(scene, {surface:null}, 0);
  const children = root.getChildMeshes();
  assert.deepEqual(children.map(m => m.name), ['car microdetail']);
  const detail = children[0];
  const base = root.getTotalIndices()/3, near = base + detail.getTotalIndices()/3;
  assert.ok(base <= 600, `distant ${base} triangles`);
  assert.ok(near <= 2400, `near ${near} triangles`);
  updateFleet(root, new Vector3(100,0,0), 0);
  assert.equal(detail.isEnabled(), false);
  updateFleet(root, new Vector3(0,0,0), 0);
  assert.equal(detail.isEnabled(), true);
  root.dispose(); scene.dispose(); engine.dispose();
});

test('close car has real transparent windows, separate from the shadow caster and pick root',async()=>{
 const {materials}=await import('../src/shaders.mjs');const engine=new NullEngine(),scene=new Scene(engine),mat=materials(scene,null);
 for(const i of [0,1]){
  const root=car(scene,mat,i),pane=root.getChildMeshes().find(m=>m.name==='Cabin glass');assert.ok(pane,'missing glazing');
  assert.equal(pane.getTotalIndices(),24);assert.ok(!pane.isPickable&&pane.material.needAlphaBlending());mat.relight();assert.ok(!mat.shadow.renderList.includes(pane));
  updateFleet(root,new Vector3(12,2,0),0);assert.ok(!pane.isEnabled());updateFleet(root,new Vector3(.2,.3,0),0);assert.ok(pane.isEnabled());root.dispose();assert.ok(pane.isDisposed());
 }scene.dispose();engine.dispose();
});
