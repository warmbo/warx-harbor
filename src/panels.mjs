// Called after the host has installed handlers. Move nodes, never clone them.
const state = new WeakMap();
let serial = 0;
function tabify(host, sections, mode, keep, persistent = []) {
  const available = sections.filter(s => s.nodes.some(n => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())));
  if (available.length < 2) return;
  const previous = state.get(host);
  const restoreTabFocus = !!(keep && previous?.mode === mode && previous.tabFocused && host.ownerDocument.activeElement === host.ownerDocument.body);
  let selected = keep && previous?.mode === mode ? previous.selected : available[0].key;
  if (!available.some(s => s.key === selected)) selected = available[0].key;
  const id = `inspector-${++serial}`, nav = document.createElement('div');
  nav.className = 'inspector-tabs'; nav.setAttribute('role','tablist'); nav.setAttribute('aria-label',`${mode} sections`);
  const records = available.map((section, i) => {
    const button = document.createElement('button'), pane = document.createElement('section');
    button.type='button';button.dataset.section=section.key;pane.dataset.section=section.key;pane.tabIndex=0; button.id=`${id}-tab-${i}`; button.textContent=section.label;
    button.setAttribute('role','tab'); button.setAttribute('aria-controls',`${id}-pane-${i}`);
    pane.id=`${id}-pane-${i}`; pane.className='inspector-pane'; pane.setAttribute('role','tabpanel'); pane.setAttribute('aria-labelledby',button.id);
    section.nodes.forEach(node=>pane.append(node));
    return {button,pane,key:section.key};
  });
  const choose=(key,focus=false)=>{
    if(selected!==key){const side=host.closest('aside');if(side)side.scrollTop=0;}
    selected=key;state.set(host,{mode,selected,tabFocused:nav.contains(host.ownerDocument.activeElement)});
    for(const r of records){const on=r.key===key;r.button.setAttribute('aria-selected',String(on));r.button.tabIndex=on?0:-1;r.pane.hidden=!on;}
    if(typeof __OWNER__!=='undefined'&&__OWNER__&&mode==='editor'){const d=host.querySelector('#design'); if(d)d.open=key==='builder';}
    if(focus) records.find(r=>r.key===key)?.button.focus();
  };
  records.forEach((r,i)=>{nav.append(r.button);r.button.addEventListener('click',()=>choose(r.key));r.button.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(i+1)%records.length;else if(e.key==='ArrowLeft')next=(i+records.length-1)%records.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=records.length-1;else return;e.preventDefault();choose(records[next].key,true);});});
  nav.addEventListener('focusin',()=>{const s=state.get(host);if(s)s.tabFocused=true;});
  nav.addEventListener('focusout',e=>{if(e.relatedTarget && !nav.contains(e.relatedTarget)){const s=state.get(host);if(s)s.tabFocused=false;}});
  host.append(...persistent,nav,...records.map(r=>r.pane));choose(selected,restoreTabFocus);
}
function grouped(nodes, prefix) {
  const sections=[];let current={key:'overview',label:'Overview',nodes:[]};sections.push(current);
  for(const node of nodes){if(node.nodeType===1 && node.classList.contains('group')){
   const name=node.textContent.trim().split(' · ')[0];
   const label=({'Marine traffic':'Ships','Aerial patrols':'Air','Vehicles':'Cars','Signal particles':'Pulses','WarTab':'Host','Monitor roster':'Checks','Connections':'Links'})[name]||name;
   current={key:label.toLowerCase().replaceAll(' ','-'),label,nodes:[]};sections.push(current);node.hidden=name!=='WarTab';
  }current.nodes.push(node);}
  return sections;
}
export function arrange(details, mode, keep=false) {
  if(!details || !['world','traffic','network','tile','editor'].includes(mode))return;
  if(mode==='world'){
    const dock=details.querySelector('#climateDock');if(!dock)return;
    const apply=()=>{const panel=dock.querySelector('.climate-panel');if(!panel || panel.querySelector(':scope > .inspector-tabs'))return;
      const children=[...panel.children], heading=children.filter(x=>!x.matches('fieldset'));
      const sections=children.filter(x=>x.matches('fieldset')).map((x,i)=>({key:`world-${i}`,label:['Landscape','Time','Weather','Scene'][i]||x.querySelector('legend')?.textContent,nodes:[x]}));
      // World controls replace their panel on change; remember the chosen tab on the stable dock.
      const old=state.get(dock); if(old)state.set(panel,old);
      const active=document.activeElement;
      tabify(panel,sections,mode,true,heading);
      if(active?.isConnected&&panel.contains(active)&&!active.closest('[hidden]'))active.focus({preventScroll:true});
      const nav=panel.querySelector('.inspector-tabs');nav?.addEventListener('click',()=>state.set(dock,state.get(panel)));nav?.addEventListener('keydown',()=>queueMicrotask(()=>state.set(dock,state.get(panel))));
    };
    apply();const observer=new MutationObserver(apply);observer.observe(dock,{childList:true});return;
  }
  if(details.querySelector(':scope > .inspector-tabs'))return;
  const nodes=[...details.childNodes];
  if(typeof __OWNER__!=='undefined'&&__OWNER__&&mode==='editor'){
    const form=details.querySelector('#form'),design=details.querySelector('#design'),index=details.querySelector('#index'),shelf=details.querySelector('.privateShelf');
    if(!form||!design||!index)return;
    const formIndex=nodes.indexOf(form), tail=grouped(nodes.slice(formIndex+1),'editor');
    const tools=nodes.slice(0,nodes.indexOf(design));
    const history=details.querySelector('#undo').parentElement;
    const more=[index,shelf,...(tail.find(s=>s.key==='browser-draft')?.nodes||[])].filter(Boolean);
    tabify(details,[{key:'tile',label:'Tile',nodes:[form]},
      {key:'builder',label:'Builder',nodes:[...tools.filter(n=>n!==history),design]},
      ...tail.filter(s=>s.key==='links'),{key:'more',label:'More',nodes:more}],mode,keep,[history]);
  }else{
    const groups=grouped(nodes,mode);
    if(mode==='network'||mode==='traffic'){
      const intro=groups.shift().nodes;
      tabify(details,groups,mode,keep,intro);
    }else tabify(details,groups,mode,keep);
  }
}
