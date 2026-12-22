import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {upgrade,validate,links} from '../src/map.mjs';
import {builder} from '../src/builder.mjs';
test('drone delivery links exist, validate, and the builder can add or remove them', () => {
  const board=upgrade(JSON.parse(fs.readFileSync('layout.json')));
  validate(board);
  const drones=links(board).filter(e=>/drone/i.test(e.kind||''));
  assert.ok(drones.length>=2&&drones.every(e=>e.manual&&e.kind==='Drone delivery'));
  // builder drone tool
  let current=board, commits=[];
  const b=builder({map:()=>current,theme:()=> 'harbor',selected:()=>null,commit(n,msg){validate(n);current=n;commits.push(msg)},select(){},toast(){},activate(){},guard:()=>true});
  const handlers={},node={innerHTML:'',addEventListener(k,f){handlers[k]=f},removeEventListener(){},querySelector(){return null}};
  b.mount(node);handlers.click({target:{closest:()=>({dataset:{builderTool:'drone'}})}});
  b.pick('relay');b.pick('gardens');            // toggles the existing drone link off
  assert.equal(links(current).filter(e=>/drone/i.test(e.kind||'')).length,drones.length-1);
  b.pick('relay');b.pick('gardens');            // toggles it back on
  assert.equal(links(current).filter(e=>/drone/i.test(e.kind||'')).length,drones.length);
  assert.equal(commits.length,2);
});
