import test from 'node:test';import assert from 'node:assert/strict';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';import {Scene} from '@babylonjs/core/scene.js';import {Vector3} from '@babylonjs/core/Maths/math.vector.js';import {materials} from '../src/shaders.mjs';
test('bed and water have independent materials; changing daylight invalidates paused depth',()=>{
 const e=new NullEngine(),s=new Scene(e),m=materials(s,null);assert.ok(m.bed,'missing bed material');assert.ok(m.water.needAlphaBlending());
 const pose={hour:12,quality:'auto',paused:true,clock:5};m.update(Vector3.Zero(),0,pose);assert.equal(m.shadow.refreshRate,0);assert.ok(m.shadow._shouldRender());m.update(Vector3.Zero(),0,pose);assert.equal(m.shadow.currentRefreshId,1);m.update(Vector3.Zero(),0,{...pose,hour:14});assert.equal(m.shadow.currentRefreshId,-1);s.dispose();e.dispose();
});
