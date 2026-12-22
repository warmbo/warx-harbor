import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,restore,summary} from '../src/atlas.mjs';
import {models,validate,monitor,cell} from '../src/map.mjs';
import * as directory from '../src/library.mjs';
test('Home is a real starter lot, has no embedded home URL or borrowed monitor',()=>{
 const map=defaults().cities[0].board;assert.ok(models.home);const homes=map.tiles.filter(t=>t.model==='home');assert.equal(homes.length,1);assert.equal(homes[0].url,'');assert.equal(monitor(homes[0]),null);
});
const home={origin:'https://home.example.org',dashboards:[{name:'Overview',path:'lovelace',views:[{path:'0',name:'Main'}]},{name:'Office',path:'work-desk',views:[{name:'Lights',path:'light'}]}]};
test('Home destinations use only validated, listed dashboard/view pairs',()=>{
 const d=directory.homeViews(home);assert.equal(d[1].views[0].url,'https://home.example.org/work-desk/light');
 for(const origin of ['javascript:alert(1)','https://user:key@example.org','https://home.example.org/path','https://example.org?token=1'])assert.throws(()=>directory.homeViews({...home,origin}));
 for(const path of ['../x','//evil','a?key','%2e%2e',''])assert.throws(()=>directory.homeViews({...home,dashboards:[{name:'a',path,views:home.dashboards[0].views}]}));
});

test('WarTab creates one separate city, with each shortcut and module, without mutating drafts',()=>{
 const atlas=defaults(),prior=structuredClone(atlas);
 const entries=Array.from({length:87},(_,i)=>({name:i===0?'Home Assistant':`Project ${i}`,url:i===0?home.origin+'/':`https://example.org/${i}`,note:'',group:i>=61?'WarTab modules':'WarTab · Home / Projects'}));
 const doc={version:1,home,entries:[...entries,{name:'Empty',url:'',note:'',group:'WarTab · Home / Projects'}]};
 const result=directory.warCity(atlas,doc);assert.deepEqual(atlas,prior);assert.equal(result.cities.length,2);const city=result.cities.at(-1);assert.equal(summary(city).monitors,0);
 const lots=city.board.tiles.filter(t=>t.url);assert.equal(lots.length,entries.length);assert.equal(lots.find(t=>t.model==='home').url,home.origin+'/');assert.deepEqual(lots.map(t=>t.url).sort(),entries.map(e=>e.url).sort());assert.ok(lots.every(t=>[[1,0],[-1,0],[0,1],[0,-1]].some(([x,y])=>cell(city.board,t.x+x,t.y+y)?.model==='road')));
 assert.equal(directory.warCity(result,doc).cities.length,2);assert.deepEqual(restore(result),result);
 assert.throws(()=>directory.warCity(atlas,{...doc,entries:[...entries,...entries]}));
});

import * as weather from '../src/climate.mjs';
test('Swell rises offshore, is sheltered near the quays, and light bursts can be disabled',()=>{
 assert.equal(typeof weather.squall,'function');let peak=0,light=0,calm=0;
 for(let i=0;i<900;i++) {const t=i/30,s=weather.squall({weather:'violent',lightning:true},t);peak=Math.max(peak,Math.abs(weather.swell(11,9,t,s.wave)));light=Math.max(light,s.flash);calm=Math.max(calm,Math.abs(weather.swell(11,9,t,weather.squall({weather:'clear'},t).wave)));assert.ok(Math.abs(weather.swell(4,4,t,s.wave))<.095);assert.equal(weather.squall({weather:'violent',lightning:false},t).flash,0)}assert.ok(peak>.18&&calm<.025&&light>.6);
});

test('port calls use open approaches, stop at port and return offshore without crossing land',async()=>{
  assert.ok(models.port && models.bay);const {routes,voyage}=await import('../src/marine.mjs');
  const board=defaults().cities[0].board, lanes=routes(board);assert.equal(lanes.length,4);assert.ok(lanes.some(l=>l.port.model==='bay'));
  for(const l of lanes){const states=new Set();let distance=0;for(let i=0;i<=400;i++){
    const p=voyage(l,i/400);states.add(p.state);const land=cell(board,Math.round(p.x),Math.round(p.z));assert.ok(!land||land.model==='water');assert.ok(Number.isFinite(p.yaw));distance=Math.max(distance,Math.hypot(p.x-l.port.x,p.z-l.port.y));
    if(p.state==='Berthed')assert.ok(Math.hypot(p.x-l.port.x,p.z-l.port.y)<1.2);
  }assert.ok(distance>3);assert.deepEqual([...states],['Inbound','Berthed','Outbound','Turning']);}
  const closed=structuredClone(board);for(const t of closed.tiles)if(t.model==='water')t.model='woods';assert.equal(routes(closed).length,0);
});
