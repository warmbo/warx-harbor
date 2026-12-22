import layout from '../layout.json' with {type:'json'};
import {upgrade, validate, cell, tile, monitor, sites, links} from './map.mjs';

export const slot='warx.harbor.atlas.v3';
export const maxCities=16;
export const presets=['harbor','narrows','blank'];

// A second skyline, in two banks connected by a pair of causeways.
const quays=[
  '...sgg....r..',
  '..l###...p#s.',
  '.d##f#...###.',
  '.t#bw#####c#s',
  '.p#gt#...#g#.',
  '..####.b.###.',
  '.s#ds#x#.#p#.',
  '.v#pp#####t#s',
  '..####...#g#.',
  '..g.s....###.',
  '.........sp..',
];
const key={'.':'water','#':'road',p:'plaza',s:'shop',g:'woods',l:'loft',f:'fin',r:'relay',b:'block7',v:'vault',d:'dome',c:'pool',t:'hub',w:'radio',x:'spire'};
const devices=[
 ['core',0,1,'Exchange','Switch','Core fabric'],['relay',4,-5,'Sky Relay','Bridge','Radio link'],
 ['vault',-5,2,'Archive','NAS','Cold storage'],['cache',4,2,'Cache','Server','Object store'],
 ['mast',-2,-2,'Beacon','Radio','Uplink'],['scope',-5,-3,'Watch','Sensor','Telemetry']
];
export function baseBoard(preset,example=false){
 const board=structuredClone(upgrade(layout));
 if(preset==='harbor'&&example) return validate(board);
 for(const [i,t] of board.tiles.entries()){
   Object.assign(t,{id:'t'+i,name:'',type:'',url:'',service:'',port:null,monitor:'none',auto:false});
   if(preset==='narrows'){
     const code=quays[t.y+5]?.[t.x+6]||'.';t.model=key[code];t.turn=i%4;
     t.scale=code==='x'?1.04:code==='f'?1.17:1;
   }else if(preset==='blank') t.model=t.x===0&&t.y===0?'plaza':'water';
 }
 if(preset==='narrows'){
   // Plant the two banks , leaving the river and both crossings intact.
   const banks=['....offg...g...','..ggfffo..oof..','.ooffffg..ggff.','.bfffffg.gofff.','.gfffffb..ggff.','.ogggff...obfg.','.bgggff..gffog.','.gfffom..boffg.','.gfffff..bofgg.','.bfffof...goff.','..gooff...bffg.','..ofmgo...gfoo.','...ggg....mggo.','...........g...'];
   for(const t of board.tiles)if(t.model==='water'){
     const ch=banks[t.y+6]?.[t.x+7];
     t.model=({o:'orchard',f:'field',g:'meadow',b:'bush',m:'mill'})[ch]||'water';
     if(t.model==='field')t.turn=t.x<0?1:0;
   }
   for(const [x,y,model] of [[-4,-5,'barn'],[3,5,'mill'],[4,5,'orchard'],[-3,1,'bush'],[-2,4,'field'],[1,0,'fort'],[-2,-4,'orchard'],[-5,-1,'pine']]){
     const t=cell(board,x,y);if(t.model!=='road')t.model=model;
   }
 }
 if(preset==='narrows')for(const [x,y,turn] of [[1,-3,2],[-2,6,0]])Object.assign(cell(board,x,y),{model:'bay',turn});
 board.links=[];
 if(preset==='narrows'&&example){
   for(const [id,x,y,name,type,service] of devices)Object.assign(cell(board,x,y),{id,name,type,service});
   board.links=[['relay','core','Wireless trunk'],['vault','core','Archive link'],['cache','core','Cache uplink'],['mast','core','Radio backhaul'],['scope','mast','Sensor relay'],['vault','cache','Replication']].map(([a,b,kind])=>({a,b,kind}));
 }else cell(board,0,0).id='core';
 return validate(board);
}
export const defaults=(legacy)=>({version:3,active:'harbor',cities:[
 {id:'harbor',name:'Example Harbor',description:'A generic example city with placeholder services, for exploring the map.',kind:'domain',scope:'example.org',preset:'harbor',board:legacy?validate(structuredClone(upgrade(legacy))):baseBoard('harbor',true)}
]});
// Parse CIDR locally; the scope is never a request destination.
export function normalize(kind,input){
 const raw=String(input??'').trim().toLowerCase();
 if(kind==='domain'){
  const s=raw.replace(/\.$/,'');
  if(s.length>253||!s.includes('.')||!/[a-z]/.test(s.split('.').at(-1))||!s.split('.').every(v=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(v)))throw Error('Enter a domain like labs.example.org, without a URL or port.');
  return s;
 }
 const invalid=()=>{throw Error('Enter a subnet in CIDR notation, e.g. 192.0.2.0/24 or 2001:db8::/48.')};
 if(kind!=='subnet'||!/^([0-9a-f.:]+)\/(0|[1-9]\d{0,2})$/.test(raw))invalid();
 const [ip,prefix]=raw.split('/'), v6=ip.includes(':'), bits=v6?128:32;
 if(Number(prefix)>bits)invalid();
 let host=ip,parts;
 if(v6){
  try{host=new URL('http://['+ip+']/').hostname.slice(1,-1)}catch{invalid()}
  const [left,right='']=host.split('::'),segments=s=>s?s.split(':'):[];
  const l=segments(left),r=segments(right);parts=[...l,...Array(8-l.length-r.length).fill('0'),...r].map(v=>parseInt(v,16));
 }else{
  parts=ip.split('.');if(parts.length!==4||parts.some(s=>!/^(0|[1-9]\d{0,2})$/.test(s)||+s>255))invalid();
 }
 const addr=parts.reduce((a,b)=>(a<<BigInt(v6?16:8))+BigInt(b),0n);
 if(addr% (1n<<BigInt(bits-Number(prefix))))throw Error('Use the network address, not an individual host.');
 return host+'/'+prefix;
}
const check=(ok,msg='Invalid city collection.')=>{if(!ok)throw Error(msg)};
const exact=(v,k)=>check(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(' ')===k);
export function restore(doc){
 exact(doc,'active cities version');
 check(doc.version===3&&Array.isArray(doc.cities)&&doc.cities.length>=1&&doc.cities.length<=maxCities);
 const ids=new Set(),names=new Set();
 for(const c of doc.cities){
  if(c && typeof c==='object' && !Object.hasOwn(c,'description'))c.description='';
  exact(c,'board description id kind name preset scope');
  check(typeof c.description==='string'&&c.description.length<=280&&!/[\u0000-\u0009\u000b-\u001f\u007f]/.test(c.description),'Use a plain-text description of up to 280 characters.');
  check(typeof c.id==='string'&&/^(harbor|narrows|local-[a-z0-9-]{1,48})$/.test(c.id)&&!ids.has(c.id));ids.add(c.id);
  check(typeof c.name==='string'&&c.name.trim()&&c.name.length<=36&&!/[\u0000-\u001f\u007f]/.test(c.name),'Use a name between 1 and 36 characters.');
  const name=c.name.trim().toLowerCase();check(!names.has(name),'Choose a different city name.');names.add(name);
  check(typeof c.scope==='string'&&c.scope===normalize(c.kind,c.scope));
  check(presets.includes(c.preset)&&(c.id.startsWith('local-')||c.preset===c.id));validate(c.board);
 }
 check(ids.has('harbor')&&ids.has(doc.active));return doc;
}
export function saveCity(doc,fields,id){
 const old=doc.cities.find(c=>c.id===id);
 check(old||doc.cities.length<maxCities,'This atlas is full. Remove a local city first.');
 const description=fields.description===undefined?old?.description??'':fields.description;
 check(typeof description==='string','Use plain text for the description.');
 const entry={id,name:fields.name.trim(),description:description.trim(),kind:fields.kind,scope:normalize(fields.kind,fields.scope),preset:old?.preset??fields.preset,board:old?.board??baseBoard(fields.preset)};
 return restore({version:3,active:id,cities:old?doc.cities.map(c=>c===old?entry:c):[...doc.cities,entry]});
}
export function removeCity(doc,id){
 check((id.startsWith('local-')||id==='narrows')&&doc.cities.some(c=>c.id===id),'The starter city is permanent.');
 return restore({...doc,active:doc.active===id?'harbor':doc.active,cities:doc.cities.filter(c=>c.id!==id)});
}
// A scope describes a map, never a data source. Only the original host owns the aggregate strip.
export function summary(c){
 const host=c.id==='harbor'&&c.kind==='domain'&&c.scope==='warx.org';
 const bindings=new Set(c.board.tiles.map(monitor).filter(Boolean));
 const roster=Object.keys(sites).filter(k=>host||bindings.has(k));
 const devices=c.board.tiles.filter(t=>t.name||t.type||t.service||t.url||t.port||t.monitor!=='none').length;
 const example=c.id==='harbor'?c.scope==='example.org':c.id==='narrows'&&c.scope==='192.0.2.0/24';
 return {host,example,roster,devices,links:links(c.board).length,monitors:bindings.size,roads:c.board.tiles.filter(t=>['road','trail'].includes(t.model)).length};
}