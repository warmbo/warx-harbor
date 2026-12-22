import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Batch } from '../src/mesh.mjs';
import { upgrade } from '../src/map.mjs';
const C = fs.existsSync('src/coast.mjs') ? await import('../src/coast.mjs') : {};
const b = (...tiles) => ({tiles});
const t = (x,y,model='plaza',turn=0) => ({x,y,model,turn});

test('empty water has no coast; exposed land has four world-space edges', () => {
  assert.equal(typeof C.coast,'function');
  const empty=C.coast(b(t(0,0,'water')),'harbor');
  assert.ok(empty instanceof Batch); assert.deepEqual(empty.edges,[]); assert.equal(empty.i.length,0);
  const one=C.coast(b(t(3,-2)),'harbor');
  assert.equal(one.edges.length,4); assert.ok(one.p.some((v,i)=>i%3===0 && v>3.49));
});

test('custom edges respect neighbors and protect gateway, berth and road entrances', () => {
  const board=b(t(0,0),t(1,0),t(0,1,'water'),t(-1,0,'ingress'),t(3,0,'port'),t(7,0,'road'));
  const result=C.coast(board,'harbor');
  assert.ok(!result.edges.some(e=>e.x===0 && e.y===0 && e.dx===1));
  assert.ok(!result.edges.some(e=>[0,3,7].includes(e.x) && e.y===0 && e.dx===-1));
  assert.ok(!result.edges.some(e=>e.x===7 && e.y===0));
});

test('enclosed land has no internal edges and missing cells are outside', () => {
  const board=b(...Array.from({length:9},(_,i)=>t(i%3,Math.floor(i/3))));
  const result=C.coast(board,'harbor');
  assert.equal(result.edges.length,12);
  assert.ok(!result.edges.some(e=>e.x===1 && e.y===1));
});

test('walls and natural rock use bounded, deterministic geometry for both themes', () => {
  for(const theme of ['harbor','meadow']) {
    const board=b(t(10,10,'plaza'),t(15,10,'meadow'));
    const result=C.coast(board,theme), repeat=C.coast(board,theme);
    assert.deepEqual(result.p,repeat.p); assert.deepEqual(result.edges,repeat.edges);
    assert.deepEqual(new Set(result.edges.map(e=>e.kind)),new Set(['wall','rock']));
    assert.deepEqual(new Set(result.c.filter((_,i)=>i%4===3)),new Set([8,0,22,13]));
    assert.ok(result.p.every(Number.isFinite));
    assert.equal(result.p.length/3,result.n.length/3);
    assert.equal(result.p.length/3,result.c.length/4);
    assert.equal(result.p.length/3,result.u.length/2);
    assert.ok(result.i.every(i=>i>=0 && i<result.p.length/3));
    for(let i=0;i<result.p.length;i+=3) {
      const [x,y,z]=result.p.slice(i,i+3);
      assert.ok(y>=-.440001 && y<=-.006);
      assert.ok([10,15].some(cx=>Math.abs(x-cx)<=.680001 && Math.abs(z-10)<=.680001));
    }
    assert.ok(Math.min(...result.p.filter((_,i)=>i%3===1))<=-.44);
  }
});

test('exposed facets follow Batch winding for their normals', () => {
  const r=C.coast(b(t(10,10,'meadow')),'harbor');
  for(let i=0;i<r.p.length/3;i+=4) {
    const p=j=>r.p.slice((i+j)*3,(i+j)*3+3), [a,b,c]=[p(0),p(1),p(2)];
    const u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]);
    const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const n=r.n.slice(i*3,i*3+3);
    assert.ok(cross.reduce((s,v,j)=>s+v*n[j],0)<0,`face ${i/4}`);
  }
});

test('salt stains and scupper details remain visible above the waterline', () => {
  const result=C.coast(b(t(10,10,'plaza')),'harbor');
  const hasVisibleColor = color => {
    const rgb=[(color>>16&255)/255,(color>>8&255)/255,(color&255)/255];
    return result.p.some((v,i)=>i%3===1 && v>-.12 && rgb.every((c,j)=>result.c[Math.floor(i/3)*4+j]===c));
  };
  assert.ok(hasVisibleColor(0x9d9c86),'salt stain');
  assert.ok(hasVisibleColor(0x303c3c),'scupper');
});

test('starter layout stays within the triangle budget in both themes', () => {
  const board=upgrade(JSON.parse(fs.readFileSync('layout.json')));
  for(const theme of ['harbor','meadow']) {
    const result=C.coast(board,theme);
    console.log(`${theme}: ${result.edges.length} edges, ${result.i.length/6} faces, ${result.i.length/3} triangles`);
    assert.ok(result.edges.length>0);
    assert.ok(result.i.length/3<10000);
    for(const e of result.edges) {
      assert.notEqual(board.tiles.find(t=>t.x===e.x && t.y===e.y).model,'water');
      const neighbor=board.tiles.find(t=>t.x===e.x+e.dx && t.y===e.y+e.dz);
      assert.ok(!neighbor || neighbor.model==='water');
    }
  }
});

test('starter coastline includes road-side sea defenses and actual irregular rock piles',async()=>{
 const {defaults}=await import('../src/atlas.mjs');const board=defaults().cities[0].board;const c=C.coast(board);
 assert.ok(c.edges.length>=24,'only '+c.edges.length+' shorelines');assert.ok(c.i.length/3>1000,'flat fringe');
});
