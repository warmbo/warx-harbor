import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gatewaySample,formatBytes,formatRate} from '../src/wan.mjs';
const g={at:120,ingress:960,egress:1200,seconds:60};
test('accepts only latest complete fresh gateway bucket',()=>{
 assert.deepEqual(gatewaySample({version:1,source:'harbor.patrol.v1',gateway:g},179),g);
 for(const r of [null,{}, {version:2,gateway:g},{version:1,source:'harbor.patrol.v1',gateway:{...g,at:0}},{version:1,source:'harbor.patrol.v1',gateway:{...g,at:180}},{version:1,source:'harbor.patrol.v1',gateway:{...g,ingress:NaN}},{version:1,source:'harbor.patrol.v1',gateway:{...g,egress:-1}},{version:1,source:'harbor.patrol.v1',gateway:{...g,seconds:0}},{version:1,source:'harbor.patrol.v1',gateway:{...g,other:1}}]) assert.equal(gatewaySample(r,179),null);
 assert.equal(gatewaySample({version:1,source:'harbor.patrol.v1',gateway:g},271),null);
 assert.equal(gatewaySample({version:1,source:'harbor.patrol.v1',gateway:g},NaN),null);
});
test('formats bytes and rates',()=>{
 assert.equal(formatBytes(0),'0 B'); assert.equal(formatBytes(1500),'1.5 KB');
 assert.equal(formatBytes(-1),'—'); assert.equal(formatRate(1200,60),'20 B/s');
 assert.equal(formatRate(1200,0),'—');
});
test('accepts a timestamped prior minute during timer lag, but never stale or wrong-source data',()=>{
 const doc={version:1,source:'harbor.patrol.v1',gateway:g};
 assert.deepEqual(gatewaySample(doc,210),g);assert.equal(gatewaySample(doc,271),null);
 assert.equal(gatewaySample({...doc,source:'other'},170),null);
});
