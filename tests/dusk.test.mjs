import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults, saveCity, restore, summary} from '../src/atlas.mjs';
test('pre-description v3 and new profiles preserve boards, edits and monitor scope',()=>{
 const old=defaults();for(const c of old.cities)delete c.description;
 const doc=restore(old), a=doc.cities[0];assert.equal(a.description,'');
 const next=saveCity(doc,{...a,name:'New Quay',description:'  North & south\nAcross the river  '},a.id);
 const fresh=restore(JSON.parse(JSON.stringify(next)));assert.equal(fresh.cities[0].description,'North & south\nAcross the river');
 assert.deepEqual(fresh.cities[0].board,a.board);assert.deepEqual(summary(fresh.cities[0]),summary(a));assert.equal(fresh.cities.length,doc.cities.length);assert.equal(fresh.cities.length,1);
 assert.equal(saveCity(fresh,{...fresh.cities[0],description:''},a.id).cities[0].description,'');
});
test('profiles reject invalid imports, keep schema strict and cannot smuggle extra fields',()=>{
 for(const description of [false,42,null,{},'x'.repeat(281),'a\u0000b']){const doc=defaults();doc.cities[0].description=description;assert.throws(()=>restore(doc))}
 const bad=defaults();bad.cities[0].extra='x';assert.throws(()=>restore(bad));
});

import * as telemetry from '../src/data.mjs';
import { atmosphere } from '../src/shaders.mjs';
test('cloud cover and wind drive sky; zero is not missing',()=>{
 const a=atmosphere({weather:'cloudy',station:{cover:.42,wind:10,bearing:270}});
 assert.equal(a.cloudiness,.42);assert.ok(a.drift[0]>0);assert.equal(atmosphere({station:{cover:0}}).cloudiness,0);
});
test('HTTPS window separates missing readings, failed polls and real zeroes',()=>{
 const rows=[0,10,'error',null,50,20].map((v,i)=>({at:100+30*i,nodes:{core:typeof v==='number'?{state:'ok',ms:v}:v?{state:v,ms:null}:undefined}}));
 const result=telemetry.checkWindow(rows,'core');
 assert.deepEqual([result.ok,result.error,result.unknown,result.median,result.p95],[4,1,1,15,50]);
 assert.equal(result.changes.length,3);assert.equal(result.changes[0].at,220);
 assert.equal(telemetry.checkWindow(rows,'absent').median,null);assert.equal(telemetry.checkWindow([], 'core').p95,null);
});
