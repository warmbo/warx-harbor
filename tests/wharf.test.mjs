import {test} from 'node:test';import assert from 'node:assert/strict';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';import {Scene} from '@babylonjs/core/scene.js';
import {defaults} from '../src/atlas.mjs';import {district} from '../src/district.mjs';
const board=defaults().cities[0].board;
test('ordinary Harbor includes the waterfront treatments and distance switches',()=>{
 const engine=new NullEngine(),scene=new Scene(engine),ctx={fillRect(){},createRadialGradient(){return {addColorStop(){}}}};
 const tex={getContext:()=>ctx,getSize:()=>({width:512}),update(){}};
 const city=district(scene,{surface:null,light:null},board,tex,'harbor');
 const channels=m=>new Set(Array.from(m.getVerticesData('color')).filter((_,i)=>i%4===3));
 for(const [id,k] of [['t94',20],['t94',21],['t108',24],['t108',25],['t93-detail',23]])assert.ok(channels(scene.getMeshByName(id)).has(k),`${id} lacks material ${k}`);
 const detail=scene.getMeshByName('t94-detail');city.updateLOD({x:-1,y:.1,z:-3});assert.ok(detail.isEnabled());city.updateLOD({x:10,y:5,z:10});assert.ok(!detail.isEnabled());
 const surface=new Set(city.meshes.flatMap(m=>[...channels(m)]));for(const k of [26,27,28,29])assert.ok(surface.has(k),'missing street material '+k);
 scene.dispose();engine.dispose();
});
