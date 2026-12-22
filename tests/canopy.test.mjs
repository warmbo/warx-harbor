import test from 'node:test';
import assert from 'node:assert/strict';
import { Batch } from '../src/mesh.mjs';
import { broadleaf, understory } from '../src/canopy.mjs';

test('broadleaf builds bounded local geometry with bark and leafy crowns', () => {
  const B=new Batch(31), D=new Batch(79);
  broadleaf(B,D,.21,-.21,.55,.085,true);
  assert.ok(B.i.length && D.i.length);
  assert.ok(B.i.length/3<=210 && D.i.length/3<=420);
  for (const k of [24,25]) assert.ok(B.c.some((v,i)=>i%4===3&&v===k));
  assert.ok(Math.max(...B.p.filter((_,i)=>i%3===1))<=.55*1.03);
  assert.ok(Math.max(...B.p.filter((_,i)=>i%3===1))>=.55*.85);
  assert.ok(B.p.every(Number.isFinite) && D.p.every(Number.isFinite));
});

test('seed and seasons vary trees deterministically', () => {
  const make=(seed,summer)=>{const b=new Batch(seed), d=new Batch(seed+1);broadleaf(b,d,0,0,.46,.11,summer);return [b.p,b.c,d.p]};
  assert.deepEqual(make(9,true),make(9,true));
  assert.notDeepEqual(make(9,true),make(10,true));
  assert.notDeepEqual(make(9,true)[1],make(9,false)[1]);
});

test('understory fills one lot within detail budget', () => {
  const d=new Batch(7); understory(d,false);
  assert.ok(d.i.length>0 && d.i.length/3<=550);
  assert.ok(d.p.every(Number.isFinite));
  assert.ok(d.p.filter((_,i)=>i%3!==1).every(v=>Math.abs(v)<=.49));
});
