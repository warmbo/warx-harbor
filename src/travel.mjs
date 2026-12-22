import {restore,saveCity,removeCity,summary} from './atlas.mjs';

// Miniature site plans reflect each actual board, without names or clickable links.
export function miniature(c,theme){
 const rural=theme==='meadow';
 return `<svg class="miniature" viewBox="0 0 90 90" aria-hidden="true"><rect width="90" height="90" fill="${rural?'#5999a6':'#162734'}"/>${c.board.tiles.filter(t=>t.model!=='water').map(t=>`<rect x="${(t.x+7)*6}" y="${(t.y+7)*6}" width="6" height="6" fill="${t.name?'var(--ws-butter)':['road','trail'].includes(t.model)?(rural?'#eac68a':'#3c4c58'):rural?'#91bd60':'#8899a1'}"/>`).join('')}</svg>`;
}
export function atlasMenu(dialog,{read,visit,theme,esc,toast,offline,wharf}){
 let token=0;
 function show(){
  token++;const doc=read();
  dialog.innerHTML=`<div class="row"><h3>Cities</h3><button id="leaveAtlas" aria-label="Close cities">×</button></div><p>Select a city to visit. Use [ and ] to switch maps.</p><section id="stops">${doc.cities.map(c=>{const s=summary(c);return `<div class="stop"><button data-visit="${c.id}" aria-current="${c.id===doc.active}">${miniature(c,theme(c))}<span><b>${esc(c.name)}</b><code>${esc(c.scope)}</code>${c.description?`<span class="city-description">${esc(c.description)}</span>`:''}<small>${s.devices} devices · ${s.roads} roads</small></span></button>${__OWNER__?`<button data-modify="${c.id}" aria-label="Edit details for ${esc(c.name)}">Edit details</button>`:''}</div>`}).join('')}</section><div id="manage"></div>`;
  dialog.querySelector('#leaveAtlas').onclick=()=>dialog.close();
  for(const b of dialog.querySelectorAll('[data-visit]'))b.onclick=()=>{dialog.close();visit({...doc,active:b.dataset.visit})};
  if(__OWNER__) ownerMenu();
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 }
 function ownerMenu(){
  if(!__OWNER__)return;
  const doc=read(), node=dialog.querySelector('#manage'),q=s=>dialog.querySelector(s);
  node.innerHTML=`<div class="row"><button id="newCity" class="primary">New city</button><button id="exportAtlas">Export all</button><button id="importAtlas">Import all</button></div><input hidden type="file" id="atlasFile" accept=".json,application/json"><p>Local drafts only. Exports include assigned URLs. Keep them private.</p><div id="cityForm"></div><p id="cityError" class="error" role="alert"></p>`;
  const error=msg=>{q('#cityError').textContent=msg;if(msg)q('#cityError').scrollIntoView({block:'nearest'})};
  const form=q('#cityForm');
  const done=(next,reset=false)=>{dialog.close();visit(next,reset)};
  const {warCity,warId,privateDirectory}=wharf;
  if(!offline&&!doc.cities.some(c=>c.id===warId)){
   const launch=document.createElement('button');launch.id='warCity';launch.textContent='Add WarTab city';q('#newCity').after(launch);
   launch.onclick=async()=>{
    const attempt=++token;error('');launch.disabled=true;launch.textContent='Loading…';
    try{const directory=await privateDirectory();if(!dialog.open||attempt!==token)return;
     const next=warCity(doc,directory),city=next.cities.find(c=>c.id===warId);
     form.innerHTML=`<div class="selector-dock"><b>${esc(city.name)}</b>${miniature(city,'harbor')}<p>${esc(city.description)}</p><small>Creates a separate browser-local map. Private links are included in exports.</small><div class="row"><button class="primary" id="acceptWharf">Create & visit</button><button id="cancelWharf">Cancel</button></div></div>`;
     q('#acceptWharf').onclick=()=>{if(dialog.open&&attempt===token)done(next)};q('#cancelWharf').onclick=show;q('#acceptWharf').focus();
    }catch(e){if(dialog.open&&attempt===token)error(e.message||'Unable to load projects.')}
    finally{launch.disabled=false;launch.textContent='Add WarTab city'}
   };
  }
  const edit=c=>{
   token++;error('');dialog.scrollTop=0;
   q('#stops').hidden=true;node.querySelector('.row').hidden=true;node.querySelector('p').hidden=true;
   q('h3').textContent=c?'Edit city details':'New city';dialog.querySelector('p').textContent='Changes are saved in this browser only.';
   form.innerHTML=`<form id="place" class="fields"><label class="full">City name<input required maxlength="36" id="placeName" value="${esc(c?.name)}"></label><label class="full"><span>Description <output id="descCount" for="placeDescription"></output></span><textarea id="placeDescription" rows="3" maxlength="280" placeholder="What does this city represent?"></textarea></label><label>Map type<select id="placeKind"><option value="domain">Domain</option><option value="subnet">Subnet</option></select></label><label>Layout<select id="placePreset" ${c?'disabled':''}><option value="narrows">River valley</option><option value="harbor">Harbor</option><option value="blank">Empty</option></select></label><label class="full">Domain or network address<input id="placeScope" required maxlength="253" value="${esc(c?.scope)}" placeholder="labs.example.org or 192.0.2.0/24"></label><div class="row full"><button class="primary" type="submit" id="saveCity">${c?(doc.active===c.id?'Save changes':'Save & visit'):'Create & visit'}</button>${c?.id.startsWith('local-')?'<button type="button" class="danger" id="removeCity">Delete</button>':''}<button type="button" id="cancelCity">Cancel</button></div></form><p>Scopes label a city. They do not start monitoring.</p><div id="removeChoice"></div>`;
   if(c){q('#placeKind').value=c.kind;q('#placePreset').value=c.preset}
   const desc=q('#placeDescription');desc.value=c?.description||'';
   desc.oninput=()=>q('#descCount').textContent=`${desc.value.length} / 280`;desc.oninput();
   q('#placeName').focus();q('#cancelCity').onclick=()=>{show();dialog.querySelector(c?`[data-modify="${c.id}"]`:'#newCity')?.focus()};
   q('#place').onsubmit=e=>{e.preventDefault();try{done(saveCity(doc,{name:q('#placeName').value,description:desc.value,scope:q('#placeScope').value,kind:q('#placeKind').value,preset:q('#placePreset').value},c?.id||'local-'+crypto.randomUUID()))}catch(e){error(e.message)}};
   if(q('#removeCity'))q('#removeCity').onclick=()=>{q('#removeChoice').innerHTML='<button class="danger" id="confirmRemove">Permanently delete this city</button>';q('#confirmRemove').onclick=()=>done(removeCity(doc,c.id));q('#confirmRemove').focus()};
  };
  for(const b of dialog.querySelectorAll('[data-modify]'))b.onclick=()=>edit(doc.cities.find(c=>c.id===b.dataset.modify));
  q('#newCity').onclick=()=>edit();
  q('#exportAtlas').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json'}));a.download='warx-private-cities.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
  q('#importAtlas').onclick=()=>q('#atlasFile').click();
  q('#atlasFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const attempt=++token;form.replaceChildren();error('');try{if(f.size>12000000)throw Error();const next=restore(JSON.parse(await f.text()));if(!dialog.open||attempt!==token)return;form.innerHTML=`<button id="confirmImport" class="danger">Replace all drafts with ${next.cities.length} imported cities</button>`;q('#confirmImport').onclick=()=>done(next,true);q('#confirmImport').focus()}catch{if(attempt===token)error('Invalid atlas. Nothing was replaced.')}};
 }
 return show;
}
