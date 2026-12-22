import {validate} from './map.mjs';

const groups={
 'Ground':['water','plaza','road','trail','field','meadow','pond'],
 'Nature':['woods','bloom','bush','pine','orchard'],
 'Homes':['home','cottage','barn','mill','fort','block0','block1','block2','block3','block4','block5','block6','block7','block8'],
 'Waterfront':['port','bay','ingress','egress','router'],
 'Landmarks':['spire','radio','hub','dome','loft','vault','relay','fin','pool','shop']
};
import {displayName as title} from './garden.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamps={single:[[0,0]],square:[[0,0],[1,0],[0,1],[1,1]],cross:[[0,0],[1,0],[-1,0],[0,1],[0,-1]],avenue:[[0,0],[1,0],[2,0]]};
const zones={residential:['cottage','block0','block2'],commercial:['shop','block1','block6'],parks:['meadow','bush','pine','bloom'],farming:['field','orchard','barn']};
const coords=(x,y)=>`${x},${y}`;
export function artwork(model,theme){
 const image=typeof __TILE_IMAGES__!=='undefined'&&__TILE_IMAGES__?.[theme+':'+model];
 return image?`<img class="tileImage" width="128" height="104" alt="" src="data:image/png;base64,${image}">`:'';
}
export function builder(options){
 let node=null,active=false,tool='stamp',model='road',stamp='square',turn=0,scale=1,category='All',query='',zone='residential',protect=true,start=null,over=null;
 const getTile=id=>options.map()?.tiles.find(t=>t.id===id);
 const isProtected=t=>protect&&!!t.name?.trim();
 function footprint(end){
  const board=options.map(), endTile=getTile(end); if(!endTile)return [];
  const index=new Map(board.tiles.map(t=>[coords(t.x,t.y),t])), found=[];
  const add=(x,y)=>{const t=index.get(coords(x,y));if(t&&!found.includes(t))found.push(t)};
  if(tool==='flood'){
   const todo=[endTile],seen=new Set();while(todo.length){const t=todo.pop();if(!t||seen.has(t.id)||t.model!==endTile.model||isProtected(t))continue;seen.add(t.id);found.push(t);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])todo.push(index.get(coords(t.x+dx,t.y+dy)));}
  }else if((tool==='line'||tool==='rectangle'||tool==='zone')&&start){
   const a=getTile(start);if(!a)return [];
   if(tool==='rectangle'||tool==='zone'){for(let x=Math.min(a.x,endTile.x);x<=Math.max(a.x,endTile.x);x++)for(let y=Math.min(a.y,endTile.y);y<=Math.max(a.y,endTile.y);y++)add(x,y);}
   else {let x=a.x,y=a.y,dx=Math.abs(endTile.x-x),dy=Math.abs(endTile.y-y),sx=x<endTile.x?1:-1,sy=y<endTile.y?1:-1,err=dx-dy;for(;;){add(x,y);if(x===endTile.x&&y===endTile.y)break;let e=2*err;if(e>-dy){err-=dy;x+=sx}if(e<dx){err+=dx;y+=sy}}}
  }else if(tool==='stamp'){
   for(const [x,y] of stamps[stamp]){let dx=x,dy=y;for(let i=0;i<turn;i++)[dx,dy]=[-dy,dx];add(endTile.x+dx,endTile.y+dy)}
  }else add(endTile.x,endTile.y);
  return found.filter(t=>!isProtected(t));
 }
 function target(t){if(tool==='erase')return 'water';if(tool==='zone'){const list=zones[zone];return list[((t.x*31+t.y*17)%list.length+list.length)%list.length]}return model}
 function changes(ids){return ids.filter(t=>t.model!==target(t)||t.turn!==turn||t.scale!==scale)}
 function render(){
  if(!node)return; const theme=options.theme(), current=getTile(over||options.selected()), preview=active&&over?footprint(over):[], changed=changes(preview);
  const currentDialog=node.querySelector?.('dialog');
  if(currentDialog?.open)return;
  const oldScroll=node.querySelector?.('.builder-catalog')?.scrollTop||0;
  const models=Object.entries(groups).flatMap(([group,items])=>items.map(m=>`<button type="button" class="builder-model${m===model?' is-selected':''}" data-builder-model="${m}" aria-pressed="${m===model}">${artwork(m,theme)}<span>${esc(title(m,theme))}</span></button>`)).join('');
  node.innerHTML=`<section class="builder"><div class="builder-title"><button type="button" id="openGallery" aria-haspopup="dialog">Artwork · ${esc(title(model,theme))}</button><button type="button" data-builder-action="${active?'cancel':'start'}">${active?'Stop brush':'Select brush'}</button></div><p class="builder-hint">Choose a brush, then click the map.</p><div class="builder-tools" role="group" aria-label="Builder tools">${[['stamp','Stamp'],['line','Line'],['rectangle','Rectangle'],['flood','Flood'],['zone','Zone'],['erase','Erase'],['eyedropper','Eyedropper'],['drone','Drone link']].map(([id,label])=>`<button type="button" data-builder-tool="${id}" aria-pressed="${active&&tool===id}">${label}</button>`).join('')}</div><div class="builder-options"><label ${tool==='stamp'?'':'hidden'}>Stamp<select data-builder-field="stamp">${Object.keys(stamps).map(v=>`<option value="${v}" ${v===stamp?'selected':''}>${v}</option>`).join('')}</select></label><label ${tool==='zone'?'':'hidden'}>Zone<select data-builder-field="zone">${Object.keys(zones).map(v=>`<option value="${v}" ${v===zone?'selected':''}>${v}</option>`).join('')}</select></label><label>Rotation<select data-builder-field="turn">${[0,1,2,3].map(v=>`<option value="${v}" ${v===turn?'selected':''}>${v*90}°</option>`).join('')}</select></label><label>Scale<input data-builder-field="scale" type="number" min="0.45" max="2" step="0.05" value="${scale}"></label></div><label class="builder-protect"><input type="checkbox" data-builder-field="protect" ${protect?'checked':''}> Protect named plots</label><div class="builder-preview"><div>${current?artwork(current.model,theme):''}<small>Before<br>${current?esc(title(current.model,theme)):'Hover a tile'}</small></div><span aria-hidden="true">→</span><div>${artwork(current?target(current):model,theme)}<small>After<br>${esc(title(current?target(current):model,theme))}</small></div><strong>${changed.length} change${changed.length===1?'':'s'}<br><small>${preview.length} eligible</small></strong></div><p class="builder-hint">${start?'Choose an end tile, or cancel the stroke.':active?'Hover to preview · click to apply':'Select a tool to begin.'}</p>${start?'<button type="button" data-builder-action="stroke">Cancel stroke</button>':''}<dialog id="gallery" aria-labelledby="galleryTitle"><div class="builder-catalog-head"><h4 id="galleryTitle">Artwork</h4><button id="closeGallery" aria-label="Close artwork" type="button">Close</button></div><input type="search" data-builder-field="query" aria-label="Search artwork" placeholder="Search artwork" value="${esc(query)}"><div class="builder-categories">${['All',...Object.keys(groups)].map(v=>`<button type="button" data-builder-category="${v}" aria-pressed="${category===v}">${v}</button>`).join('')}</div><div class="builder-catalog">${models||'<p>No matching artwork.</p>'}</div></dialog></section>`;
  const dialog=node.querySelector?.('#gallery');
  if(dialog){
   const trigger=node.querySelector('#openGallery');
   trigger.onclick=()=>dialog.showModal();
   dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close();}});
   node.querySelector('#closeGallery').onclick=()=>dialog.close();
   const search=dialog.querySelector('input');
   const filter=()=>{const q=search.value.trim().toLowerCase();query=q;
     const items=[...dialog.querySelectorAll('[data-builder-model]')];let count=0;
     for(const el of items){const id=el.dataset.builderModel;const kind=Object.keys(groups).find(k=>groups[k].includes(id));
       el.hidden=!(category==='All'||category===kind)||!`${title(id,theme)} ${id} ${kind}`.toLowerCase().includes(q);if(!el.hidden)count++;
     }
     for(const b of dialog.querySelectorAll('[data-builder-category]'))b.setAttribute('aria-pressed',String(b.dataset.builderCategory===category));
     let msg=dialog.querySelector('output');if(!msg){msg=document.createElement('output');dialog.append(msg)}msg.textContent=count?'':'No matching artwork';
     dialog.querySelector('.builder-catalog').scrollTop=0;
   };
   search.oninput=filter;
   dialog.addEventListener('click',e=>{const b=e.target.closest('[data-builder-category]');if(b){e.stopPropagation();category=b.dataset.builderCategory;filter()}});
   filter();
  }
  const list=node.querySelector?.('.builder-catalog'); if(list)list.scrollTop=oldScroll;
 }
 function onClick(e){const el=e.target.closest?.('[data-builder-tool],[data-builder-model],[data-builder-category],[data-builder-action]');if(!el)return;
  if(!options.guard())return;const chosen=el.dataset.builderModel;if(chosen)node.querySelector?.('dialog')?.close();if(el.dataset.builderAction==='start'){active=true;options.activate()}else if(el.dataset.builderTool){tool=el.dataset.builderTool;start=null;over=null;active=true;options.activate();}
  else if(el.dataset.builderModel){model=el.dataset.builderModel;start=null;tool='stamp';active=true;options.activate();}
  else if(el.dataset.builderCategory)category=el.dataset.builderCategory;
  else if(el.dataset.builderAction==='stroke')start=null;
  else if(el.dataset.builderAction==='cancel'){active=false;start=null;over=null;options.deactivate?.()}
  render();if(chosen)node.querySelector?.('#openGallery')?.focus({preventScroll:true});
 }
 function onChange(e){const f=e.target.dataset.builderField;if(!f)return;const v=e.target.value;
  if(f==='query'){query=v;return;}else if(f==='stamp'&&Object.hasOwn(stamps,v))stamp=v;else if(f==='zone'&&Object.hasOwn(zones,v))zone=v;else if(f==='turn'&&[0,1,2,3].includes(Number(v)))turn=Number(v);else if(f==='scale'){const n=Number(v);if(Number.isFinite(n))scale=Math.max(.45,Math.min(2,n));}else if(f==='protect')protect=e.target.checked;
  render();
 }
 function mount(n){if(node){node.removeEventListener('click',onClick);node.removeEventListener('change',onChange);}node=n;if(node){node.addEventListener('click',onClick);node.addEventListener('change',onChange);render();}}
 function pick(id){if(!active||!options.guard())return;const t=getTile(id);if(!t)return;if(tool==='eyedropper'){model=t.model;turn=t.turn;scale=t.scale;options.select(id);options.toast(`Sampled ${title(model,options.theme())}`);render();return;}
  if(!options.guard())return;
  if((tool==='line'||tool==='rectangle'||tool==='zone')&&!start){start=id;over=id;render();return;}
  if(tool==='drone'){
   if(!start){if(!t.name&&!t.service){options.toast('Start from a named building.');return;}start=id;over=id;render();return;}
   if(start===id){options.toast('Choose a different building.');return;}
   try{const next=structuredClone(options.map()),k=[start,id].sort().join(':'),at=next.links.findIndex(e=>[e.a,e.b].sort().join(':')===k&&/drone/i.test(e.kind||''));
    if(at>=0)next.links.splice(at,1);
    else{if(next.links.some(e=>[e.a,e.b].sort().join(':')===k)){options.toast('Those buildings already share a connection.');return;}next.links.push({a:start,b:id,kind:'Drone delivery'});}
    validate(next);options.commit(next,at>=0?'Builder: drone link removed':'Builder: drone delivery added');start=null;over=id;render();}catch(error){options.toast(`Builder: ${error.message}`);}
   return;
  }
  const affected=changes(footprint(id));if(!affected.length){options.toast('No eligible tiles to change.');start=null;render();return;}
  try{const next=structuredClone(options.map()), ids=new Set(affected.map(t=>t.id));for(const item of next.tiles)if(ids.has(item.id)){item.model=target(item);item.turn=turn;item.scale=scale;}validate(next);options.commit(next,`Builder: ${affected.length} tile${affected.length===1?'':'s'} updated`);start=null;over=id;render();}catch(error){options.toast(`Builder: ${error.message}`);}
 }
 return {mount,pick,hover(id){if(over===(id||null))return;over=id||null;render();},get active(){return active},cancel(){active=false;start=null;over=null;render()},get previewIds(){if(tool==='drone')return active&&start?[start,...(over&&over!==start?[over]:[])]:[];return active&&over?footprint(over).map(t=>t.id):[]}};
}
