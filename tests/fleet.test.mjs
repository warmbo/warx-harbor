import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { car, patrol, updateFleet } from '../src/fleet.mjs';

test('fleet roots contain geometry, preserve pose and dispose descendants', () => {
  const engine = new NullEngine(), scene = new Scene(engine), mat = {surface:null, light:null};
  for (const root of [car(scene, mat, 0), patrol(scene, mat, 0), patrol(scene, mat, 1)]) {
    assert.ok(root.getTotalVertices() > 0);
    root.position.set(1, 2, 3); root.rotation.y = 1;
    const children = root.getChildMeshes();
    assert.ok(children.length);
    assert.ok(children.every(m => !m.isPickable));
    updateFleet(root, new Vector3(1, 2, 4), 1);
    assert.deepEqual(root.position.asArray(), [1,2,3]);
    assert.equal(root.rotation.y, 1);
    root.dispose();
    assert.ok(children.every(m => m.isDisposed()));
  }
  scene.dispose(); engine.dispose();
});

test('detail fades with world distance and rotors follow simulation time', () => {
  const engine = new NullEngine(), scene = new Scene(engine), mat = {surface:null, light:null};
  const root = patrol(scene, mat, 1);
  root.position.set(10, 2, -3);
  const detail = root.getChildMeshes().find(m => m.name === 'patrol microdetail');
  const rotors = root.getChildMeshes().filter(m => m.name === 'fleet rotor');
  assert.equal(rotors.length, 4);
  updateFleet(root, new Vector3(10, 2, -3), 0);
  assert.equal(detail.visibility, 1);
  const angle = rotors[0].rotation.y;
  updateFleet(root, new Vector3(15.5, 2, -3), 1);
  assert.ok(detail.visibility > 0 && detail.visibility < 1);
  assert.notEqual(rotors[0].rotation.y, angle);
  updateFleet(root, new Vector3(30, 2, -3), 1);
  assert.equal(detail.isEnabled(), false);
  updateFleet(root, new Vector3(10, 2, -3), 1);
  assert.equal(detail.isEnabled(), true);
  assert.equal(rotors[0].rotation.y, 18);
  root.dispose(); scene.dispose(); engine.dispose();
});

test('cars have grounded compact root geometry and paint variants', () => {
  const engine = new NullEngine(), scene = new Scene(engine), mat = {surface:null, light:null};
  const a = car(scene, mat, 0), b = car(scene, mat, 1);
  const bounds = a.getBoundingInfo().boundingBox;
  assert.ok(bounds.minimum.y >= -0.00001);
  assert.ok(bounds.maximum.x - bounds.minimum.x < .14);
  assert.ok(bounds.maximum.z - bounds.minimum.z < .26);
  assert.notDeepEqual(a.getVerticesData('color'), b.getVerticesData('color'));
  a.dispose(); b.dispose(); scene.dispose(); engine.dispose();
});
