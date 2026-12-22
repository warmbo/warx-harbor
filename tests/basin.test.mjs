import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {defaults} from '../src/atlas.mjs';
test('real bed slopes from submerged beaches into the channel without breaching storm troughs',async()=>{
 assert.ok(fs.existsSync('src/basin.mjs'),'no basin geometry');const {basin}=await import('../src/basin.mjs');const {floor,sea}=basin(defaults().cities[0].board);
 assert.ok(floor.i.length>500);assert.ok(sea.i.length/3<45000);assert.ok(floor.p.every(Number.isFinite));
 const heights=floor.p.filter((v,i)=>i%3===1);assert.ok(Math.max(...heights)<-.22 && Math.max(...heights)>-.51 && Math.min(...heights)<-1);
 assert.ok(sea.u.some((v,i)=>!(i%2)&&v>.7));assert.ok(sea.u.some((v,i)=>!(i%2)&&v===0));assert.equal(sea.u.length*3,sea.p.length*2);
});
