import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,links,monitor,circuit,tile,upgrade} from '../src/map.mjs';
import layout from '../layout.json' with {type:'json'};
import * as A from '../src/atlas.mjs';
test('one generic example city: existing drafts preserved and validated',()=>{
 const legacy=structuredClone(upgrade(layout));tile(legacy,'core').name='My custom gateway';
 const atlas=A.defaults(legacy);assert.equal(atlas.cities.length,1);const a=atlas.cities[0];
 assert.deepEqual(a.board,legacy);assert.equal(a.scope,'example.org');assert.equal(a.name,'Example Harbor');validate(a.board);
 assert.equal(A.summary(a).host,false);assert.equal(A.summary(a).example,true);
 assert.ok(circuit(a.board).length>8&&links(a.board).length>=5);
 assert.deepEqual(A.restore(JSON.parse(JSON.stringify(atlas))),atlas);
 const hosts=a.board.tiles.map(t=>t.url).filter(Boolean);
 assert.ok(hosts.length>0&&hosts.every(u=>u==='https://example.org/'||u.endsWith('.example.org/')),JSON.stringify(hosts));
});
test('create, edit and validate a city without rebinding other boards',()=>{
 const a=A.defaults(),orig=structuredClone(a);
 const b=A.saveCity(a,{name:'South',scope:'Labs.Example.org',kind:'domain',preset:'narrows'},'local-test');
 assert.deepEqual(a,orig);assert.equal(b.cities.length,2);const c=b.cities[1];assert.equal(b.active,c.id);assert.equal(c.scope,'labs.example.org');assert.equal(c.board.links.length,0);assert.ok(!c.board.tiles.some(monitor));
 const d=A.saveCity(b,{name:'South LAN',kind:'subnet',scope:'2001:db8::/48'},c.id);assert.equal(d.cities[1].scope,'2001:db8::/48');assert.deepEqual(d.cities[1].board,c.board);
 for(const scope of ['192.0.2.0/33','192.0.2.300/24',':::/64','2001:db8::/129','192.0.2.12/24','1.2.3.4'])assert.throws(()=>A.normalize('subnet',scope));
 for(const scope of ['','https://demo.example','example..io','203.0.113.4','bad#name','foo.example:443'])assert.throws(()=>A.normalize('domain',scope));
 for(const mutate of [d=>d.cities.push(d.cities[0]),d=>d.active='missing',d=>d.cities[0].board.links.push({}),d=>d.cities[1].name='']){const bad=structuredClone(d);mutate(bad);assert.throws(()=>A.restore(bad))}
 assert.deepEqual(A.removeCity(d,c.id).cities,orig.cities);assert.throws(()=>A.removeCity(a,'harbor'));
});
test('example city keeps scopes distinct and never claims the live host aggregate',()=>{
 const [a]=A.defaults().cities;assert.equal(A.summary(a).host,false);assert.equal(A.summary(a).roster.length,7);assert.equal(A.summary(a).example,true);assert.equal(A.summary({...a,scope:'lab.example.org'}).example,false);
});
