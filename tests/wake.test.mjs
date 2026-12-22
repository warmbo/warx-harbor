import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {defaults} from '../src/atlas.mjs';
import {shipping, routes, voyage, floatVessel} from '../src/marine.mjs';

test('vessels leave shader-driven wakes instead of attached foam strips', () => {
  const marine=fs.readFileSync(new URL('../src/marine.mjs',import.meta.url),'utf8');
  const sea=fs.readFileSync(new URL('../src/shaders.mjs',import.meta.url),'utf8');
  assert.ok(!/wake\.mesh|foam\.mesh|id\+' wake'/.test(marine),'marine must not attach a foam mesh');
  assert.ok(/wakeA\[8\]/.test(sea)&&/Kelvin/.test(sea),'sea shader carries modelled wake');
  assert.ok((sea.match(/wakeA\[wi\]/g)||[]).length>1,'wake uniforms used in both sea vertex and fragment');
  assert.ok(/wlift/.test(sea),'sea vertex shader lifts geometry into wake ridges');
  assert.ok(/wakeDir/.test(marine),'vessel wake direction follows travel heading');
  const engine=new NullEngine(),scene=new Scene(engine);
  const board=defaults().cities[0].board, lanes=routes(board), ships=shipping(scene,{surface:null},board);
  assert.ok(ships.length>=4&&ships.length===lanes.length);
  for(const s of ships){assert.equal(s.wake,undefined);assert.ok(s.hull>0&&s.halfBeam>0);assert.equal(s.obj.getChildren().length,0)}
  for(const l of lanes){for(const d of [.1,.3,.7,.86]){const p=voyage(l,d);assert.ok(Number.isFinite(p.x)&&p.wake>=0&&p.wake<=1)}}
  assert.ok(lanes.every(l=>l.reach>18),'port approaches run well out into the fog');
  const far=ships[0];far.route.reach=24;far.d=.86;floatVessel(far,0,{ships:true});
  assert.ok(far.obj.scaling.x<.3,'far vessels shrink toward the fog');
  far.d=.72;floatVessel(far,0,{ships:true});assert.ok(far.obj.scaling.x>.9,'mid-channel vessels render at full size');
  scene.dispose();engine.dispose();
});
