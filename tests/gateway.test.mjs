import test from 'node:test';
import assert from 'node:assert/strict';
import layout from '../layout.json' with {type:'json'};
import {upgrade, links, validate} from '../src/map.mjs';
import {gatewayLinks, gatewayConnect} from '../src/gateway.mjs';

test('starter gateway associations are directional and replaceable', () => {
 const m=upgrade(layout), associations=gatewayLinks(m);
 assert.deepEqual(associations.map(x=>x.direction).sort(), ['egress','ingress']);
 for(const {bridge,router,direction} of associations){
  assert.equal(router.model,'router');
  const edge=links(m).find(e=>[e.a,e.b].includes(bridge.id)&&[e.a,e.b].includes(router.id));
  assert.equal(edge.gateway,direction);
  assert.deepEqual([edge.a,edge.b],direction==='ingress'?[bridge.id,router.id]:[router.id,bridge.id]);
 }
 const {bridge,router}=associations[0];
 const disconnected=gatewayConnect(m,bridge.id,'');
 assert.equal(gatewayLinks(disconnected).some(x=>x.bridge.id===bridge.id),false);
 assert.equal(gatewayLinks(gatewayConnect(disconnected,bridge.id,router.id)).length,2);
 assert.throws(()=>gatewayConnect(m,bridge.id,'core'));
 assert.throws(()=>gatewayConnect(m,'core',router.id));
 validate(m);
});

test('reversed manual edges and Router type are normalized without duplicates', () => {
 const m=upgrade(layout), {bridge,router,direction}=gatewayLinks(m)[0];
 const edge=m.links.find(e=>e.a===bridge.id||e.b===bridge.id);
 [edge.a,edge.b]=[edge.b,edge.a];
 router.model='home'; router.type=' Router ';
 const out=links(m).filter(e=>new Set([e.a,e.b]).has(bridge.id)&&new Set([e.a,e.b]).has(router.id));
 assert.equal(out.length,1);
 assert.deepEqual([out[0].a,out[0].b],direction==='ingress'?[bridge.id,router.id]:[router.id,bridge.id]);
 const second=m.tiles.find(t=>t.model==='water'); second.type='Router';
 const next=gatewayConnect(m,bridge.id,second.id);
 assert.equal(gatewayLinks(next).filter(x=>x.bridge.id===bridge.id).length,1);
 assert.equal(gatewayLinks(next).find(x=>x.bridge.id===bridge.id).router.id,second.id);
 assert.equal(gatewayLinks(m).find(x=>x.bridge.id===bridge.id).router.id,router.id);
});
