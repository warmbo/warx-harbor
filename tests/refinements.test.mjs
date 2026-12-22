import test from 'node:test';
import assert from 'node:assert/strict';
import { refine } from '../src/refinements.mjs';
const batch=()=>({p:[],n:[],c:[],i:[],u:[]});
test('new infrastructure exports valid Batch triangles',()=>{
 for(const key of ['router','ingress','egress']) for(const theme of ['harbor','meadow']) {
  const b=batch(); assert.ok(refine(b,key,theme));
  assert.ok(b.i.length>0 && b.i.length%3===0);
  assert.equal(b.p.length,b.n.length); assert.equal(b.c.length,b.p.length/3*4);
  assert.equal(b.u.length,b.p.length/3*2);
  assert.ok(b.i.every(i=>Number.isInteger(i)&&i>=0&&i<b.p.length/3));
  assert.ok([...b.p,...b.n,...b.c,...b.u].every(Number.isFinite));
 }
});
test('unknown keys leave batch unchanged',()=>{const b=batch();assert.equal(refine(b,'unknown','harbor'),false);assert.deepEqual(b,batch());});
import {models} from '../src/map.mjs';
test('Blender supplies all tiles and vehicle families with finite nonempty indexed geometry',()=>{
 for(const theme of ['harbor','meadow'])for(const key of [...Object.keys(models),'airship','drone','car','ship0','ship1','ship2','ship3']){
  const b=batch();assert.ok(refine(b,key,theme),key);assert.ok(b.i.length>0&&b.i.length%3===0,key);
  assert.ok(b.n.every(Number.isFinite)&&b.p.every(Number.isFinite)&&b.i.every(i=>i>=0&&i<b.p.length/3));
  for(let j=0;j<b.n.length;j+=3)assert.ok(Math.abs(Math.hypot(...b.n.slice(j,j+3))-1)<.001,key);
 }
});

test('each buildable design has a distinct picture in its own theme',async()=>{
 const {previews}=await import('../tools/previews.mjs');const pics=previews();
 for(const theme of ['harbor','meadow']){const values=Object.keys(models).map(id=>pics[theme+':'+id]);assert.ok(values.every(x=>x?.length>100));assert.equal(new Set(values).size,values.length,theme)}
});
