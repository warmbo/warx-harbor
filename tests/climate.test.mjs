import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { climate } from '../src/climate.mjs';

const originalFetch = globalThis.fetch;
const memory = () => { const m = new Map(); return { getItem:k => m.get(k) ?? null, setItem:(k,v) => m.set(k,v), m }; };
Object.defineProperty(globalThis, 'localStorage', {value:memory(), configurable:true, writable:true});
afterEach(() => { globalThis.fetch=originalFetch; globalThis.localStorage=memory(); });
function panel() {
  const handlers={};
  return {innerHTML:'', ownerDocument:{activeElement:null}, addEventListener:(n,f)=>handlers[n]=f, removeEventListener(){}, contains:()=>true, querySelector:s=>s==='#climate-zip'?{value:'10001'}:null,
    input(name,value,type='select-one'){handlers.change({target:{dataset:{climate:name},value,type,checked:value}})},
    click(action){handlers.click({target:{closest:()=>({dataset:{action}})}})} };
}
const tick = () => new Promise(r=>setTimeout(r,0));
test('city defaults expose the environment contract', () => {
  const c=climate(); c.load('harbor','harbor'); assert.equal(c.env.hour,21); assert.equal(c.env.theme,'harbor');
  c.load('narrows','meadow'); assert.equal(c.env.hour,14); assert.equal(c.env.theme,'meadow'); assert.match(c.summary,/clear/i);
});
test('city preferences are isolated and malformed values normalized', () => {
  localStorage.setItem('warx.climate.harbor',JSON.stringify({hour:999,weather:'alien',fog:-3,quality:'fast',backgroundCity:'yes'}));
  const c=climate(); c.load('harbor','harbor'); assert.equal(c.env.hour,24); assert.equal(c.env.weather,'clear'); assert.equal(c.env.fog,0); assert.equal(c.env.quality,'auto'); assert.equal(c.env.backgroundCity,true);
  c.load('other','meadow'); assert.equal(c.env.hour,14);
});
test('controls notify appropriate render invalidations', () => {
  const events=[], p=panel(), c=climate({change:r=>events.push(r)}); c.load('x','harbor'); c.mount(p);
  p.input('quality','eco'); p.input('backgroundLand',false,'checkbox'); p.input('weather','snow');
  assert.deepEqual(events,['quality','horizon','display']); assert.equal(c.env.weather,'snow'); assert.equal(c.env.backgroundLand,false);
  assert.match(p.innerHTML,/Zippopotam\.us/); assert.match(p.innerHTML,/Open-Meteo/);
});
test('cycle respects pause and day length', () => {
  const p=panel(), c=climate(); c.load('x','harbor'); c.mount(p); p.input('timeMode','cycle'); p.input('dayMinutes','1');
  c.frame(15,true); assert.equal(c.env.hour,21); c.frame(15,false); assert.equal(c.env.hour,3);
});
test('offline opt-in never makes requests', async () => {
  let calls=0; globalThis.fetch=async()=>{calls++; throw Error()}; const p=panel(), c=climate({offline:true}); c.load('x','harbor'); c.mount(p); p.click('follow'); await tick(); assert.equal(calls,0); assert.match(p.innerHTML,/Offline/);
});
test('consented ZIP uses only documented providers and updates weather', async () => {
  const calls=[]; globalThis.fetch=async url=>{calls.push(url); return {ok:true,json:async()=>calls.length===1?{places:[{latitude:'40.7484',longitude:'-73.9967'}]}:{current:{weather_code:95}}}};
  const p=panel(), c=climate(); c.load('x','harbor'); c.mount(p); p.click('follow'); await tick(); assert.equal(c.env.weather,'storm'); assert.match(calls[0],/^https:\/\/api\.zippopotam\.us\/us\/10001$/); assert.match(calls[1],/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?/); p.click('stop');
});
test('aborted stale requests cannot change another city', async () => {
  let resolve; globalThis.fetch=()=>new Promise(r=>resolve=r); const p=panel(), c=climate(); c.load('one','harbor'); c.mount(p); p.click('follow'); c.load('two','meadow'); resolve({ok:true,json:async()=>({places:[{latitude:'40',longitude:'-73'}]})}); await tick(); assert.equal(c.env.theme,'meadow'); assert.equal(c.env.weather,'clear');
});
test('particle drawing balances canvas state', () => {
  const p=panel(), c=climate(); c.load('x','harbor'); c.mount(p); p.input('weather','rain'); const calls=[]; const ctx={save(){calls.push('save')},restore(){calls.push('restore')},beginPath(){},moveTo(){},lineTo(){},stroke(){}}; c.draw(ctx,400,300,1); assert.deepEqual(calls,['save','restore']);
});

test('local forecast projects bounded weather fields and clears them on stop',async()=>{
 const p=panel(),c=climate(),calls=[];globalThis.fetch=async url=>{calls.push(url);return {ok:true,json:async()=>calls.length===1?{places:[{latitude:'40',longitude:'-73'}]}:{current:{weather_code:61,wind_speed_10m:12,wind_direction_10m:270,temperature_2m:0,cloud_cover:87,precipitation:1.2},daily:{sunrise:['2026-12-22T07:10'],sunset:['2026-12-22T16:28']}}}};
 c.load('harbor','harbor');c.mount(p);p.click('follow');await tick();
 try{assert.match(calls[1],/wind_speed_10m/);assert.equal(c.env.station.wind,12);assert.equal(c.env.station.cover,.87);assert.match(p.innerHTML,/0°F/);assert.match(p.innerHTML,/07:10/);assert.match(p.innerHTML,/12 mph/)}finally{p.click('stop')}
 assert.equal(c.env.station,null);assert.doesNotMatch(p.innerHTML,/12 mph/);
});

test('Violent storm has a heavy, gusting rain field with a lightning opt-out',()=>{
 const p=panel(),c=climate();c.load('gale','harbor');c.mount(p);p.input('weather','violent');assert.equal(c.env.weather,'violent');assert.match(p.innerHTML,/Violent storm/);p.input('lightning',false,'checkbox');assert.equal(c.env.lightning,false);
 const strokes=[];const ctx={save(){},restore(){},beginPath(){},stroke(){},moveTo(x,y){this.x=x;this.y=y},lineTo(x,y){strokes.push([x-this.x,y-this.y])}};
 c.draw(ctx,1280,720,2);assert.ok(strokes.length>320);const drift=strokes[0][0];strokes.length=0;c.draw(ctx,1280,720,4);assert.notEqual(drift,strokes[0][0]);c.load('gale','harbor');assert.equal(c.env.lightning,false);
});
