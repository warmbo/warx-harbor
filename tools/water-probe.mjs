import {defaults} from "../src/atlas.mjs";
const b=defaults().cities[0].board;
const water=b.tiles.filter(t=>t.model==='water');
const near=water.map(t=>[t.x,t.y,Math.hypot(t.x,t.y)]).sort((a,b)=>a[2]-b[2]).slice(0,14);
console.log('nearest water',JSON.stringify(near));
const land=new Set(b.tiles.filter(t=>!['water','ingress','egress'].includes(t.model)).map(t=>t.x*32+t.y));
// water tile with land within 3 (shadow caster over it from a building edge) but itself open enough
const cand=water.find(t=>{let landNear=0;for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++)if(land.has((t.x+dx)*32+(t.y+dy)))landNear++;return landNear>=4&&landNear<=14});
console.log('candidate', cand?[cand.x,cand.y]:null);
