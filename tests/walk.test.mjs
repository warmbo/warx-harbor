import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeDestination, walkable, moveOnBoard, findSpawn, doorwayFor } from '../src/walk.mjs';
const board = (...tiles) => ({ tiles });
const t = (x,y,model='road',extra={}) => ({id:`${x},${y}`,x,y,model,turn:0,...extra});
test('only credential-free HTTP(S) addresses are actionable', () => {
  assert.equal(safeDestination('https://example.com/a'), 'https://example.com/a');
  for (const url of ['javascript:alert(1)','https://a:b@example.com/','//example.com','https://example.com/?a=1','https://example.com/#x']) assert.equal(safeDestination(url), null);
});
test('water, map edge, and building interiors block a player', () => {
  const b=board(t(0,0),t(1,0,'water'),t(0,1,'spire'));
  assert.equal(walkable(b,0,0),true);
  assert.equal(walkable(b,1,0),false);
  assert.equal(walkable(b,2,0),false);
  assert.equal(walkable(b,0,1),false);
  assert.equal(walkable(b,0,.49),true);
});
test('substepping prevents tunneling and slides along walls', () => {
  const b=board(t(0,0),t(0,1),t(1,0,'water'),t(1,1,'water'));
  const p=moveOnBoard(b,{x:0,z:0},2,.8);
  assert.ok(p.x < .5); assert.ok(p.z > .5); assert.ok(walkable(b,p.x,p.z));
});
test('door faces a reachable road and spawn faces doorway', () => {
  const b=board(t(0,0,'spire',{url:'https://example.com/'}),t(1,0),t(0,-1,'water'));
  const d=doorwayFor(b,b.tiles[0]);
  assert.deepEqual([d.nx,d.nz],[1,0]);
  const p=findSpawn(b,b.tiles[0].id);
  assert.ok(p); assert.ok(walkable(b,p.x,p.z)); assert.ok(p.x>d.x);
});
test('all water has no spawn, and fallback chooses walkable road', () => {
  assert.equal(findSpawn(board(t(0,0,'water')),null),null);
  const p=findSpawn(board(t(0,0,'water'),t(1,0)),null);
  assert.deepEqual([p.x,p.z],[1,0]);
});
