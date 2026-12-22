import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const file='src/strata.json';
test('Five packed models retain UVs, normals, and valid indices at both distances with two WebP atlases',()=>{
 assert.ok(fs.existsSync(file),'missing model pack');
 const pack=JSON.parse(fs.readFileSync(file));
 assert.ok(fs.statSync(file).size<3200000);
 for(const key of ['albedo','relief'])assert.equal(Buffer.from(pack[key],'base64').subarray(8,12).toString(),'WEBP');
 for(const name of ['stone','stump','crate','barrel','hydrant']){
 const [near,far]=pack.models[name];assert.ok(near.tris>far.tris&&far.tris>75&&near.tris<=6500);
 for(const {v,i,tris} of [near,far]){
 const b=Buffer.from(v,'base64'),ix=Buffer.from(i,'base64');assert.equal(b.length%16,0);assert.equal(ix.length,6*tris);
 for(let j=0;j<ix.length;j+=2)assert.ok(ix.readUInt16LE(j)<b.length/16);
 for(let j=0;j<b.length;j+=16){const n=[6,8,10].map(k=>b.readInt16LE(j+k)/32767);assert.ok(Math.abs(Math.hypot(...n)-1)<.001);}
 }}
});

import {defaults} from '../src/atlas.mjs';
import {address} from '../src/map.mjs';
test('detail stops follow eligible lots without changing the board; camera and props share tile rotation',async()=>{
 assert.ok(fs.existsSync('src/strata.mjs'),'missing detail layer');
 const {stops,lotBatch,level}=await import('../src/strata.mjs');
 const map=defaults().cities[0].board,copy=structuredClone(map),pack=JSON.parse(fs.readFileSync(file));
 for(const theme of ['harbor','meadow']){
 const scenes=stops(map,theme);assert.deepEqual(scenes.map(s=>address(s.tile)),theme==='harbor'?['G04','G12','I06']:['G04','G12']);
 for(const s of scenes){
 const hi=lotBatch(s,0,pack),lo=lotBatch(s,1,pack);assert.ok(hi.i.length>lo.i.length&&lo.i.length>400);
 for(const b of [hi,lo]){assert.equal(b.c.length*3,b.p.length*4);assert.equal(b.u.length*3,b.p.length*2);assert.ok(b.i.every(i=>i>=0&&i<b.p.length/3));assert.ok(b.u.every(u=>u>=0&&u<=1));assert.ok(b.p.every((v,i)=>Number.isFinite(v)&&(i%3===1?v>-.05&&v<.3:Math.abs(v)<=.501)));}
 }}
 assert.deepEqual(map,copy);assert.deepEqual(stops({tiles:[]},'harbor'),[]);
 assert.equal(level(.5,1),0);assert.equal(level(17,0),1);
 assert.equal(level(2.6,0),0);assert.equal(level(2.6,1),1);
 assert.notEqual(stops({tiles:map.tiles.filter(t=>t.model!=='port')},'harbor')[0].tile.model,'port');
});
