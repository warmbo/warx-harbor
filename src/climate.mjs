import {stormRain} from './storm.mjs';
export {squall,swell} from './storm.mjs';
const weatherName=v=>({violent:'Violent storm',downpour:'Heavy rain'})[v]||v[0].toUpperCase()+v.slice(1);
const choices = {
  theme: ['harbor', 'meadow'], weather: ['clear', 'cloudy', 'fog', 'rain', 'snow', 'storm', 'downpour', 'violent'],
  quality: ['auto', 'high', 'eco'], timeMode: ['manual', 'realtime', 'cycle']
};
const clamp = (n, min, max, fallback) => Number.isFinite(Number(n)) ? Math.max(min, Math.min(max, Number(n))) : fallback;
const pick = (value, values, fallback) => values.includes(value) ? value : fallback;
const clock = hour => { const minutes = Math.floor((hour % 24) * 60); return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`; };
const weatherFor = code => [96,99].includes(code)?'violent':[65,67,82].includes(code)?'downpour':code === 0 ? 'clear' : [1,2,3].includes(code) ? 'cloudy' : [45,48].includes(code) ? 'fog' : (code >= 71 && code <= 77) || [85,86].includes(code) ? 'snow' : code >= 95 && code <= 99 ? 'storm' : (code >= 51 && code <= 67) || (code >= 80 && code <= 82) ? 'rain' : null;
const defaults = theme => ({theme, hour: theme === 'meadow' ? 14 : 21, weather:'clear', fog:0.35, quality:'auto', backgroundCity:true, backgroundLand:true, neighbors:true, stats:true, patrols:true, ships:true, lightning:!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, timeMode:'manual', dayMinutes:20, follow:false, zip:''});
function normalize(raw, theme) {
  const d = defaults(theme), v = raw && typeof raw === 'object' ? raw : {};
  for (const k of Object.keys(choices)) d[k] = pick(v[k], choices[k], d[k]);
  for (const k of ['backgroundCity','backgroundLand','neighbors','stats','patrols','ships','lightning','follow']) if (typeof v[k] === 'boolean') d[k] = v[k];
  d.hour = clamp(v.hour, 0, 24, d.hour); d.fog = clamp(v.fog, 0, 1, d.fog); d.dayMinutes = clamp(v.dayMinutes, 1, 1440, d.dayMinutes);
  d.zip = typeof v.zip === 'string' && /^\d{5}$/.test(v.zip) ? v.zip : '';
  if (!d.zip) d.follow = false;
  return d;
}

// Keep observations in memory only. The provider reports local civil times.
export function observation(data){
 const c=data?.current, daily=data?.daily;
 const number=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max?x:null;
 const time=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)?s.slice(-5):null;
 const cover=number(c?.cloud_cover,0,100);
 return {temp:number(c?.temperature_2m,-150,160),wind:number(c?.wind_speed_10m,0,300),bearing:number(c?.wind_direction_10m,0,360),cover:cover===null?null:cover/100,rain:number(c?.precipitation,0,500),rise:time(daily?.sunrise?.[0]),set:time(daily?.sunset?.[0])};
}
function forecast(s){
 if(!s)return '';
 const dir=s.bearing===null?'':['N','NE','E','SE','S','SW','W','NW'][Math.round(s.bearing/45)%8];
 const items=[['Temperature',s.temp!==null?`${Math.round(s.temp)}°F`:null],['Wind',s.wind!==null?`${dir} ${Math.round(s.wind)} mph`:null],['Cloud cover',s.cover!==null?`${Math.round(s.cover*100)}%`:null],['Precipitation',s.rain!==null?`${s.rain} mm`:null],['Sunrise',s.rise],['Sunset',s.set]].filter(([,v])=>v!==null);
 return items.length?`<dl class="station">${items.map(([label,v])=>`<div><dt>${label}</dt><dd>${v}</dd></div>`).join('')}</dl><small>Sun times are local to the ZIP.</small>`:'';
}
export function climate({change = () => {}, toast = () => {}, offline = false} = {}) {
  let station=null;
  let city = '', state = defaults('harbor'), node = null, controller = null, timer = null, generation = 0, lastFetch = 0, status = '', lastMinute = -1;
  const isOffline = () => typeof offline === 'function' ? !!offline() : !!offline || (typeof navigator !== 'undefined' && navigator.onLine === false);
  const key = () => `warx.climate.${encodeURIComponent(city)}`;
  const save = () => { try { globalThis.localStorage?.setItem(key(), JSON.stringify(state)); } catch {} };
  const stop = () => { generation++; if (controller) controller.abort(); controller = null; if (timer) clearTimeout(timer); timer = null; };
  const env = () => { const {theme,hour,weather,fog,quality,backgroundCity,backgroundLand,neighbors,stats,patrols} = state; return {theme,hour,weather,fog,quality,backgroundCity,backgroundLand,neighbors,stats,patrols,station,ships:state.ships,lightning:state.lightning}; };
  const summary = () => `${clock(state.hour)} · ${weatherName(state.weather)}${station?.temp!=null?' · '+Math.round(station.temp)+'°F':''}`;
  const update = (name, value) => {
    state[name] = value;
    if (name === 'weather') { state.follow = false; station=null; stop(); status = 'Manual weather'; }
    if (name === 'theme') state.hour = value === 'meadow' ? 14 : 21;
    save(); change(name === 'theme' ? 'geometry' : ['backgroundCity','backgroundLand','neighbors'].includes(name) ? 'horizon' : name === 'quality' ? 'quality' : 'display');
    if (name === 'hour' || name === 'fog') { const input=node?.querySelector(`#climate-${name}`); const output=input?.parentElement?.querySelector('output'); if (output) output.textContent=name === 'hour' ? clock(state.hour) : `${Math.round(state.fog*100)}%`; const readout=node?.querySelector('.climate-readout'); if (readout) readout.textContent=summary(); }
    else render();
  };
  async function refresh() {
    if (!state.follow || !/^\d{5}$/.test(state.zip)) return;
    stop();station=null;change('display');
    if (isOffline()) { status = 'Offline — weather not updated.'; render(); return; }
    const current = generation, zip = state.zip, ac = new AbortController(); controller = ac;
    const timeout = setTimeout(() => ac.abort(), 12000);
    status = 'Updating weather…'; render();
    try {
      const get = async url => { if (isOffline()) throw new Error('offline'); const r = await fetch(url, {signal:ac.signal, credentials:'omit', referrerPolicy:'no-referrer'}); if (!r.ok) throw new Error('unavailable'); return r.json(); };
      const place = await get(`https://api.zippopotam.us/us/${zip}`);
      if (current !== generation || ac.signal.aborted || isOffline()) return;
      const lat = Number(place?.places?.[0]?.latitude), lon = Number(place?.places?.[0]?.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) throw new Error('invalid location');
      const data = await get(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code,temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&daily=sunrise,sunset&forecast_days=1`);
      const condition = weatherFor(data?.current?.weather_code);
      if (!condition || !Number.isInteger(data?.current?.weather_code)) throw new Error('invalid weather');
      if (current !== generation || !state.follow || state.zip !== zip || ac.signal.aborted || isOffline()) return;
      station=observation(data);state.weather = condition; lastFetch = Date.now(); status = `Live weather · ZIP ${zip} · updated ${new Date(lastFetch).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`;
      save(); change('display');
    } catch {
      if (current !== generation) return;
      status = `${lastFetch ? 'Weather may be stale' : 'Weather unavailable'} — check ZIP or connection.`;
      toast(status);
    } finally {
      clearTimeout(timeout);
      if (current === generation) { controller = null; render(); if (state.follow && !isOffline()) timer = setTimeout(refresh, 30 * 60 * 1000); }
    }
  }
  function render() {
    if (!node) return;
    const active = node.ownerDocument?.activeElement, focus = node.contains(active) ? active?.id : null;
    const option = (values, value) => values.map(v => `<option value="${v}"${v === value ? ' selected' : ''}>${weatherName(v)}</option>`).join('');
    const toggle = (name,label,description) => `<label class="climate-toggle"><span>${label}<small>${description}</small></span><input id="climate-${name}" data-climate="${name}" type="checkbox" ${state[name]?'checked':''}></label>`;
    node.innerHTML = `<section class="climate-panel" aria-label="World settings"><div class="climate-heading"><div><h2>Environment</h2></div><output class="climate-readout">${summary()}</output></div>
      <fieldset><legend>Landscape</legend><div class="climate-themes"><button type="button" class="climate-theme climate-harbor" data-theme="harbor" aria-pressed="${state.theme==='harbor'}"><span class="climate-art" aria-hidden="true"><i></i></span><strong>Harbor</strong><small>After dark</small></button><button type="button" class="climate-theme climate-meadow" data-theme="meadow" aria-pressed="${state.theme==='meadow'}"><span class="climate-art" aria-hidden="true"><i></i></span><strong>Meadow</strong><small>Daylight</small></button></div><button id="detailTour" type="button" data-action="detail-tour"><strong>Detail tour</strong><span>Compare close-ups ↗</span></button></fieldset>
      <fieldset><legend>Time of day</legend><label class="climate-field" for="climate-timeMode">Clock <select id="climate-timeMode" data-climate="timeMode">${option(choices.timeMode,state.timeMode)}</select></label><label class="climate-range" for="climate-hour"><span>Time <output>${clock(state.hour)}</output></span><input id="climate-hour" data-climate="hour" type="range" min="0" max="24" step="0.05" value="${state.hour}" ${state.timeMode !== 'manual'?'disabled':''}></label><label class="climate-field" for="climate-dayMinutes">Full day <span><input id="climate-dayMinutes" data-climate="dayMinutes" type="number" min="1" max="1440" value="${state.dayMinutes}" ${state.timeMode !== 'cycle'?'disabled':''}> min</span></label></fieldset>
      <fieldset><legend>Weather</legend><label class="climate-field" for="climate-weather">Conditions <select id="climate-weather" data-climate="weather">${option(choices.weather,state.weather)}</select></label>${toggle('lightning','Lightning','Brief light bursts during storms')}<label class="climate-range" for="climate-fog"><span>Fog intensity <output>${Math.round(state.fog*100)}%</output></span><input id="climate-fog" data-climate="fog" type="range" min="0" max="1" step="0.01" value="${state.fog}"></label><div class="climate-live"><strong>Follow local weather</strong><p>Opt in to send your US ZIP to Zippopotam.us and its coordinates to Open-Meteo. No location permission or API key required. Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>.</p><div class="climate-zip"><label for="climate-zip">US ZIP</label><input id="climate-zip" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" value="${state.zip}" placeholder="10001"><button type="button" data-action="follow">${state.follow?'Update ZIP':'Enable live weather'}</button></div><div class="climate-live-actions"><button type="button" data-action="refresh" ${state.follow?'':'disabled'}>Refresh</button><button type="button" data-action="stop" ${state.follow?'':'disabled'}>Stop following</button></div><p role="status" class="climate-status">${status || (state.follow ? 'Live weather enabled.' : 'Manual weather · no requests made.')}</p>${forecast(station)}</div></fieldset>
      <fieldset><legend>Scene & performance</legend><label class="climate-field" for="climate-quality">Graphics quality <select id="climate-quality" data-climate="quality">${option(choices.quality,state.quality)}</select></label>${toggle('backgroundCity','Background city','Distant skyline')}${toggle('backgroundLand','Background land','Terrain beyond the scene')}${toggle('stats','Occasional stats','Show scene statistics')}${toggle('ships','Marine traffic','Vessels, port calls and wakes')}${toggle('patrols','Aerial patrols','Aircraft above the city')}</fieldset></section>`;
    if (focus) { const el = node.querySelector(`#${focus}`); if (el && !el.disabled) el.focus({preventScroll:true}); }
  }
  function mount(target) {
    if (node) { node.removeEventListener('input', onInput); node.removeEventListener('change', onChange); node.removeEventListener('click', onClick); }
    node = target; if(!node)return; render(); node.addEventListener('input', onInput); node.addEventListener('change', onChange); node.addEventListener('click', onClick);
  }
  function onInput(e) { const n=e.target.dataset.climate; if (n === 'hour' || n === 'fog') update(n, Number(e.target.value)); }
  function onChange(e) { const n=e.target.dataset.climate; if (!n || n === 'hour' || n === 'fog') return; let v=e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (n === 'dayMinutes') v=clamp(v,1,1440,20); if (choices[n]) v=pick(v,choices[n],state[n]); update(n,v); }
  function onClick(e) {
    const btn=e.target.closest('button'); if (!btn || !node.contains(btn)) return;
    if (btn.dataset.theme) return update('theme',pick(btn.dataset.theme,choices.theme,state.theme));
    if (btn.dataset.action === 'stop') { stop(); station=null;state.follow=false; save();change('display'); status='Manual weather'; render(); return; }
    if (btn.dataset.action === 'refresh') return void refresh();
    if (btn.dataset.action === 'follow') {
      const zip=node.querySelector('#climate-zip').value.trim();
      if (!/^\d{5}$/.test(zip)) { status='Enter a valid five-digit US ZIP.'; render(); return; }
      if (isOffline()) { status='Offline — live weather cannot be enabled.'; render(); return; }
      state.zip=zip; state.follow=true; lastFetch=0; save(); void refresh();
    }
  }
  return {
    load(cityId, theme) { stop(); station=null;city=String(cityId ?? ''); const base=pick(theme, choices.theme, city === 'narrows' ? 'meadow' : 'harbor'); let stored; try { stored=JSON.parse(globalThis.localStorage?.getItem(key()) || 'null'); } catch {} state=normalize(stored,base); lastFetch=0; status=''; render(); if (state.follow && !isOffline()) void refresh(); },
    mount,
    frame(dt, paused) {
      if (state.timeMode === 'realtime') { const d=new Date(); state.hour=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600; }
      else if (state.timeMode === 'cycle' && !paused && Number.isFinite(dt) && dt > 0) state.hour=(state.hour+dt*24/(state.dayMinutes*60))%24;
      const minute=Math.floor(state.hour*60); if (minute !== lastMinute) { lastMinute=minute; if (state.timeMode !== 'manual') { change('display'); const out=node?.querySelector('.climate-readout'); if (out) out.textContent=summary(); const hour=node?.querySelector('#climate-hour'); if (hour) { hour.value=state.hour; const output=hour.parentElement.querySelector('output'); if (output) output.textContent=clock(state.hour); } } }
    },
    get env() { return env(); }, get summary() { return summary(); },
    draw(ctx,W,H,time) {
      if (!ctx || !Number.isFinite(W) || !Number.isFinite(H) || W <= 0 || H <= 0 || !Number.isFinite(time)) return;
      const w=state.weather;if(['violent','downpour','storm'].includes(w)){ctx.save();stormRain(ctx,W,H,time,env());ctx.restore();return} if (!['rain','snow','fog'].includes(w)) return;
      ctx.save();
      if (w === 'fog') { ctx.fillStyle=`rgba(195,210,216,${0.04+state.fog*0.16})`; ctx.fillRect(0,H*0.3,W,H*0.7); }
      else { const breeze=station?.wind!=null&&station.bearing!=null?-Math.sin(station.bearing*Math.PI/180)*Math.min(35,station.wind)*2.4:(w==='snow'?7:-24); const count=Math.round((state.quality === 'eco' ? 24 : 55)*Math.min(2,1+(station?.rain??0)*.6)); ctx.strokeStyle=w==='snow'?'rgba(240,248,255,.6)':'rgba(177,210,232,.35)'; ctx.fillStyle='rgba(240,248,255,.6)'; ctx.lineWidth=1; ctx.beginPath(); for(let i=0;i<count;i++) { const x=((i*137.5+time*breeze)%W+W)%W, y=((i*83.7+time*(w==='snow'?28:160))%H+H)%H; if(w==='snow') { ctx.moveTo(x+1.5,y); ctx.arc(x,y,1.5,0,Math.PI*2); } else { ctx.moveTo(x,y); ctx.lineTo(x+breeze*.1,y+12); } } if(w==='snow') ctx.fill(); else ctx.stroke(); }
      ctx.restore();
    }
  };
}