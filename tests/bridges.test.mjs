import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults} from '../src/atlas.mjs';
import {bridges} from '../src/bridges.mjs';

test('two gateway bridges extend outward from opposite sides of the island', () => {
  const board=defaults().cities[0].board;
  const out=bridges(board);
  const xs=out.body.p.filter((_,i)=>i%3===0), zs=out.body.p.filter((_,i)=>i%3===2);
  assert.ok(out.body.p.length>0&&out.body.i.length>0);
  assert.ok(Math.min(...xs)<-18,'west bridge should reach into the fog');
  assert.ok(Math.max(...xs)>18,'east bridge should reach into the fog');
  assert.ok(Math.max(...zs)-Math.min(...zs)<4,'bridges stay near the crossing axis');
  assert.ok(out.glow.p.length>0,'bridge lamps have glow geometry');
  assert.ok(out.body.p.every(Number.isFinite)&&out.body.i.every(i=>i>=0&&i<out.body.p.length/3));
});
