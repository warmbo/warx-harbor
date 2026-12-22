import {test} from 'node:test';
import assert from 'node:assert/strict';
import {builder} from '../src/builder.mjs';
import {upgrade,validate} from '../src/map.mjs';
import fs from 'node:fs';
const initial=()=>upgrade(JSON.parse(fs.readFileSync('layout.json')));
function setup(){
 let board=initial(),allow=true,activations=0,commits=[],selected=null,notices=[];
 const handlers={};const node={innerHTML:'',addEventListener(k,f){handlers[k]=f},removeEventListener(k){delete handlers[k]}};
 const b=builder({map:()=>board,theme:()=> 'harbor',selected:()=>selected,commit(n,msg){validate(n);board=n;commits.push(msg)},select(id){selected=id},toast(msg){notices.push(msg)},activate(){activations++},guard:()=>allow});
 b.mount(node);
 return {b,node,get board(){return board},get commits(){return commits},get activations(){return activations},get notices(){return notices},set allow(v){allow=v},click(key,value){handlers.click({target:{closest(){return {dataset:{[key]:value}}}}})},change(key,value,checked){handlers.change({target:{dataset:{builderField:key},value,checked}})}};
}
test('builder starts inactive, renders catalog and keeps state across mounts',()=>{
 const s=setup();assert.equal(s.b.active,false);assert.deepEqual(s.b.previewIds,[]);assert.match(s.node.innerHTML,/Builder/);assert.match(s.node.innerHTML,/data-builder-model="pine"/);
 s.click('builderTool','line');assert.equal(s.b.active,true);assert.equal(s.activations,1);
 const node={innerHTML:'',addEventListener(){},removeEventListener(){}};s.b.mount(node);assert.match(node.innerHTML,/aria-pressed="true">Line/);s.b.cancel();assert.equal(s.b.active,false);
});
test('stamp commits once, validates and preserves identity, links and named plots',()=>{
 const s=setup(),old=s.board, snapshot=structuredClone(old),named=old.tiles.find(t=>t.name),neighbor=old.tiles.find(t=>!t.name&&Math.abs(t.x-named.x)+Math.abs(t.y-named.y)===1);
 s.click('builderModel','road');s.b.hover(named.id);assert.ok(!s.b.previewIds.includes(named.id));s.b.pick(named.id);
 assert.deepEqual(old,snapshot);assert.equal(s.board.tiles.find(t=>t.id===named.id).model,named.model);assert.equal(s.board.tiles.find(t=>t.id===neighbor.id).model,'road');assert.deepEqual(s.board.links,old.links);assert.equal(s.commits.length,1);validate(s.board);
});
test('line is a single transaction, can be cancelled, and obeys guard',()=>{
 const s=setup(),tiles=s.board.tiles.filter(t=>t.y===7&&!t.name),a=tiles[0],z=tiles[4];
 s.click('builderTool','line');s.allow=false;s.b.pick(a.id);assert.equal(s.commits.length,0);s.allow=true;s.b.pick(a.id);s.b.hover(z.id);assert.equal(s.b.previewIds.length,5);s.click('builderAction','stroke');assert.equal(s.commits.length,0);s.b.pick(a.id);s.b.pick(z.id);assert.equal(s.commits.length,1);for(const t of tiles.slice(0,5))assert.equal(s.board.tiles.find(v=>v.id===t.id).model,'road');
});
test('rectangle previews all eligible cells and commits once',()=>{
 const s=setup(),a=s.board.tiles.find(t=>t.x===4&&t.y===5),b=s.board.tiles.find(t=>t.x===6&&t.y===7);
 s.click('builderTool','rectangle');s.b.pick(a.id);s.b.hover(b.id);assert.equal(s.b.previewIds.length,9);s.b.pick(b.id);assert.equal(s.commits.length,1);assert.equal(s.board.tiles.filter(t=>t.x>=4&&t.x<=6&&t.y>=5&&t.y<=7&&t.model==='road').length,9);
});
test('flood respects protected barriers and eyedropper does not commit',()=>{
 const s=setup(),t=s.board.tiles.find(t=>t.model==='water'&&!t.name);s.click('builderTool','eyedropper');s.b.pick(t.id);assert.equal(s.commits.length,0);s.click('builderModel','road');s.click('builderTool','flood');s.b.hover(t.id);const count=s.b.previewIds.length;assert.ok(count>1);s.b.pick(t.id);assert.equal(s.commits.length,1);assert.match(s.commits[0],new RegExp(`${count} tiles`));
});
