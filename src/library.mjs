import {tile,address,validate} from './map.mjs';
export function catalog(doc){
 if(doc?.version!==1||!Array.isArray(doc.entries)||doc.entries.length>5000)throw Error('Unsupported directory');
 for(const e of doc.entries){
 if(!e.name||!e.group||['name','group','note','url'].some(k=>typeof e[k]!=='string'||e[k].length>(k==='url'?420:56)||/[\0-\x1f]/.test(e[k])))throw Error('Invalid entry');
 if(e.url){const u=new URL(e.url);if(!/^https?:\/\//i.test(e.url)||u.username||u.password||u.search||u.hash)throw Error('Invalid destination')}
 }return doc.entries;
}
export function homeViews(home){
 const fail=()=>{throw Error('Invalid dashboard directory')};
 const origin=new URL(home?.origin);
 if(!['http:','https:'].includes(origin.protocol)||origin.origin!==home.origin||!Array.isArray(home.dashboards)||!home.dashboards.length||home.dashboards.length>64)fail();
 function list(rows){
   const paths=new Set();if(!Array.isArray(rows)||!rows.length||rows.length>256)fail();
   for(const r of rows){if(typeof r?.path!=='string'||!/^[a-z0-9_-]{1,100}$/i.test(r.path)||paths.has(r.path)||typeof r.name!=='string'||!r.name.trim()||r.name.length>80||/[\0-\x1f]/.test(r.name))fail();paths.add(r.path)}
   return rows;
 }
 return list(home.dashboards).map(d=>({name:d.name,path:d.path,views:list(d.views).map(v=>({name:v.name,path:v.path,url:`${origin.origin}/${d.path}/${v.path}`}))}));
}
export async function privateDirectory(){
 const r=await fetch('/admin/library.json',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Directory unavailable');const doc=await r.json();catalog(doc);return doc;
}
export async function homePanel(node,offline){
 if(offline){node.textContent='Dashboard controls are available in the online private editor.';return}
 node.textContent='Loading dashboards…';
 try{
  const doc=await privateDirectory(),boards=homeViews(doc.home);if(!node.isConnected)return;
  const q=s=>node.querySelector(s),key='warx.home.favorite.v1';let favorite='';
  try{favorite=localStorage.getItem(key)||''}catch{}
  node.innerHTML=`<h3>Home Assistant</h3><label>Dashboard<select id="haBoard"></select></label><label>View<select id="haView"></select></label><div class="row"><a class="primary" id="haOpen" target="_blank" rel="noopener noreferrer">Open controls ↗</a><button type="button" id="haPin"></button></div><small id="haState" role="status"></small><p>Controls open in Home Assistant. Its login and network access still apply.</p><a id="haManage" target="_blank" rel="noopener noreferrer">Manage dashboards ↗</a>`;
  q('#haManage').href=doc.home.origin+'/config/lovelace/dashboards';
  const b=q('#haBoard'),v=q('#haView'),pin=q('#haPin'),link=q('#haOpen');
  for(const d of boards)b.add(new Option(d.name,d.path));
  const stored=boards.find(d=>d.views.some(w=>w.url===favorite));if(stored)b.value=stored.path;
  function sync(){const w=boards[b.selectedIndex].views[v.selectedIndex];link.href=w.url;const active=favorite===w.url;
    pin.textContent=active?'Unpin':'Pin as default';pin.setAttribute('aria-pressed',String(active));q('#haState').textContent=active?'Default on this browser':`${boards.length} dashboards · ${v.options.length} views here`;}
  function choose(initial){v.replaceChildren();const d=boards[b.selectedIndex];for(const w of d.views)v.add(new Option(w.name,w.path));if(initial&&stored)v.value=d.views.find(w=>w.url===favorite).path;sync()}
  b.onchange=()=>choose(false);v.onchange=sync;choose(true);
  pin.onclick=()=>{const next=favorite===link.href?'':link.href;try{if(next)localStorage.setItem(key,next);else localStorage.removeItem(key);favorite=next;sync()}catch{q('#haState').textContent='Could not save in this browser.'}};
 }catch{if(node.isConnected){node.textContent='Dashboard directory unavailable. ';const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>homePanel(node,offline);node.append(retry)}}
}
export function place(board,id,entry){
 catalog({version:1,entries:[entry]});const n=structuredClone(board), t=tile(n,id);
 if(['water','pond','road','trail','plaza','woods','bush','meadow','field','orchard','pine'].includes(t.model)) t.model=entry.group.startsWith('Wiki')?'vault':entry.group.startsWith('WarTab')?'shop':'loft';
 if(entry.group.startsWith('WarTab ·')&&entry.name.toLowerCase()==='home assistant')t.model='home';
 Object.assign(t,{name:entry.name,type:'Project',service:entry.group,url:entry.url,port:null,monitor:'none',auto:false});return validate(n);
}
export function projects(node,{board,id,guard,commit,esc,offline}){
 const dest=tile(board,id), q=s=>node.querySelector(s);
 node.innerHTML='<summary>Project library · place on '+address(dest)+'</summary><div class="shelfBody"></div>';
 const body=q('.shelfBody');let loaded=false;
 node.ontoggle=async()=>{if(!node.open||loaded)return;loaded=true;
 if(offline){body.textContent='The private directory is available online in the owner editor. Use Tile properties to add a link offline.';return}
 body.textContent='Opening private directory…';
 try{
 const res=await fetch('/admin/library.json',{cache:'no-store',signal:AbortSignal.timeout(8000),redirect:'error'});if(!res.ok)throw Error();const doc=await res.json(),rows=catalog(doc);if(!node.isConnected)return;
 body.innerHTML=`<p>Snapshot · ${new Date(doc.at*1000).toLocaleDateString()} · Sources can overlap. WarTab links are saved destinations. No automatic checks.</p><select aria-label="Project source" id="libGroup"><option value="">All sources</option>${[...new Set(rows.map(e=>e.group))].sort().map(g=>`<option>${esc(g)}</option>`).join('')}</select><input id="libSearch" type="search" placeholder="Search projects, sites and docs" aria-label="Search projects"><small id="libCount"></small><div id="libList"></div><div id="libChosen"></div>`;
 function filter(){const group=q('#libGroup').value, text=q('#libSearch').value.trim().toLowerCase();const matches=rows.filter(e=>(!group||group===e.group)&&[e.name,e.group,e.note,e.url].some(v=>v.toLowerCase().includes(text)));q('#libCount').textContent=matches.length+' of '+rows.length+' references';q('#libChosen').replaceChildren();const list=q('#libList');list.innerHTML=matches.map((e,i)=>`<button type="button" data-entry="${i}">${esc(e.name)}<small>${esc(e.group)}</small></button>`).join('');list.scrollTop=0;
 list.onclick=e=>{const b=e.target.closest('[data-entry]');if(!b)return;const entry=matches[b.dataset.entry];const preview=place(board,id,entry), lot=tile(preview,id);q('#libChosen').innerHTML=`<p><b>${esc(entry.name)}</b> · ${esc(entry.note)}<br>${esc(entry.url||'No link supplied')}<br>Replace the assignment at ${address(dest)} (${esc(dest.name||dest.model)}) with ${esc(lot.model)}. Manual links stay, monitor resets to None.</p><button class="primary" id="placeProject">Place on ${address(dest)}</button>`;q('#placeProject').onclick=()=>{if(node.isConnected&&guard())commit(preview,'Project placed · Undo to revert')};};}
 q('#libSearch').oninput=q('#libGroup').onchange=filter;filter();
 }catch{body.textContent='Private directory unavailable. Close and reopen to retry.';loaded=false}};
}

import {saveCity,restore} from './atlas.mjs';
export const warId='local-wartab-wharf';
export function warCity(atlas,doc){
 if(atlas.cities.some(c=>c.id===warId))return restore({...atlas,active:warId});
 const rows=catalog(doc).filter(e=>e.url&&(e.group.startsWith('WarTab ·')||e.group==='WarTab modules'));
 if(!rows.length||rows.length>88)throw Error('The directory needs between 1 and 88 destinations. Nothing changed.');
 const group=e=>e.group.split(' / ').at(-1);
 const rank=e=>e.name.toLowerCase()==='home assistant'?-1:group(e)==='Projects'?0:e.group==='WarTab modules'?2:1;
 rows.sort((a,b)=>rank(a)-rank(b)||a.group.localeCompare(b.group));
 const modules=rows.filter(e=>e.group==='WarTab modules').length;
 const source=rows.find(e=>e.group==='WarTab modules')||rows[0];
 const next=saveCity(atlas,{name:'WarTab Wharf',kind:'domain',scope:new URL(source.url).hostname,preset:'blank',description:`${rows.length-modules} shortcuts and ${modules} module references. Search Network for a name or group. Modules open WarTab; no health checks are added.`},warId);
 const city=next.cities.find(c=>c.id===warId),lots=[];
 for(const t of city.board.tiles){
  if(Math.max(Math.abs(t.x),Math.abs(t.y))>6)continue;
  if(t.y%3===0||Math.abs(t.x)===6)t.model='road';
  else{t.model='woods';lots.push(t)}
 }
 for(const [x,y,turn,model] of [[7,2,1,'bay'],[-7,-2,3,'port']])Object.assign(city.board.tiles.find(t=>t.x===x&&t.y===y),{turn,model});
 const order=[1,-1,2,-2,4,-4,5,-5],column=[0,1,-1,2,-2,3,-3,4,-4,5,-5];
 lots.sort((a,b)=>order.indexOf(a.y)-order.indexOf(b.y)||column.indexOf(a.x)-column.indexOf(b.x));
 const styles={Projects:['hub','loft','dome','fin','vault','relay'],Media:['radio','dome','block4'],Infrastructure:['vault','relay','block6'],Services:['block1','block3','loft'],'WarTab modules':['block0','shop','block2']};
 for(const [i,e] of rows.entries()){
  const t=lots[i],options=styles[group(e)]||['shop','block5','block7'];
  const isHome=e.name.toLowerCase()==='home assistant'&&(!doc.home||new URL(e.url).origin===doc.home.origin);
  Object.assign(t,{name:e.name,type:isHome?'Home Assistant':e.group==='WarTab modules'?'WarTab module':'Project',service:e.group,url:e.url,monitor:'none',auto:false,model:isHome?'home':options[i%options.length],scale:isHome?1.35:.72+(i%5)*.09,turn:(t.y+6)%3===1?2:0});
 }
 return restore(next);
}

