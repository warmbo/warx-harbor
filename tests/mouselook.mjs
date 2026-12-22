import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const live=process.argv[2]==='live', url=live?'https://warx.org/':pathToFileURL('release/Warx-Harbor.html').href;
const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-webgl']});
try{
for (const mode of ['capture','fallback','touch']){
 const touch=mode==='touch', p=await b.newPage({hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1280,height:800}}), errors=[];
 p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));
 if(!live){await p.context().setOffline(true);p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected network request')})}
 if(mode==='fallback')await p.addInitScript(()=>{Element.prototype.requestPointerLock=()=>Promise.reject(new Error('denied'))});
 await p.goto(url); await p.waitForSelector('.pin');
 const lock=()=>p.evaluate(()=>document.pointerLockElement===document.querySelector('#city'));
 const camera=()=>p.evaluate(()=>window.harbor?.walk.camera.rotation.asArray());
 if(touch)await p.tap('#walk');else if(mode==='fallback'){await p.click('#network');await p.click('[data-id=core]');await p.click('[data-action=walk]')}else await p.click('#walk');
 await p.waitForSelector('.walk-hud:visible');await p.waitForTimeout(200);
 const locked=await lock();const start=await camera();
 if(touch){const session=await p.context().newCDPSession(p);for(const [type,x] of [['touchStart',130],['touchMove',250],['touchEnd',0]])await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:340}]:[]})}
 else{await p.mouse.move(530,330);await p.waitForTimeout(270)}
 const before=touch?start:await camera();if(!touch)await p.mouse.move(740,409,{steps:10});await p.waitForTimeout(280);const after=await camera();
 console.log(mode,'locked:',locked,'camera:',before,after);if(!live){assert.ok(after[1]-before[1]>.18,'rightward motion should turn right without holding a button');if(!touch)assert.ok(after[0]-before[0]>.06,'downward motion should pitch down')}
 assert.equal(locked,mode==='capture');
 if(touch)await p.tap('.walk-exit');else await p.keyboard.press('Escape');
 await p.waitForSelector('.walk-hud',{state:'hidden'});await p.waitForFunction(()=>!document.pointerLockElement);await p.click('#cities');await p.click('#leaveAtlas');
 if(mode==='capture'){await p.click('#network');await p.click('[data-id=core]');await p.click('[data-action=walk]');await p.waitForFunction(()=>document.pointerLockElement?.id==='city');await p.evaluate(()=>document.exitPointerLock());await p.waitForSelector('.walk-hud',{state:'hidden'})}
 assert.deepEqual(errors,[]);await p.close();
}
console.log('PASS mouse look',live?'public HTTPS':'offline');
}finally{await b.close()}
