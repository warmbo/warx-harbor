import test from 'node:test';
import assert from 'node:assert/strict';
import { atmosphere } from '../src/shaders.mjs';
import { horizon, neighborShapes } from '../src/horizon.mjs';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';

test('daylight, weather and bounded fog respond to settings', () => {
  assert.ok(atmosphere({hour:14,theme:'meadow'}).daylight > atmosphere({hour:21}).daylight);
  assert.equal(atmosphere({weather:'rain'}).wetness, .8);
  assert.equal(atmosphere({weather:'clear'}).wetness, 0);
  assert.equal(atmosphere({fog:8}).fog, 1);
  assert.equal(atmosphere({fog:-1}).fog, 0);
  assert.deepEqual(atmosphere({hour:24}), atmosphere({hour:0}));
});
test('neighbor geometry consumes only bounded tile coordinates and models', () => {
  const a = [{name:'private',board:{tiles:[{x:1,y:2,model:'spire',name:'secret'}, {x:0,y:0,model:'water'}, {x:Infinity,y:1}]}}];
  assert.deepEqual(neighborShapes([{board:{tiles:['trail','meadow','bush','pond','orchard','pine'].map(model=>({model,x:0,y:0}))}}]),[[]]);
  assert.deepEqual(neighborShapes(a), [[{x:1,y:2,height:1.1}]]);
});
test('horizon toggles are independent and meshes are disposable and nonpickable', () => {
  const engine = new NullEngine(), scene = new Scene(engine), mat = {surface:null};
  const city = [{board:{tiles:[{x:0,y:0,model:'spire'}]}}];
  for (const key of ['backgroundCity','backgroundLand']) {
    const result = horizon(scene,mat,city,{[key]:true});
    assert.equal(result.length,1); assert.equal(result[0].isPickable,false);
    result.forEach(mesh=>mesh.dispose());
  }
  assert.equal(horizon(scene,mat,city,{neighbors:true}).length,0);
  assert.equal(horizon(scene,mat,city,{}).length,0);
  scene.dispose(); engine.dispose();
});

test('violent storm darkens day and wets roads',()=>{const s=atmosphere({weather:'violent',hour:14});assert.ok(s.wetness===1&&s.cloudiness>.94&&s.daylight<.7);});
