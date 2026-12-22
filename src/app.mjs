import {defaults,summary,restore,slot as atlasSlot,baseBoard} from './atlas.mjs';
import {atlasMenu} from './travel.mjs';
import {gatewayLinks,gatewayConnect,isBridge,isRouter} from './gateway.mjs';
import {gatewaySample,formatBytes,formatRate} from './wan.mjs';
import {arrange} from './panels.mjs';
import {reports,checkWindow} from './data.mjs';
import {builder,artwork} from './builder.mjs';
import {projects,homePanel,warCity,warId,privateDirectory} from './library.mjs';
import {climate} from './climate.mjs';
import {displayName} from './garden.mjs';
import { start } from "./world.mjs";
import {
  upgrade,
  validate,
  label,
  address,
  tile,
  cell,
  models,
  sites,
  monitor,
  swap,
  links,
  pair,
} from "./map.mjs";
import { classify, format, metrics, graph } from "./data.mjs";
import layout from "../layout.json" with { type: "json" };
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const paths = {
 cities:'M3 21V8l6-4v17m0-11 7-6v17m0-10h5v10M2 21h20M6 11v1m6-2v1m0 3v1m-6 0v1',
 sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 walk:'M13 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 13l3-5h5l4 5h3M13 8l-3 7-5 7m6-8 5 3 2 5', 
  network:
    "M5 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M19 14a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M5 22a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M7 6l10 5m0 2L7 18M5 7v10",
  traffic: "M3 7h17l-5-5M21 17H4l5 5",
  terminal: "M4 6l6 6-6 6m9-1h7",
  edit: "M4 16L17 3l4 4L8 20H4z M14 6l4 4M13 20h8",
  tag: "M3 3h9l9 9-9 9-9-9zM8 7v1",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01",
  left: "M8 4L3 9l5 5M3 9h12a5 5 0 0 1 0 10h-2",
  right: "M16 4l5 5-5 5M21 9H9a5 5 0 0 0 0 10h2",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  home: "M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 2v5m0 10v5M2 12h5m10 0h5M12 12h.1",
  top: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  pan: "M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4",
  pause: "M6 5h3v14H6zM15 5h3v14h-3z",
  play: "M6 4l14 8-14 8z",
  orbit: "M3 11c2-6 16-6 18 0s-9 8-14 5M4 12l2 5 5-1M12 4v4m0 8v4",
  close: "M5 5l14 14M5 19L19 5",
  down: "M12 3v13m-5-5 5 5 5-5M4 20h16",
  up: "M12 16V3L7 8m5-5 5 5M4 20h16",
  cpu: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
  ram: "M2 6h20v12H2zM6 10v4m4-4v4m4-4v4m4-4v4",
};
const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
for (const b of $$("[data-icon]")) {
  b.insertAdjacentHTML("afterbegin", icon(b.dataset.icon));
  if (b.title) b.setAttribute("aria-label", b.title);
}
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const keys = Object.keys(sites),
  slot = __OWNER__ ? "warx.harbor.v2" : null,
  offline =
    location.protocol === "file:" || !document.querySelector("script[src]");
const panel = $("aside"),
  details = $("#details");
let view = null,
  selected = "core",
  actorId = null,
  tool = "select",
  from = null,
  changed = false,
  timeout,
  feed = null,
  failed = false,
  world,
  undo = [],
  redo = [],
  warning = "";
let atlas=defaults(), storageBlocked=false;
if(__OWNER__)try{
 const saved=localStorage.getItem(atlasSlot);
 if(saved)atlas=restore(JSON.parse(saved));else{const old=localStorage.getItem(slot)||localStorage.getItem('warx.signal-city.v1');if(old)atlas=defaults(JSON.parse(old))}
}catch{storageBlocked=true;warning='Draft could not be read. Automatic saving is off; export to keep changes.'}
const here=()=>atlas.cities.find(c=>c.id===atlas.active);
let board=here().board,scope=summary(here()),report=null,paint=null,designOpen=false;
const histories=new Map();
const toast = (msg) => {
  const el = $("#toast");
  el.hidden = false;
  el.textContent = msg;
  clearTimeout(timeout);
  timeout = setTimeout(() => (el.hidden = true), 3650);
};
const climateUI=climate({offline,toast,change:reason=>{world?.settings(reason);conditions()}});
const preferred=c=>c.preset==='narrows'?'meadow':'harbor';
function conditions(){document.body.dataset.theme=climateUI.env.theme;$('#conditions').textContent=climateUI.summary;}
function locate(){scope=summary(here());$('#cityName').textContent=here().name;$('#cityName').title=here().description||here().name;$('#cityScope').textContent=here().scope;$('#city').setAttribute('aria-label',here().name+' · Drag to orbit. Select a building or vehicle.');$('#metrics').classList.toggle('local',!scope.host);$('#localInfo').hidden=scope.host;$('#localInfo').textContent=`${scope.example?'Example subnet':'Local map'} · ${scope.devices} devices · ${scope.links} links · ${scope.roads} road tiles · ${scope.monitors} monitor sources`;conditions()}
climateUI.load(here().id,preferred(here()));locate();
function persist(){if(__OWNER__){try{if(storageBlocked)return false;localStorage.setItem(atlasSlot,JSON.stringify(atlas));return true}catch{return false}}return true}
function visit(next,replace=false){
 open(null,null,true);revision++;
 if(__OWNER__){if(replace)histories.clear();else histories.set(atlas.active,{undo,redo});for(const key of histories.keys())if(!next.cities.some(c=>c.id===key))histories.delete(key)}
 atlas=next;board=here().board;selected='core';selectedSite='core';designOpen=gridOpen=false;({undo,redo}=histories.get(atlas.active)||{undo:[],redo:[]});
 climateUI.load(here().id,preferred(here()));locate();world.rebuild(board);world.home();refresh();
 if(__OWNER__){if(replace)storageBlocked=false;savedOK=persist();if(!savedOK)toast('Not saved. Export your cities before leaving.')}
}
const cities=atlasMenu($('#atlas'),{read:()=>atlas,visit,esc,toast,offline,wharf:__OWNER__?{warCity,warId,privateDirectory}:null,theme:c=>{try{return JSON.parse(localStorage.getItem('warx.climate.'+encodeURIComponent(c.id)))?.theme||preferred(c)}catch{return preferred(c)}}});
function cycle(dir){if(!allow())return;const list=atlas.cities;visit({...atlas,active:list[(list.indexOf(here())+dir+list.length)%list.length].id})}
const live=()=>$('#status').dataset.state==='Live'&&feed&&(scope.host||scope.monitors)?feed.history.at(-1):null;
const patrolData=()=>__OWNER__&&scope.host&&!offline?reports(report):{};
async function patrolPoll(){
 if(!document.hidden){try{const r=await fetch('/admin/reports.json',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6500)});if(!r.ok)throw Error();const v=await r.json();report=v.source==='harbor.patrol.v1'?v:null}catch{report=null}updateWAN();if(view==='actor'||view==='traffic')renderPanel(true)}
 setTimeout(patrolPoll,30000);
}
function describe(o){
 if(o.kind==='ship')return [o.name,o.state,o.route.berth];
 if(o.kind==='air'){if(!__OWNER__)return [o.name,'Perimeter patrol','Illustrative flight'];const f=patrolData().firewall;return [o.name,f?`${o.index?f.outbound:f.inbound} blocked/s`:'Perimeter patrol',f?`WAN · ${o.index?'outbound':'inbound'}`:'Illustrative flight']}
 if(o.kind==='car'){const role={bus:'Bus · bulk data',limo:'Limo · local device traffic',car:'Car · proxmox & homelab'}[o.vtype||'car']||'Local traffic';return [o.id+' · '+(scope.host?source(o.metric):role),scope.host?value(o.metric):(scope.example?role:'Illustrative route'),scope.host?'Shared host · '+$('#status span').textContent:o.lane.length+' waypoints'];}
 if(o.kind==='drone'){const A=o.edge.source,B=o.edge.dest;return ['Drone delivery',`${label(A)} → ${label(B)}`,'Hermes task'];};
 const k=monitor(o);return [label(o),k?value(k):edgesOf(o.id).length+' connections',k?'Monitor · '+source(k):'Map · '+address(o)];
}
const values = (k) =>
  live() ? feed.history.map((p) => (sites[k] ? p.nodes[k]?.ms : p[k])) : [];
const state = (k) =>
  live()?.nodes[k]?.state ||
  (live() && Number.isFinite(live()[k]) ? "ok" : "unknown");
const source = (k) => sites[k]?.[0] || metrics[k]?.[0] || "Not assigned";
function value(k) {
  const p = live();
  if (!k) return "Not assigned";
  if (!p) return "Unknown";
  if (sites[k])
    return p.nodes[k]?.state === "ok"
      ? p.nodes[k].ms + " ms"
      : p.nodes[k]?.state || "Unknown";
  return format(k, p[k]).join(" ");
}

function hoverCard(h) {
  const row = feed?.history?.at(-1);
  const nstate = (t) => { const k = monitor(t); return k ? row?.nodes?.[k]?.state || "unknown" : null; };
  if (h.type === "tile") {
    const t = board.tiles.find((x) => x.id === h.id);
    if (!t) return null;
    const k = monitor(t);
    if (!k && !t.name && !t.service && !t.url) return null;
    const rows = [["Location", address(t) + " · " + displayName(t.model)]];
    if (t.service) rows.push(["Service", t.service]);
    if (t.url) rows.push(["Address", String(t.url).replace(/^https?:\/\//, "")]);
    if (k) { rows.push(["Monitor", k]); rows.push(["State", row?.nodes?.[k]?.state || "unknown"]); rows.push(["Reading", value(k)]); }
    rows.push(["Connections", String(edgesOf(t.id).length)]);
    return { kind: "Building", title: label(t), sub: t.model || "", rows };
  }
  if (h.type === "edge") {
    const e = h.edge, A = tile(board, e.a), B = tile(board, e.b);
    if (!A || !B) return null;
    const rows = [["From", label(A)], ["To", label(B)],
      ["Link", e.gateway ? e.gateway + " gateway" : e.manual ? (/drone/i.test(e.kind||"") ? "Drone delivery" : "Manual link") : "Service link"],
      ["Route", `${e.road} tiles · ${e.dist.toFixed(1)} apart`],
      ["Endpoints", `${nstate(A) || "local"} → ${nstate(B) || "local"}`]];
    return { kind: "Connection", title: `${label(A)} → ${label(B)}`, sub: e.gateway ? e.gateway + " gateway" : e.manual ? (/drone/i.test(e.kind||"") ? "Drone delivery" : "Manual link") : "Service link", rows };
  }
  if (h.type === "actor") {
    const x = h.a, d = describe(x) || [];
    const kind = x.kind === "air" ? "Aircraft" : x.kind === "ship" ? "Vessel" : x.kind === "car" ? "Vehicle" : x.kind === "drone" ? "Drone" : "Traffic";
    const rows = [["Status", d[1] || "—"], ["Identifier", x.id]];
    if (x.kind === "drone") rows.splice(0, 2, ["Status", "In transit"], ["Route", d[1] || "—"], ["Task", d[2] || "Hermes task"], ["Identifier", x.id]);
    return { kind, title: d[0] || x.id, sub: d[2] || "", rows };
  }
  return null;
}
const tones = ["#9ddaba", "#93cde6", "#e8b379", "#a7b8c6", "#c0b89e"];
for (const [i, [k, [text, , svg]]] of Object.entries({
  services: ["Services", null, "network"],
  ...metrics,
}).entries()) {
  const b = document.createElement("button");
  b.className = "metric";
  b.dataset.key = k;
  b.style.setProperty("--tone", tones[i]);
  b.innerHTML =
    `<div><div class="name">${icon(svg)}${text}</div><div class="value">—</div></div>` +
    (i
      ? '<canvas width="240" height="75"></canvas>'
      : `<div class="ticks">${keys.map(() => "<i></i>").join("")}</div>`);
  b.onclick = () => open(i ? k : "network");
  $("#metrics").append(b);
}
function refresh() {
  const status = !scope.host && !scope.monitors ? (scope.example?"Example":"Local") : offline
    ? "Offline"
    : failed
      ? feed
        ? "Stale"
        : "Unknown"
      : classify(feed);
  $("#status").dataset.state = status;
  $("#status span").textContent = status;
  $("#status").title = "Telemetry: " + status;
  const p = live();
  for (const [i, b] of $$(".metric").entries()) {
    const k = b.dataset.key;
    let [num, unit] = i
      ? format(k, p?.[k])
      : [
          `${p ? keys.filter((id) => state(id) === "ok").length : "—"} / ${keys.length}`,
          "HTTPS",
        ];
    b.querySelector(".value").innerHTML =
      `${num}<span class="unit">${unit}</span>`;
    if (i) graph(b.querySelector("canvas"), values(k), tones[i]);
    else
      b.querySelectorAll("i").forEach(
        (dot, j) => (dot.dataset.state = state(keys[j])),
      );
  }
  if (view && !["edit","world"].includes(view) && !(__OWNER__ && $("#homeDock") && (view==="tile" || $("#homeDock").closest("details")?.open))) renderPanel(true);
}
async function poll() {
  if (!document.hidden) {
    try {
      const r = await fetch("/pulse.json", {
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(6700),
      });
      if (!r.ok) throw Error();
      const d = await r.json();
      if (classify(d) === "Unknown") throw Error();
      feed = d;
      failed = false;
    } catch {
      failed = true;
    }
    refresh();
  }
  setTimeout(poll, 15000);
}
function gatewayReadout(t){
 if(!isBridge(t)&&!isRouter(t))return '';
 const routes=gatewayLinks(board).filter(r=>r.bridge.id===t.id||r.router.id===t.id);
 if(!routes.length)return '<p>No gateway link. '+(__OWNER__?'Choose a bridge and assign a router under Edit tile → Links.':'This tile is unconnected.')+'</p>';
 const route=routes.map(r=>row(r.direction==='ingress'?'Ingress → router':'Router → egress',label(isBridge(t)?r.router:r.bridge),'tile',isBridge(t)?r.router.id:r.bridge.id)).join('');
 if(!__OWNER__||offline||!scope.host)return route+`<p>${offline?'Offline map.':!__OWNER__?'Traffic totals are private.':'No WAN feed assigned to this city.'}</p>`;
 const dirs=[...new Set(routes.map(r=>r.direction))];
 return `<section id="wanReadout">${dirs.map(d=>`<div class="info wan-total" data-wan="${d}"><small>${d==='ingress'?'Ingress ↓':'Egress ↑'}</small><strong>Unknown</strong></div>`).join('')}<p id="wanWindow"></p><p>Gateway-wide traffic, including blocked bytes. Multiple bridges share the same totals.</p></section>`+route;
}
function updateWAN(){
 if(!__OWNER__||!$('#wanWindow'))return;
 const sample=scope.host&&!offline?gatewaySample(report):null;
 for(const el of $$('[data-wan]')){
  const bytes=sample?.[el.dataset.wan];
  el.querySelector('strong').textContent=sample?`${formatBytes(bytes)} · ${formatRate(bytes,60)}`:'Unknown';
 }
 $('#wanWindow').textContent=sample?`60 seconds ending ${utc(sample.at)} UTC`:'No fresh gateway reading.';
}
function tick() {
  if(__OWNER__)updateWAN();
  if(view==='actor'&&actor()?.kind==='air'&&$('#flight')){const obj=actor();$('#flight').textContent=obj.flight==='orbit'?'Orbit · '+label(tile(board,obj.focusId)):'En route';}
  if(world&&(view==='actor'||view==='traffic'||view==='tile'))for(const el of $$('[data-voyage]')){
    const boat=world.actors.find(a=>a.id===el.dataset.voyage);
    if(boat)el.textContent=boat.state;
  }
  $("time").textContent = new Date().toISOString().slice(11, 19) + " UTC";
  if (feed && !failed && (scope.host||scope.monitors) && classify(feed) !== $("#status").dataset.state)
    refresh();
}
tick();
setInterval(tick, 1000);
if (offline) {
  $("#terminal").href = "https://warx.org/terminal.html";
  refresh();
} else {refresh();poll();if(__OWNER__&&location.pathname.startsWith("/admin/"))patrolPoll();}
const info = (k, v) =>
  `<div class="info"><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`;
const note = () =>
  !scope.host&&!scope.monitors?"Map only · no measurements assigned":offline
    ? "Offline edition · illustrative movement"
    : feed
      ? `${$("#status").dataset.state} · ${new Date(feed.history.at(-1).at * 1000).toISOString().slice(11, 19)} UTC`
      : "No current measurements";
const tab = (text, action, id, extra = "") =>
  `<button type="button" data-action="${action}" data-id="${esc(id)}" class="${extra}">${esc(text)}</button>`;
const row = (title, v, action, id, dot = "") =>
  `<button class="entry" data-action="${action}" data-id="${esc(id)}">${dot ? `<i data-state="${dot}"></i>` : ""}<span>${esc(title)}</span><strong>${esc(v)}</strong></button>`;
const vesselRow = a=>`<button class="entry" data-action="actor" data-id="${a.id}"><span>${a.id} · ${esc(a.name)}</span><strong data-voyage="${a.id}">${a.state}</strong></button>`;
const group = (text) => `<small class="group">${esc(text)}</small>`;
const chart = (k) =>
  `<canvas data-chart="${k}" width="620" height="144"></canvas><small>${values(k).length} samples · ${esc(note())}</small>`;
const actor = () => world?.actors.find((a) => a.id === actorId);
function allow() {
  return !__OWNER__ || !changed || confirm("Discard unsaved tile changes?");
}
function open(next, id, force = false) {
  if (!__OWNER__ && next === "edit") return;
  if (!force && !allow()) return;
  if(next)world?.tour.close();
  changed = false;
  if(view==='world')climateUI.mount(null);
  if(__OWNER__&&paint){paint.mount(null);paint.cancel()}
  view=next;for(const path of ['network','traffic','world','help'])$('#'+path).setAttribute('aria-pressed',String(path===view||(path==='traffic'&&view==='actor')||(path==='network'&&['tile','site','history'].includes(view))));
  if(__OWNER__)$('#dirty')?.remove();
  actorId = next === "actor" ? id : null;
  if (id && ["tile", "edit"].includes(next)) selected = id;
  tool = "select";
  from = null;
  panel.hidden = !next;
  world?.edit(next === "edit");
  world?.select(next === "tile" || next === "edit" ? selected : null);
if (__OWNER__) {
  $("#edit span").textContent = next === "edit" ? "Done" : "Edit city";
  $("#edit").setAttribute("aria-label", $("#edit span").textContent);

}
  sync();
  if (next) {
    renderPanel();
    panel.scrollTop = 0;
    $("#close").focus({ preventScroll: true });
  } else {
    $("#city").focus({ preventScroll: true });
    details.replaceChildren();
  }
}
const utc=at=>new Date(at*1000).toISOString().slice(11,19);
const stateText={ok:'Passed',error:'Failed',unknown:'Unknown'};
function checkStrip(window){
 const text=`${window.ok} passed, ${window.error} failed, ${window.unknown} unknown`;
 return `<span class="check-strip" role="img" aria-label="${text}">${window.samples.map(s=>`<i data-result="${s.state}" title="${utc(s.at)} UTC · ${stateText[s.state]}${s.ms===null?'':' · '+s.ms+' ms'}"></i>`).join('')}</span>`;
}
function serviceHistory(){
 const history=live()?feed.history:[];
 const back=`<div class="row">${tab('Back to network','network','')}</div>`;
 let html=`<h3>Check history</h3><p>${esc(here().name)} · ${esc(note())}</p>`;
 if(!history.length||!scope.roster.length)return html+'<p>Fresh HTTPS readings are required. History is not shown for unmonitored maps.</p>'+back;
 const changes=[];
 html+=`<div class="history-key"><span>Passed</span><span>Failed</span><span>Unknown</span></div><div class="history-axis"><span>${utc(history[0].at)}</span><span>${history.length} checks · UTC</span><span>${utc(history.at(-1).at)}</span></div>`;
 for(const id of scope.roster){
   const result=checkWindow(history,id);
   changes.push(...result.changes.map(c=>({...c,id})));
   html+=`<button class="check-line" data-action="site" data-id="${esc(id)}"><span><strong>${esc(source(id))}</strong><span>${esc(value(id))}</span></span>${checkStrip(result)}<span>${result.ok} passed · ${result.error} failed · ${result.unknown} unknown</span></button>`;
 }
 changes.sort((a,b)=>b.at-a.at);
 html+=group('Recent changes · UTC')+(changes.length?changes.slice(0,12).map(c=>row(source(c.id)+' · '+utc(c.at),stateText[c.from]+' → '+stateText[c.to],'site',c.id,c.to)).join(''):'<p>No status changes in this sample window.</p>');
 return html+back;
}
function checkDetails(id){
 if(!live()||!scope.roster.includes(id))return '';
 const r=checkWindow(feed.history,id), latency=v=>v===null?'Unknown':v+' ms';
 return checkStrip(r)+info('Passed / failed / unknown',`${r.ok} / ${r.error} / ${r.unknown}`)+info('Median / p95',`${latency(r.median)} / ${latency(r.p95)}`)+'<p>Response times use successful checks only.</p>';
}
function renderPanel(keep = false) {
  details.dataset.mode=view;
  let head = "",
    body = "",
    focus = document.activeElement,
    scroll = panel.scrollTop;
  const t = tile(board, selected),
    k = monitor(t);
  const edges = links(board).filter(
    (e) => e.a === selected || e.b === selected,
  );
  if (__OWNER__ && view === "edit") {
    editor(false);
    return;
  }
  if(view==='world'){$('#kicker').textContent='World settings';details.innerHTML='<div id="climateDock"></div>';climateUI.mount($('#climateDock'));arrange(details,view,keep);return}
  if(view==='history'){
    head='Network · HTTPS';body=serviceHistory();
  }else if (view === "network") {
    head = "Network";
    body =
      '<h3>Devices & services</h3><input id="search" placeholder="Search devices, services or ports" aria-label="Search devices"><small id="matches" role="status"></small>';
    if(__OWNER__&&!offline&&!board.tiles.some(p=>p.model==='home'))body+='<details><summary>Home Assistant dashboards</summary><section id="homeDock" class="selector-dock"></section></details>';
    body +=
      (scope.roster.length?`<div class="row">${tab('Check history','history','')}</div>`:'')+
      group("Mapped tiles") +
      board.tiles
        .filter(
          (q) =>
            q.model === "home" || isBridge(q) || isRouter(q) || q.name ||
            q.type ||
            q.url ||
            q.port ||
            q.service ||
            q.monitor !== "none" ||
            edgesOf(q.id).length,
        )
        .map(
          (q) =>
            `<div data-search="${esc([label(q), q.model, q.type, q.url, q.port, q.service, address(q)].join(" ").toLowerCase())}">${row(label(q), monitor(q) ? value(monitor(q)) : address(q), "tile", q.id, state(monitor(q)))}</div>`,
        )
        .join("");
    body +=
      `<p>${note()}</p>` +
      group("Monitor roster") +
      scope.roster
        .map((id) => row(sites[id][0], value(id), "site", id, state(id)))
        .join("");
  } else if (view === "traffic") {
    head = "Traffic";
    body =
      "<h3>Moving objects</h3><p>Select a ship, aircraft, car or pulse to inspect it. Routes illustrate activity, not individual requests.</p>";
    const vessels=world.actors.filter(a=>a.kind==='ship');
    body+=group('Marine traffic')+(climateUI.env.ships?(vessels.map(vesselRow).join('')||'<p>No open sea approaches. Ports and bays need a clear water lane to the map edge.</p>'):'<p>Marine traffic is off in World settings.</p>');
    if(climateUI.env.patrols){body+=group('Aerial patrols');for(const obj of world.actors.filter(x=>x.kind==='air'))body+=row(obj.id+' · '+obj.name,describe(obj)[1],'actor',obj.id);}
    const host=patrolData().host;if(__OWNER__&&scope.host&&!offline&&!host)body+=group('WarTab · hosting system')+'<p>No fresh reading. The public service checks are separate.</p>';if(host)body+=group('WarTab · hosting system')+info('CPU / RAM',host.cpu+'% / '+host.ram+'%')+info('Uptime',Math.floor(host.uptime/3600)+' hours')+info('Measured',new Date(host.at*1000).toLocaleTimeString());
    for (const kind of ["car", "particle"]) {
      const list = world?.actors.filter((a) => a.kind === kind) || [];
      body +=
        group(kind === "car" ? "Vehicles" : "Signal particles") +
        (list
          .map((a) =>
            row(
              a.id + " · " + (a.edge ? label(a.edge.source) : scope.host?source(a.metric):"Local route"),
              a.edge
                ? "→ " + label(a.edge.dest)
                : a.tile
                  ? label(tile(board, a.tile))
                  : scope.host?"Host":"Map",
              "actor",
              a.id,
            ),
          )
          .join("") || "<p>No active routes.</p>");
    }
  } else if (view === "actor") {
    const a = actor();
    if (!a) return open("traffic");
    head = a.edge ? "Signal particle" : "Vehicle";
    body = `<h3>${a.id} · ${a.edge ? "Link pulse" : esc(source(a.metric))}</h3>`;
    if(a.kind==='ship'){
      head='Marine traffic';body=`<h3>${a.id} · ${esc(a.name)}</h3>`+info('Vessel',a.route.design)+info('Port of call',a.route.berth)+`<div class="info"><small>Passage</small><strong data-voyage="${a.id}">${a.state}</strong></div><div class="row">${tab(world.following===a.id?'Stop following':'Follow ship','followShip',a.id,'primary')}${tab('View berth','berth',a.route.port.id)}</div><p>Simulated port calls. Vessels slow alongside the quay, wait, then head back out to sea.</p>`;
    }else if(a.kind==='air'){
      head='Firewall patrol';body=`<h3>${a.id} · ${a.name}</h3>`;const fw=patrolData().firewall;
      body+='<div class="info"><small>Flight</small><strong id="flight">En route</strong></div>';
      if(__OWNER__&&fw)body+=info('WAN inbound blocked',fw.inbound+' packets/s')+info('WAN outbound blocked',fw.outbound+' packets/s')+info('Window ending',new Date(fw.at*1000).toLocaleTimeString())+'<p>OPNsense · latest complete one-minute average, IPv4 and IPv6. These are packet rates, not incident counts.</p>';
      else body+='<p>Illustrative flight. '+(!scope.host?'No firewall feed assigned to this city.':offline?'Offline edition.':__OWNER__?'No fresh aggregate reading.':'Firewall readings are private.')+'</p>';
    }else if (a.edge) {
      const e = a.edge;
      if(e.gateway){
        const bridge=e.gateway==='ingress'?e.source:e.dest;
        body=`<h3>${esc(a.id)} · ${e.gateway==='ingress'?'Ingress ↓':'Egress ↑'} · Gateway</h3>`+
          row('Bridge',label(bridge),'tile',bridge.id)+gatewayReadout(bridge)+
          '<p>Direct span. The chevron shows flow direction; pulse speed is illustrative.</p>';
      }else body +=
        info("Connection", e.kind) +
        info("Mapping", e.manual ? "Manual" : "Automatic · to hub") +
        row("From", label(e.source), "tile", e.a) +
        row("To", label(e.dest), "tile", e.b) +
        info("Source monitor", source(monitor(e.source))) +
        info("Reading", value(monitor(e.source))) +
        info("Road path", e.road ? `${e.road - 1} steps` : "No street link") +
        "<p>Illustrates a logical connection. Bright pulses use the source check; amber identifies a manual link. This is not a packet capture.</p>";
    } else if(!scope.host){body=`<h3>${a.id} · Local route</h3>`+info('Route',a.lane.length+' waypoints')+'<p>Illustrative traffic, without host metrics.</p>';}else {
      body +=
        info("Represents", "Shared host · " + source(a.metric)) +
        info("Current value", value(a.metric)) +
        info("Street circuit", a.lane.length + " waypoints") +
        info("Direction", a.dir === 1 ? "Forward" : "Reverse");
      if (a.tile)
        body += row(
          "Assigned tile",
          label(tile(board, a.tile)),
          "tile",
          a.tile,
        );
      body +=
        chart(a.metric) +
        "<p>Cars are symbolic carriers for hosting metrics. The reading is not attributed to a visitor or to the assigned service.</p>";
    }
    body += `<div class="row">${tab("All traffic", "traffic", "")}${tab(world.paused ? "Resume" : "Pause", "pause", "")}</div>`;
  } else if (view === "tile") {
    head = "Tile " + address(t);
    body = `<h3>${esc(label(t))}</h3>` + info("Artwork", displayName(t.model,climateUI.env.theme));
    body+=gatewayReadout(t);
    for (const [name, v] of [
      ["Type", t.type],
      ["Service", t.service],
      ["Port", t.port],
      ["URL", t.url],
    ])
      if (v) body += info(name, v);
    if (k)
      body += info("Monitor", source(k)) + info("Reading", value(k)) + chart(k) + (scope.roster.includes(k)?`<div class="row">${tab('Check details','site',k)}</div>`:'');
    else if (t.monitor === "auto")
      body += "<p>No matching monitor.</p>";
    body += `<div class="row">${__OWNER__ ? tab("Edit tile", "edit", t.id, "primary") : ""}${tab("Focus", "focus", t.id)}${tab("Walk here","walk",t.id)}</div>`;
    if(['port','bay'].includes(t.model)){
      const ship=world.actors.find(a=>a.route?.port.id===t.id);
      body+=group('Port calls')+(!climateUI.env.ships?'<p>Enable Marine traffic in World settings.</p>':ship?vesselRow(ship):'<p>No clear approach. Rotate the waterfront toward open water, away from other shipping lanes.</p>');
    }
    if(__OWNER__ && t.model==='home')body+='<section id="homeDock" class="selector-dock"></section>';
    if (t.url)
      body += `<div class="row"><a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Visit ${esc(new URL(t.url).hostname.slice(0, 30))} ↗</a></div>`;
    body +=
      group("Connections · " + edges.length) +
      edges
        .map((e) => {
          const other = e.a === t.id ? e.b : e.a;
          return row(
            label(tile(board, other)),
            e.manual ? e.kind : "Auto",
            "tile",
            other,
          );
        })
        .join("");
  } else if (view === "help") {
    head = "Field guide";
    body = `<h3>${esc(here().name)}</h3>${here().description?`<p class="city-description">${esc(here().description)}</p>`:''}<p>Choose Cities to travel or World for scenery, time and ZIP weather. Walk uses WASD, Shift to run, C to crouch, Space to jump and move the mouse to look without holding a button. On touch, swipe to look. Face a marked door and press F to open its displayed link. Esc returns to the map.</p><p>Drag to rotate and tilt. Scroll or pinch to zoom. Shift-drag, right-drag or select the four arrows to pan. Q / E rotate, 0 resets. The grid button switches to plan view.</p><p>Use Traffic → Marine traffic to follow vessels and inspect berths. Choose Heavy rain or Violent storm in World. You can switch off lightning independently. Pick a tower, car or moving light. Use Network or Traffic to reach hidden objects. The loop arrow starts a slow orbit. Pause stops motion but keeps readings current.</p>${group("What is measured")}<p>Mint marks successful HTTPS checks, red a non-success response, gray an unknown result. The host samples roughly every 30 seconds. CPU, memory and rates include other sites on the same container.</p><p>Blue lines show automatic links to the hub. Dashed amber lines are manual connections. Cars and pulses illustrate the data, not real users.</p>${__OWNER__ ? `${group("Editing")}<p>Choose Cities → Add WarTab city to map private shortcuts in a new draft. Select a Home lot for dashboards. Rotate cargo ports and bays toward clear water. Use Cities → Edit details for names and descriptions. Pick ground tiles or use the grid in Edit city. Drafts are browser-local, not published. Never enter secrets. URL and port fields do not start checks.</p>` : ""}<p>${note()}</p>`;
  } else if (view === "site") {
    const id = selectedSite;
    head = "HTTPS check";
    body =
      `<h3>${sites[id][0]}</h3>` +
      info("HTTPS", state(id)) +
      info("Latency", value(id)) +
      chart(id) + checkDetails(id)+`<div class="row">${tab('Check history','history','')}${tab('Network','network','')}</div>`+
      group("Linked tiles") +
      board.tiles
        .filter((t) => monitor(t) === id)
        .map((q) => row(label(q), address(q), "tile", q.id))
        .join("");
  } else if (metrics[view]) {
    head = "Hosting container";
    body =
      `<h3>${source(view)}</h3>` +
      info("Current", value(view)) +
      chart(view) +
      `<p>${metrics[view][3]}</p>`;
  }
  const prior = keep && $("#search")?.value;
  $("#kicker").textContent = head;
  details.innerHTML = body;
  if(__OWNER__&&$('#homeDock')){const dock=$('#homeDock'),group=dock.closest('details');if(group)group.ontoggle=()=>{if(group.open&&!dock.childNodes.length)void homePanel(dock,offline)};else void homePanel(dock,offline);}
  for (const c of $$("[data-chart]"))
    graph(c, values(c.dataset.chart), "#8fc5df");
  if ($("#search")) {
    $("#search").oninput = () => {
      const text = $("#search").value.trim().toLowerCase();
      for (const r of $$("[data-search]"))
        r.hidden = !r.dataset.search.includes(text);
      const shown=$$('[data-search]:not([hidden])').length;
      $('#matches').textContent=shown?`${shown} of ${$$('[data-search]').length} tiles`:'No matching tiles';
    };
    $('#search').addEventListener('input',()=>{const input=$('#search');$('[data-section="mapped-tiles"][role=tab]')?.click();input.focus({preventScroll:true})});
    if (prior) {
      // Restore the filtered list without changing tabs on a poll.
      $("#search").value = prior;
      $("#search").oninput();
    }
  }
  arrange(details,view,keep);
  if(__OWNER__)updateWAN();
  if (keep) {
    if (focus?.id === "search") $("#search")?.focus({ preventScroll: true });
    else if (focus?.dataset.action)
      $$("[data-action]")
        .find(
          (v) =>
            v.dataset.action === focus.dataset.action &&
            v.dataset.id === focus.dataset.id,
        )
        ?.focus({ preventScroll: true });
    panel.scrollTop = scroll;
  }
}
let selectedSite = "core";
const edgesOf = (id) => links(board).filter((e) => e.a === id || e.b === id);
function sync() {
  if (!world) return;
  const flags = world.toggle("read");
  for (const [id, key] of Object.entries({
    tags: "labels",
    lines: "links",
    spin: "spin",
    pan: "pan",
  }))
    $("#" + id).setAttribute("aria-pressed", flags[key]);
  $("#pause").innerHTML = icon(flags.pause ? "play" : "pause");
  $("#pause").title = flags.pause ? "Resume animation" : "Pause animation";
  $("#pause").setAttribute("aria-label", $("#pause").title);
}
function click(id, cb) {
  $("#" + id).onclick = cb;
}
for (const [id, key] of Object.entries({
  tags: "labels",
  lines: "links",
  spin: "spin",
  pan: "pan",
  pause: "pause",
}))
  click(id, () => {
    world.toggle(key);
    sync();
    if (view === "actor") renderPanel(true);
  });
click('cities',()=>{if(changedGuard()){world.tour.close();cities()}});click('nextCity',()=>cycle(1));
 click('world',()=>open(view==='world'?null:'world'));
 function explore(id,gesture){if(!changedGuard())return;open(null,null,true);if(!world.enter(id,gesture?.pointerType || (gesture?.sourceCapabilities?.firesTouchEvents?'touch':'mouse')))toast('Choose a city with walkable ground.');sync()}
 click('walk',e=>explore(view==='tile'||view==='edit'?selected:null,e));
click("home", () => world.home());
click("plus", () => world.zoom(0.8));
click("minus", () => world.zoom(1.25));
click("left", () => world.turn(-Math.PI / 4));
click("right", () => world.turn(Math.PI / 4));
click("top", () => world.plan());
$("#speed").onchange = (e) => world.toggle("speed", +e.target.value);
for (const id of ["network", "traffic", "help"])
  click(id, () => open(view === id ? null : id));
click("close", () => open(null));
if(__OWNER__) click("edit", () => open(view === "edit" ? null : "edit", selected));
function pickTile(id) {
  if (__OWNER__ && view === "edit") {
    if (id) editPick(id);
    return;
  }
  open(id ? "tile" : null, id);
}
function pickActor(id) {
  open("actor", id);
}
window.addEventListener("keydown", (e) => {
  if(world?.tour.active){
    if(e.key==='Escape'){e.preventDefault();world.tour.close();return;}
    if(e.target.tagName==='SELECT')return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();world.tour.next(e.key==='ArrowRight'?1:-1)}
    if(e.key==='+'||e.key==='=')world.zoom(.8);
    if(e.key==='-')world.zoom(1.25);
    return;
  }
  if(world?.walk.active||document.querySelector('dialog[open]')||e.defaultPrevented)return;
  if(e.key==='Escape'&&__OWNER__&&paint?.active){paint.cancel();tool='select';updateTool();return}
  if (e.key === "Escape") {
    if (__OWNER__ && view === "edit" && tool !== "select") {
      tool = "select";
      from = null;
      updateTool();
    } else open(null);
    return;
  }
  if (
    ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName) ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  if(__OWNER__ && view==='tile' && e.key==='F2'){e.preventDefault();open('edit',selected);return;}
  const k = e.key.toLowerCase();
  if (k === "q" || k === "e") world.turn(((k === "q" ? -1 : 1) * Math.PI) / 4);
  if (k === "0") world.home();if(k==="]"||k==="[")cycle(k==="]"?1:-1);
  if (k === "+" || k === "=") world.zoom(0.8);
  if (k === "-") world.zoom(1.25);
  if (__OWNER__ && k === "f2" && view === "tile") open("edit", selected);
});

let gridOpen = false,
  brush = "fin",
  revision = 0,
  savedOK = !storageBlocked;
const option = (id, text, v) =>
  `<option value="${esc(id)}" ${id === v ? "selected" : ""}>${esc(text)}</option>`;
const modelOpts = (v) =>
  Object.entries(models)
    .map(([id, m]) => option(id, displayName(id,climateUI.env.theme), v))
    .join("");
const tools = {
  select: "Select",
  move: "Move",
  road: "Street",
  plaza: "Plaza",
  water: "Water",
  build: "Build",
  connect: "Connect",
};
function updateTool() {
  for (const b of $$("[data-tool]")) {
    const on = b.dataset.tool === tool;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  }
  $("#hint").textContent = {
    design: "Preview the brush on the map, then click to apply.",
    select: "Pick a tile on the map or use More → Tile index.",
    move:
      "Pick a destination to swap with " + address(tile(board, selected)) + ".",
    connect:
      "Pick a peer for " +
      address(tile(board, selected)) +
      ". Name it in Links.",
    build:
      "Paint the selected model onto ground tiles. Metadata stays in place.",
    road: "Select tiles to pave. Existing device settings stay attached.",
    water: "Remove the structure, keeping any device settings.",
    plaza: "Replace the surface with an open quay.",
  }[tool];
  $("#brushRow").hidden = tool !== "build";
}
function editor(keep=true) {
  const t = tile(board, selected),
    es = edgesOf(selected),
    sorted = [...board.tiles].sort((a, b) => a.y - b.y || a.x - b.x);
  $('#dirty')?.remove();
  $('#kicker').textContent='City editor · '+address(t);
  const dirty=document.createElement('span');dirty.id='dirty';dirty.hidden=true;dirty.textContent='Unapplied';dirty.setAttribute('role','status');$('#close').before(dirty);
  const field = (name, title, max, cls = "", type = "text", attrs = "") =>
    `<label class="${cls}">${title}<input name="${name}" type="${type}" maxlength="${max}" value="${esc(t[name])}" ${attrs}></label>`;
  const peers = sorted
    .filter((v) => v !== t)
    .sort((a, b) => Number(!!b.name) - Number(!!a.name));
  details.innerHTML = `<div class="tools">${Object.entries(tools)
    .map(([k, v]) => `<button data-tool="${k}">${v}</button>`)
    .join("")}</div>
 <p id="hint"></p><div id="brushRow" class="row"><select id="brush" aria-label="Paint model">${modelOpts(brush)}</select></div>
 <div class="row"><button id="undo" ${undo.length ? "" : "disabled"}>Undo</button><button id="redo" ${redo.length ? "" : "disabled"}>Redo</button><button id="center">Focus</button><button id="plan">Plan</button></div>
 <details id="design" ${designOpen?'open':''}><summary>Visual builder · brushes & zones</summary><div id="builder"></div></details><details class="privateShelf"></details>
 <details id="index" ${gridOpen ? "open" : ""}><summary>Tile index · ${address(t)} · 15 × 15</summary><div class="mini-grid">${sorted.map((p) => `<button type="button" data-action="grid" data-id="${p.id}" title="${address(p)} · ${esc(label(p))}" aria-label="${address(p)} · ${esc(label(p))}" class="${p === t ? "chosen" : p.name ? "bound" : ""}" data-kind="${["road","trail"].includes(p.model) ? "road" : p.model === "water" ? "sea" : "lot"}"></button>`).join("")}</div></details>
 <form id="form" autocomplete="off">${group("Tile properties · " + address(t))}<div class="fields">
 <div id="artPreview" class="full"></div><label class="full">Artwork<select name="model">${modelOpts(t.model)}</select></label>
 <label>Rotation<select name="turn">${[0, 1, 2, 3].map((i) => option(i, i * 90 + "°", t.turn)).join("")}</select></label>${field("scale", "Height multiplier", 5, "", "number", 'min="0.45" max="2" step="0.01" required')}
 ${field("name", "Device name", 56, "full")}${field("type", "Type", 36, "", "text", 'list="types"')}${field("service", "Service", 56)}
 ${field("url", "URL · HTTP(S), no secrets", 420, "full", "url", 'placeholder="https://example.org/"')}
 ${field("port", "Port", 5, "", "number", 'min="1" max="65535" step="1"')}
 <label>Monitor<select name="monitor">${["none", "auto", ...keys, ...Object.keys(metrics)].map((id) => option(id, id === "none" ? "None" : id === "auto" ? "Match URL" : source(id), t.monitor)).join("")}</select></label>
 <label class="full check"><input type="checkbox" name="auto" ${t.auto ? "checked" : ""} ${t.id === "core" ? "disabled" : ""}>Auto-link matched monitor to hub</label>
 </div><datalist id="types">${["Web service", "Server", "Router", "Switch", "NAS", "Database", "Workstation", "Sensor"].map((n) => option(n, n)).join("")}</datalist>
 <p id="match"></p><div id="error" class="error" role="alert"></div>
 <div class="row"><button type="button" id="revert">Cancel</button><button type="submit" class="primary" id="apply">Apply tile</button></div></form>
 ${group("Connections · " + es.length)}${isBridge(t)?`<div class="fields"><label class="full">Gateway router<select id="wanRouter"><option value="">Disconnected</option>${peers.filter(isRouter).map(p=>option(p.id,label(p),gatewayLinks(board).find(r=>r.bridge.id===selected)?.router.id)).join('')}</select></label></div><div class="row"><button id="bindGateway" class="primary">Save gateway link</button></div><p>${peers.some(isRouter)?'The arrow follows the bridge direction.':'Place a Router exchange or set another tile’s type to Router.'}</p>`:''}${es
   .map((e) => {
     const id = e.a === t.id ? e.b : e.a;
     return `<div class="row peer">${tab(label(tile(board, id)) + " · " + (e.manual ? e.kind : "Auto"), "grid", id)}${tab("Remove", "unlink", id, "danger")}</div>`;
   })
   .join("")}
 <div class="fields"><label class="full">Peer tile<select id="peer"><option value="">Choose a device or address</option>${peers.map((p) => option(p.id, address(p) + " · " + label(p))).join("")}</select></label><label class="full">Connection name<input id="kind" value="Data link" maxlength="40"></label></div><div class="row"><button id="link">Add connection</button></div>
 <p>Links describe the map only. URL and port fields never start a check. Use the public roster or a shared host metric.</p>
 ${group("Browser draft")}<p>${savedOK ? "Changes stay in this browser. Export to keep a copy." : "Storage unavailable. Export a copy before leaving."}</p><div class="row"><button id="export">Export</button><button id="import">Import</button><button id="reset">Reset</button></div>`;
  updateTool();
  const design=$('#design');design.ontoggle=()=>{if(!design.isConnected)return;designOpen=design.open;if(!design.open&&paint.active){paint.cancel();tool='select';updateTool()}};
  paint.mount($('#builder'));projects($('.privateShelf'),{board,id:selected,guard:changedGuard,commit,esc,offline});
  $('#index').ontoggle = () => {
    gridOpen = $("#index")?.open || false;
  };
  $("#brush").onchange = (e) => (brush = e.target.value);
  const form = $("#form");
  function draft() {
    const raw = new FormData(form),
      v = { ...t };
    for (const k of ["name", "type", "service", "url", "model", "monitor"])
      v[k] = raw.get(k).trim();
    v.auto = raw.has("auto");
    v.port = raw.get("port") ? Number(raw.get("port")) : null;
    v.scale = Number(raw.get("scale"));
    v.turn = Number(raw.get("turn"));
    return v;
  }
  const match = () => {
    const v = draft(),
      k = monitor(v);
    $('#artPreview').innerHTML=artwork(v.model,climateUI.env.theme)+`<strong>${esc(displayName(v.model,climateUI.env.theme))}<br>${v.turn*90}° · ${v.scale}×</strong>`;
    $("#match").textContent = k
      ? `Source: ${source(k)} · ${value(k)}`
      : v.monitor === "auto"
        ? "No exact URL match. Choose a monitor or connect manually."
        : "No monitor assigned.";
  };
  match();
  form.oninput = () => {
    changed = true;dirty.hidden=false;
    $("#error").textContent = "";
    $("#apply").textContent = "Apply tile *";
    match();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      const n = structuredClone(board);
      Object.assign(tile(n, selected), draft());
      commit(n, "Tile saved");
    } catch (err) {
      $("#error").textContent = err.message;
    }
  };
  click("revert", () => {
    changed = false;
    editor();
  });
  click("plan", () => world.plan());
  click("center", () => world.focus(t));
  if($('#bindGateway'))click('bindGateway',()=>{
    if(!changedGuard())return;
    try{const target=$('#wanRouter').value;commit(gatewayConnect(board,selected,target),target?'Gateway linked':'Gateway disconnected')}catch(err){toast(err.message)}
  });
  click("link", () => connect($("#peer").value));
  click("undo", () => {
    if (!changedGuard() || !undo.length) return;
    redo.push(board);
    install(undo.pop(), "Undone");
  });
  click("redo", () => {
    if (!changedGuard() || !redo.length) return;
    undo.push(board);
    install(redo.pop(), "Redone");
  });
  click("reset", () => {
    if (!changedGuard()) return;
    selected = "core";
    tool = "select";
    paint.cancel();commit(baseBoard(here().preset,!here().id.startsWith("local-")), "Original layout restored · Undo to revert");
    world.home();
  });
  click("export", () => {
    if (!changedGuard()) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(board, null, 2)], { type: "application/json" }),
    );
    a.download = "warx-harbor.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  });
  click("import", () => {
    if (changedGuard()) $("#file").click();
  });
  arrange(details,"editor",keep);
}
function changedGuard() {
  if (!changed) return true;
  toast("Apply or cancel the tile changes first.");
  return false;
}
function install(n, msg) {
  const scroll = panel.scrollTop;
  world.rebuild(n);
  board = n;
  changed = false;
  revision++;
  here().board=n;locate();refresh();savedOK=persist();
  if(!tile(board,selected))selected='core';world.select(selected);
  editor();
  panel.scrollTop = scroll;
  if (msg || !savedOK)
    toast(savedOK ? msg : "Storage unavailable. Export your draft.");
}
function commit(n, msg) {
  validate(n);
  if (JSON.stringify(board) !== JSON.stringify(n)) {
    undo.push(board);
    if (undo.length > 75) undo.shift();
    redo = [];
  }
  install(n, msg);
}
function connect(id) {
  if (!changedGuard()) return;
  if (!id) {
    toast("Choose a peer tile first.");
    return;
  }
  const n = structuredClone(board);
  const x=tile(board,selected),y=tile(board,id);
  if((isBridge(x)&&isRouter(y))||(isBridge(y)&&isRouter(x))){
    try{tool='select';commit(gatewayConnect(board,isBridge(x)?selected:id,isRouter(y)?id:selected),'Gateway linked')}catch(err){toast(err.message)}return;
  }
  n.links.push({ a: selected, b: id, kind: $("#kind").value.trim() });
  try {
    validate(n);
    tool = "select";
    commit(n, "Manual connection added");
  } catch (e) {
    toast(e.message);
  }
}
function editPick(id) {
  if (!changedGuard()) return;
  if(paint.active)return paint.pick(id);
  if(tool==='design')tool='select';
  if (tool === "connect") return connect(id);
  if (tool === "move") {
    tool = "select";
    commit(swap(board, selected, id), "Tiles swapped");
    return;
  }
  selected = id;
  world.select(id);
  if (tool === "select") {
    const s = panel.scrollTop;
    editor();
    panel.scrollTop = s;
    return;
  }
  const n = structuredClone(board);
  tile(n, id).model = tool === "build" ? brush : tool;
  commit(n);
}
details.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { action, id, tool: k } = b.dataset;
  if (__OWNER__ && k) {
    if (changedGuard()) {
      paint.cancel();tool = k;
      updateTool();
    }
    return;
  }
  if(action==='detail-tour'){open(null);void world.tour.open();return;}
  if(action==="walk")explore(id,e);
  if (action === "actor") pickActor(id);
  if (action === "tile") pickTile(id);
  if(action==='history'||action==='network')open(action);
  if (action === "traffic") open("traffic");
  if (__OWNER__ && action === "edit") open("edit", id);
  if (action === "site") {
    selectedSite = id;
    open("site");
  }
  if(action==='followShip'&&actor()?.id===id){world.follow(id);renderPanel(true)}
  if(action==='berth'){open('tile',id);world.focus(tile(board,id))}
  if (action === "focus") world.focus(tile(board, id));
  if (action === "pause") $("#pause").click();
if (__OWNER__) {
  if (action === "grid") editPick(id);
  if (action === "unlink" && changedGuard()) {
    const n = structuredClone(board),
      key = pair(id, selected);
    n.links = n.links.filter((e) => pair(e.a, e.b) !== key);
    if (id === "core" || selected === "core")
      tile(n, id === "core" ? selected : id).auto = false;
    commit(n, "Connection removed");
  }
}

};
if (__OWNER__) {
$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const v = revision;
  try {
    if (file.size > 1500000) throw Error();
    const n = validate(upgrade(JSON.parse(await file.text())));
    if (v !== revision || changed || view !== "edit")
      return toast("Draft changed. Try import again.");
    selected = "core";
    tool = "select";
    paint.cancel();commit(n, "Layout imported");
  } catch {
    toast("Invalid layout. No changes made.");
  }
};

}

try {
  if(__OWNER__)paint=builder({map:()=>board,theme:()=>climateUI.env.theme,selected:()=>selected,commit,select:id=>{selected=id;world.select(id);editor()},toast,guard:changedGuard,deactivate:()=>{tool='select';updateTool()},activate:()=>{tool='design';designOpen=true;updateTool()}});
  world = start($("#city"), {
    toast,climate:climateUI,describe,broad:()=>here().preset==='narrows'||scope.devices>40,others:()=>atlas.cities.filter(c=>c!==here()),
    preview:()=>__OWNER__&&paint.active?paint.previewIds:[],hover:id=>{if(__OWNER__&&paint.active)paint.hover(id)},
    map: () => board,
    actor,
    live,
    offline,
    pickTile,
    pickActor,
    hoverCard,
    sync,
    frame: () => {},
  });
  if (__OWNER__) window.harbor = world;
  window.__harborReady = true; if (window.__harborBoot) window.__harborBoot();
  sync();
  world.scene.executeWhenReady(() => {
    $("#load").hidden = true;
    if (warning) toast(warning);
    if(location.hash==='#detail'&&!view&&!world.walk.active)void world.tour.open();
  });
} catch (e) {
  $("#load").textContent = "3D view unavailable. Enable WebGL and reload.";
  console.error(e);
}