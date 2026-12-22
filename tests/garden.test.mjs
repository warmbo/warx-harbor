import test from 'node:test';
import assert from 'node:assert/strict';
import { displayName } from '../src/garden.mjs';
import { models } from '../src/map.mjs';
import { district } from '../src/district.mjs';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';

test('every model has a themed display label', () => {
  for (const id of Object.keys(models)) {
    assert.ok(displayName(id, 'harbor'));
    assert.ok(displayName(id, 'meadow'));
  }
  assert.notEqual(displayName('spire', 'harbor'), displayName('spire', 'meadow'));
});

test('meadow constructs all models, confines lots, and toggles detail with hysteresis', () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  const ids = Object.keys(models);
  const tiles = ids.map((model, i) => ({ id:'t'+i, model, x:i%15-7, y:Math.floor(i/15)-7, scale:1, turn:i%4 }));
  const ctx = { fillRect() {}, createRadialGradient() { return {addColorStop(){}}; } };
  const tex = { getContext:()=>ctx, getSize:()=>({width:256}), update(){} };
  const city = district(scene, {surface:null,light:null}, {tiles}, tex, 'meadow');
  for(const t of tiles) {
    assert.ok(city.anchors.has(t.id));
    if(!['road','trail','water'].includes(t.model)) {
      const mesh=city.lots.get(t.id); assert.ok(mesh, t.model);
      const p=mesh.getVerticesData('position'),span=['ingress','egress'].includes(t.model);
      for(let i=0;i<p.length;i+=3) {
        assert.ok(Math.abs(p[i]) <= .39501, `${t.model} x ${p[i]}`);
        assert.ok(Math.abs(p[i+2]) <= (span?.50001:.39501), `${t.model} z ${p[i+2]}`);
      }
    }
  }
  const detail=city.meshes.find(m=>m.name.endsWith('-detail'));
  assert.ok(detail); assert.equal(detail.isEnabled(),false);
  const pos=detail.parent.position;
  city.updateLOD(new Vector3(pos.x,0,pos.z)); assert.equal(detail.isEnabled(),true);
  city.updateLOD(new Vector3(pos.x+5.5,0,pos.z)); assert.equal(detail.isEnabled(),true);
  city.updateLOD(new Vector3(pos.x+7,0,pos.z)); assert.equal(detail.isEnabled(),false);
  for(const mesh of city.meshes) mesh.dispose();
  scene.dispose(); engine.dispose();
});

test('dense countryside is deterministic and harbor accepts every model', () => {
  const engine=new NullEngine(), scene=new Scene(engine), ids=Object.keys(models);
  const tiles=Array.from({length:225},(_,i)=>({id:'t'+i,model:ids[i%ids.length],x:i%15-7,y:Math.floor(i/15)-7,scale:1,turn:i%4}));
  const ctx={fillRect(){},createRadialGradient(){return {addColorStop(){}}}};
  const tex={getContext:()=>ctx,getSize:()=>({width:256}),update(){}};
  const make=theme=>district(scene,{surface:null,light:null},{tiles},tex,theme);
  const a=make('meadow'), b=make('meadow');
  assert.deepEqual(a.lots.get('t3').getVerticesData('position'),b.lots.get('t3').getVerticesData('position'));
  assert.ok(a.meshes.length < 450);
  const harbor=make('harbor');
  assert.equal(harbor.anchors.size,225);
  assert.ok(harbor.lots.get('t3'));
  for(const city of [a,b,harbor]) for(const mesh of city.meshes) mesh.dispose();
  scene.dispose(); engine.dispose();
});
