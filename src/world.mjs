import { detailTour } from './detail-tour.mjs';
import {flightPlan,fly,atmosphereFX,embers} from './animation.mjs';
import { Engine } from "@babylonjs/core/Engines/engine.js";
import { Scene } from "@babylonjs/core/scene.js";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera.js";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Color4 } from "@babylonjs/core/Maths/math.color.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import "@babylonjs/core/Culling/ray.js";
import { materials } from "./shaders.mjs";
import {basin} from './basin.mjs';
import {coast} from './coast.mjs';
import {bridges} from './bridges.mjs';
import { tau } from "./mesh.mjs";
import { district } from './district.mjs';
import { shipping, floatVessel } from './marine.mjs';
import { car, bus, limo, drone, patrol, updateFleet } from './fleet.mjs';
import { createWalk } from './walk.mjs';
import { horizon } from './horizon.mjs';
import { callout } from './chip.mjs';
import {
  tile,
  cell,
  links,
  monitor,
  label,
  track,
  circuit,
  path,
  address,
  pair,
} from "./map.mjs";
const V = Vector3,
  I = Matrix.Identity(),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function start(canvas, ui) {
  const engine = new Engine(
      canvas,
      true,
      {
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
      },
      false,
    ),
    scene = new Scene(engine);
  scene.clearColor = new Color4(0.09, 0.12, 0.14, 1);
  scene.skipPointerMovePicking = true;
  scene.detachControl();
  const cam = new ArcRotateCamera(
    "Orbit",
    0.8,
    1,
    17,
    new V(0, 0.53, 0),
    scene,
  );
  cam.fov = 0.52;
  cam.minZ = 0.035;
  cam.maxZ = 140;
  cam.lowerBetaLimit = 0.003;
  cam.upperBetaLimit = 1.56;
  cam.inertia = 0;
  const tex = new DynamicTexture("Street lighting", 2048, scene, false);
  const mat=materials(scene,tex);
  // Visible searchlight cone under the watch airship (apex at origin, +Z down the beam).
  const spill=new Mesh("airship searchlight",scene);
  { const P=[0,0,0],UVs=[.5,0],I=[],seg=28;
    for(let i=0;i<=seg;i++){const a=i/seg*tau;P.push(Math.cos(a),Math.sin(a),1);UVs.push(i/seg,1);}
    for(let i=1;i<=seg;i++)I.push(0,i,i+1);
    const vd=new VertexData();vd.positions=P;vd.uvs=UVs;vd.indices=I;vd.applyToMesh(spill,false); }
  spill.material=mat.spotCone;spill.isPickable=false;spill.alwaysSelectAsActiveMesh=true;spill.alphaIndex=6;spill.setEnabled(false);
  let lastEye=null,shadowDirty=true;
  const wakeA=new Float32Array(32),wakeB=new Float32Array(32);
  function shoreline(map){
    const {sea,floor}=basin(map),shore=coast(map,env.theme);
    const sand=floor.mesh(scene,mat.bed,'Dark sand shelf');
    const water=sea.mesh(scene,mat.water,'Tidal basin');
    water.alwaysSelectAsActiveMesh=true;water.alphaIndex=-20;
    city.meshes.push(sand,water);
    if(shore.i.length)city.meshes.push(shore.mesh(scene,mat.surface,'Breakwater coast'));
    const br=bridges(map);
    if(br.body.i.length){const m=br.body.mesh(scene,mat.surface,'Gateway bridges');m.isPickable=false;city.meshes.push(m);}
    if(br.glow.i.length){const m=br.glow.mesh(scene,mat.light,'Bridge lamps');m.isPickable=false;m.alphaIndex=4;city.meshes.push(m);}
    shadowDirty=true;
  }
  const climate = ui.climate, chip=callout(ui);
 let exhaust,outer=[],subjects=[],env=climate.env, adaptive=1, elapsed=0, frames=0, reflectionTime=0;
 const walk=createWalk({scene,canvas,orbit:cam,mat,onExit:()=>{dirty=true;size();canvas.focus();ui.sync()}});
 function scenery(){
  for(const mesh of outer)mesh.dispose();
  outer=horizon(scene,mat,ui.others(),climate.env);
  mat.relight(actors);
  mat.mirror.renderList=[...outer];dirty=true;
 }
 function settings(reason){shadowDirty=true;env=climate.env;if(reason==='geometry'){rebuild(m)}else if(reason==='horizon')scenery();if(reason==='quality'){adaptive=1;size()}dirty=true;}
 function enter(id,device){pointers.clear();auto=false;tip.hidden=true;hover=null;if(!walk.enter(m,id,device))return false;canvas.focus();size();return true;}
  const overlay = document.createElement("canvas");
  canvas.after(overlay);
  overlay.id = "overlay";
  const ctx = overlay.getContext("2d");
  const layer = document.getElementById("pins"),
    tip = document.getElementById("tooltip");
  let m,
    city,
    actors = [],
    edges = [],
    pins = [],
    selected = null,
    hover = null,
    editing = false,
    phase = 0,
    last = performance.now(),
    clock = 0,
    showLabels = true,
    showLinks = true,
    panMode = false,
    auto = false,
    paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
    speed = 1,
    W,
    H,
    dpr,
    rest,
    dirty = true,
    lock = 0;
  const goal = { a: 0.79, b: 1.02, r: 17, x: 0, z: 0, h: 0.55 };
  const tour = detailTour({scene,mat,tex,cam,canvas,goal,ui,
    map:()=>m,environment:()=>env,
    invalidate(){mat.relight(actors);dirty=true},
    suspend(){const old={auto,panMode,following};auto=false;panMode=false;following=null;tip.hidden=true;hover=null;pointers.clear();ui.sync();return old},
    resume(old){auto=old.auto;panMode=old.panMode;following=old.following;ui.sync()}
  });
  function zoom(factor) {
    goal.r = clamp(goal.r * factor, tour.active?.16:2.3, 46);
    lock = clock + 2;
  }
  function turn(a) {
    goal.a += a;
    lock = clock + 2;
  }
  function home() {
    following=null;
    Object.assign(goal, {
      a:
        cam.alpha +
        Math.atan2(Math.sin(0.79 - cam.alpha), Math.cos(0.79 - cam.alpha)),
      b: 1.02,
      r: rest,
      x: 0,
      z: 0,
      h: 0.55,
    });
    lock = clock + 2;
  }
  function plan() {
    following=null;
    Object.assign(goal, {
      a:
        cam.alpha +
        Math.atan2(
          Math.sin(-Math.PI / 2 - cam.alpha),
          Math.cos(-Math.PI / 2 - cam.alpha),
        ),
      b: 0.025,
      r: clamp(Math.max(24, (29 * H) / W), 24, 46),
      x: 0,
      z: 0,
      h: 0,
    });
    auto = false;
    ui.sync();
  }
  let following=null;
  function follow(id){
    const a=actors.find(a=>a.kind==='ship'&&a.id===id&&a.obj.isEnabled());
    following=a&&following!==id?id:null;
    if(following){auto=false;goal.b=.99;goal.r=4.5;goal.a=Math.atan2(a.route.dx,a.route.dz)+.35;ui.sync()}
  }
  function focus(t) {
    following=null;
    Object.assign(goal, {
      x: t.x,
      z: t.y,
      h: (city.anchors.get(t.id) || 0) * 0.4,
      r: clamp((8 * H) / W, 6.5, 13),
    });
    lock = clock + 2;
  }
  function size() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    for(const pin of pins) pin.w=0;
    const first = !W;
    let prev = rest;
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    const quality=climate.env.quality;
    dpr = Math.min(quality==='eco'?1:2, devicePixelRatio || 1);
    const renderDpr=quality==='eco'?dpr*.8:quality==='auto'? Math.min(dpr,Math.sqrt(3200000/(W*H)))*adaptive:dpr;
    engine.setHardwareScalingLevel(1 / renderDpr);
    engine.resize();
    overlay.width = Math.round(W * dpr);
    overlay.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const broad=ui.broad();rest=clamp(Math.max(broad?23.6:17.6, ((broad?30:25)*H)/W),16.8,broad?35:30);
    if (first) {
      goal.r = cam.radius = rest;
    } else if (Math.abs(goal.r - prev) < 0.1) goal.r = rest;
    dirty = true;
  }
  size();
  new ResizeObserver(size).observe(canvas.parentElement);
  function project(x, y, z) {
    const p = V.Project(
      new V(x, y, z),
      I,
      scene.getTransformMatrix(),
      cam.viewport.toGlobal(W, H),
    );
    return { x: p.x, y: p.y, z: p.z };
  }
  function ground(x, y) {
    const ray = scene.createPickingRay(x, y, I, cam);
    if (ray.direction.y >= 0) return;
    const p = ray.origin.add(
      ray.direction.scale(-ray.origin.y / ray.direction.y),
    );
    return cell(m, Math.round(p.x), Math.round(p.z));
  }
  function target(t) {
    return project(t.x, city.anchors.get(t.id) + 0.032, t.y);
  }
  function marker(t) {
    return project(t.x, 0, t.y);
  }
  function rebuild(map) {
    tour.close();following=null;exhaust?.dispose();
    for (const actor of actors) actor.obj?.dispose();
    for (const mesh of city?.meshes || []) mesh.dispose();
    layer.replaceChildren();
    m = map;
    actors = [];
    pins = [];
    edges = [];
    hover = null;
    tip.hidden = true;
    env=climate.env;size();
    city=district(scene,mat,map,tex,env.theme);shoreline(map);walk.rebuild(map);scenery();
    dirty = true;
    for (const t of m.tiles
      .filter((t) => ['home','router'].includes(t.model) || t.name || t.monitor !== "none" || t.service)
      .sort((a, b) => Number(b.id === "core") - Number(a.id === "core"))) {
      const el = document.createElement("button");
      el.className = "pin";
      el.dataset.tile = t.id;
      el.title = label(t);
      const dot = document.createElement("i");
      const caption=document.createElement('span');caption.textContent=label(t).replace(/\.warx\.org$/, '');el.append(dot,caption);
      el.onclick = () => ui.pickTile(t.id);
      layer.append(el);
      pins.push({ t, el, dot });
    }
    const lane = circuit(m);
    const ids = m.tiles.filter((t) => monitor(t));
    const count = Math.min(10, Math.floor(lane.length * 0.59));
    for (let i = 0; i < count; i++) {
      const mix=i%5===0?["bus",0.100,"Bus · bulk data"]:i%5===1?["limo",0.158,"Limo · local device traffic"]:["car",0.142,"Car · proxmox & homelab"];
      const [vtype,vbase,vrole]=mix;
      const obj = vtype==='bus'?bus(scene,mat,i):vtype==='limo'?limo(scene,mat,i):car(scene, mat, i);
      obj.isPickable = true;
      const unit = {
        id: "C-" + String(i + 1).padStart(2, "0"),
        kind: "car",
        tile: ids[i % ids.length]?.id,
        metric: ["rx", "tx", "cpu", "ram"][i % 4],
        lane,
        obj,
        d: i / count,
        dir: i % 2 ? -1 : 1,
        velocity: vbase + (i % 3) * 0.006, vtype, role: vrole,
      };
      actors.push(unit);
      obj.metadata = { actor: unit.id };
    }
    for (const [i, e] of links(m).entries()) {
      const a = tile(m, e.a),
        b = tile(m, e.b),
        A = city.anchors.get(a.id) + 0.06,
        B = city.anchors.get(b.id) + 0.06,
        dist = Math.hypot(a.x - b.x, a.y - b.y);
      const edge = {
        ...e,
        source: a,
        dest: b,
        road: path(m, e).length,
        dist,
        curve: (f) => [
          a.x + (b.x - a.x) * f,
          A + (B - A) * f + Math.sin(f * Math.PI) * (0.25 + dist * 0.128),
          a.y + (b.y - a.y) * f,
        ],
      };
      edges.push(edge);
      const key = pair(e.a, e.b);
      actors.push({
        id: "P-" + String(i + 1).padStart(2, "0"),
        key,
        kind: "particle",
        edge,
        d: (0.27 + i * 0.385) % 1,
        velocity: 0.285 / (dist + 0.9),
      });
      if(/drone/i.test(e.kind||'')){
        const dObj=drone(scene,mat,i);dObj.isPickable=true;
        const did='D-'+String(i+1).padStart(2,'0');dObj.metadata={actor:did};
        actors.push({id:did,key,kind:'drone',edge,d:(0.11+i*0.37)%1,velocity:0.10,dir:1,obj:dObj});
      }
    }
    for(let i=0;i<2;i++){
      const obj=patrol(scene,mat,i),id='A-0'+(i+1);
      obj.isPickable=true;obj.metadata={actor:id};obj.scaling.setAll(i?1.25:1.6);
      actors.push({id,plan:flightPlan(map,city.anchors,i),name:i?'Perimeter drone':'Watch airship',kind:'air',obj,d:i?.61:.16,velocity:i?.019:.009,dir:i?-1:1,index:i});
    }
    actors.push(...shipping(scene,mat,map));
    subjects=[...pins.map(p=>p.t),...actors.filter(a=>a.kind!=='particle')];
    exhaust=atmosphereFX(scene,mat,map,city);mat.relight(actors);
    place();
  }
  function place() {
    for (const a of actors) {
      if(a.kind==='ship')floatVessel(a,phase,env);
      else if (a.kind === "car") {
        const p = track(a.lane, a.d),
          o = a.obj;
        const offset = a.dir * 0.142;
        o.position.set(
          p.x + Math.cos(p.angle) * offset,
          -.004,
          p.y - Math.sin(p.angle) * offset,
        );
        o.rotation.y = p.angle + (a.dir < 0 ? Math.PI : 0);
        o.scaling.setAll(1.12);
      }else if(a.kind==='drone'){
        const o=a.obj,f=.5-.5*Math.cos(a.d*tau),p=a.edge.curve(f),h=.30+Math.min(1.1,a.edge.dist*.11);
        o.setEnabled(env.patrols!==false);
        o.position.set(p[0],p[1]+.14+Math.sin(Math.PI*f)*h,p[2]);
        const q=a.edge.curve(Math.min(1,f+.015)),l=a.edge.curve(Math.max(0,f-.015));
        o.rotation.set(Math.sin(phase*2.3+a.d*31)*.06,Math.atan2(q[0]-l[0],q[2]-l[2])+(Math.sin(a.d*tau)<0?Math.PI:0),Math.sin(phase*1.9+a.d*17)*.07);
      }else if(a.kind==='air'){
        a.obj.setEnabled(env.patrols);
        fly(a,phase);
        if(a.index===0){
          // Watch airship: dim searchlight slowly sweeping the district below it.
          const p=a.obj.position, az=phase*0.30+1.2, ct=Math.sqrt(1-.80*.80);
          const sp=new V(p.x,p.y-.03,p.z), sd=new V(Math.sin(az)*ct,-.80,Math.cos(az)*ct), pw=env.patrols?1:0;
          for(const mm of [mat.surface,mat.water]) if(mm){mm.setVector3('spotPos',sp);mm.setVector3('spotDir',sd);mm.setFloat('spotPower',pw);}
          spill.setEnabled(!!env.patrols);
          if(env.patrols){
            spill.position.set(sp.x,sp.y,sp.z);
            spill.lookAt(new V(sp.x+sd.x*12,sp.y+sd.y*12,sp.z+sd.z*12));
            spill.scaling.set(2.2,2.2,8.6);
            const hh=((env.hour??21)%24+24)%24,el=Math.sin((hh-6)*Math.PI/12);
            mat.spotCone.setFloat('time',phase);mat.spotCone.setFloat('night',Math.min(1,Math.max(0,-el*9)));
            mat.spotCone.setFloat('daylight',Math.max(0,Math.min(1,(el+.12)*2.2)));mat.spotCone.setFloat('spotPower',pw);
          }
        }
      }
    }
    let wakes=0;
    if(env.ships!==false){
      for(const a of actors){
        if(a.kind!=='ship'||!(a.wakeLevel>.02)||wakes>=8)continue;
        const r=a.route;
        const d=a.wakeDir||[r.dx,r.dz];
        wakeA[wakes*4]=a.obj.position.x;wakeA[wakes*4+1]=a.obj.position.z;wakeA[wakes*4+2]=d[0];wakeA[wakes*4+3]=d[1];
        wakeB[wakes*4]=a.wakeLevel;wakeB[wakes*4+1]=Math.max(3.8,(a.hull||.8)*4.4);wakeB[wakes*4+2]=a.hull||.8;wakeB[wakes*4+3]=a.halfBeam||.15;
        wakes++;
      }
    }
    mat.water.setArray4('wakeA',wakeA);mat.water.setArray4('wakeB',wakeB);mat.water.setFloat('wakeCount',wakes);
  }
  function drawPath(pts, c, w = 1, dash = false) {
    ctx.beginPath();
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    if (dash) ctx.setLineDash([4, 5]);
    ctx.stroke();
    if (dash) ctx.setLineDash([]);
  }
  function drawTile(t, c) {
    if (!t) return;
    const pts = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ].map(([x, y]) => project(t.x + x * 0.49, 0.014, t.y + y * 0.49));
    drawPath(pts, c, 1.5);
    ctx.fillStyle = c + "25";
    ctx.fill();
  }
  const hit = (x, y, r = 13) => {
    let best,
      dist = r;
    for (const a of actors) {
      if (!a.screen) continue;
      const d = Math.hypot(x - a.screen.x, y - a.screen.y);
      if (d < dist) {
        best = a;
        dist = d;
      }
    }
    return best;
  };
  function draw() {
    ctx.clearRect(0,0,W,H);climate.draw(ctx,W,H,phase);
    if(walk.active||tour.active){layer.hidden=true;document.querySelector('#liveChip').hidden=true;return}
    const row = ui.live();
    if (editing) {
      for (let i = -7.5; i <= 7.5; i++) {
        drawPath([project(-7.5, 0, i), project(7.5, 0, i)], "#b7d3df4a");
        drawPath([project(i, 0, -7.5), project(i, 0, 7.5)], "#b7d3df4a");
      }
    }
    if(editing) for(const id of ui.preview())drawTile(tile(m,id),'#9af4bc');
    if (hover && editing) drawTile(tile(m, hover), "#8ed3ea");
    if (selected) drawTile(tile(m, selected), "#ffbb7c");
    if (showLinks && !editing)
      for (const e of edges) {
        const picked =
          selected === e.a || selected === e.b || ui.actor()?.edge === e;
        const color = e.gateway==='ingress'?'#65e5ef':e.manual ? "#ffb574" : "#9ddcff";
        const pts = [];
        for (let i = 0; i <= 32; i++) pts.push(project(...e.curve(i / 32)));
        drawPath(
          pts,
          color + (picked ? "f0" : "72"),
          picked ? 1.9 : 1.05,
          e.manual&&!e.gateway,
        );
        if(e.gateway&&pts[16].z>0&&pts[16].z<1){
          const p=pts[16],q=pts[18];ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x));
          ctx.beginPath();ctx.moveTo(-5,-4);ctx.lineTo(1,0);ctx.lineTo(-5,4);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();ctx.restore();
        }
      }
    for (const a of actors) {
      const active = ui.actor()?.id === a.id || hover === a.id;
      a.screen = null;
      if(a.obj){
        if(!a.obj.isEnabled())continue;
        const p = a.obj.position, pt=project(p.x,a.kind==='air'?p.y:a.kind==='ship'?p.y+.118:.074,p.z);
        if (editing || pt.z < 0 || pt.z > 1) continue;
        a.screen = pt;
        if (active) {
          ctx.strokeStyle = "#ffbb72";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(14, 205 / cam.radius), 0, tau);
          ctx.stroke();
        }
      } else if (!editing && showLinks) {
        const e = a.edge,
          id = monitor(e.source),
          state = row?.nodes[id]?.state;
        const light = e.gateway==='ingress'?'#65e5ef':e.manual
          ? "#ffb66e"
          : state === "ok" || ui.offline
            ? "#99e4ff"
            : state === "error"
              ? "#ff715d"
              : "#8295a1";
        const pt = project(...e.curve(a.d));
        a.screen = pt;
        const x = pt.x,
          y = pt.y,
          r = active ? 6 : 4;
        const tail = [];
        for (let j = 0; j < 9; j++)
          tail.push(project(...e.curve(Math.max(0, a.d - 0.011 * j))));
        drawPath(tail, light + "bb", 2);
        if(pt.z>0&&pt.z<1&&env.quality!=='eco'){
          const seed=Number(a.id.slice(2));
          embers(ctx,pt,phase,light,seed,'link');
          if(tail[5])embers(ctx,tail[5],phase,light,seed+7,'link');
        }
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4.2);
        g.addColorStop(0, light);
        g.addColorStop(0.27, light + "83");
        g.addColorStop(1, light + "00");
        ctx.fillStyle = g;
        ctx.fillRect(x - r * 4.2, y - r * 4.2, r * 8.4, r * 8.4);
        ctx.fillStyle = "#f5fbff";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.76, 0, tau);
        ctx.fill();
        if (active) {
          ctx.strokeStyle = light;
          ctx.beginPath();
          ctx.arc(x, y, 12, 0, tau);
          ctx.stroke();
        }
      }
    }
    const showChip=blocks=>chip({clock,objects:subjects,point:o=>o.kind?o.screen:target(o),pins:blocks,ctx,W,H,hide:editing||paused||!env.stats||!!selected||!!ui.actor()||pointers.size>0});
    if (!showLabels || editing) {
      showChip([]);
      layer.hidden = true;
      return;
    }
    layer.hidden = false;
    const blocks = [];
    const dense=pins.length>32 && cam.radius>12, far=clamp((cam.radius-15)/11,0,1);
    for (const pin of pins) {
      if(dense&&pin.t.model!=='home'&&!pin.t.service.endsWith(' / Projects')&&pin.t.id!==selected&&!monitor(pin.t)){pin.el.hidden=true;continue}
      if(far>.6&&pin.t.model!=='home'&&pin.t.id!==selected&&!monitor(pin.t)){pin.el.hidden=true;continue}
      const { t, el, dot } = pin,
        p = target(t),
        k = monitor(t);
      dot.dataset.state =
        row?.nodes[k]?.state ||
        (row && Number.isFinite(row[k]) ? "ok" : "unknown");
      let x = p.x,
        y = p.y - 21;
      if(!pin.w){el.hidden=false;pin.w=el.offsetWidth;}
      const w=pin.w;
      for (
        let i = 0;
        i < 3 &&
        blocks.some(
          ([X, Y, B]) =>
            Math.abs(x - X) < (w + B) * 0.5 + 6 && Math.abs(y - Y) < 38,
        );
        i++
      )
        y -= 38;
      const visible =
        x > w / 2 + 4 &&
        x < W - w / 2 - 4 &&
        y > (W<660?157:(x-w/2<315?160:x+w/2>W-360?94:39)) &&
        y < H - (W<761?126:78) &&
        p.z >= 0 &&
        p.z < 1 &&
        !blocks.some(
          ([X, Y, B]) =>
            Math.abs(x - X) < (w + B) * 0.5 + 3 && Math.abs(y - Y) < 36,
        );
      el.hidden = !visible;
      if (!visible) continue;
      el.style.opacity = (1 - .55 * far).toFixed(2);
      blocks.push([x, y, w]);
      el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      el.classList.toggle("active", selected === t.id);
      drawPath(
        [
          { x, y },
          { x, y: p.y },
        ],
        "#afbfce99",
      );
      ctx.fillStyle = "#e6f6ff";
      ctx.fillRect(x - 1.5, p.y - 1.5, 3, 3);
      if(env.quality!=='eco'&&(k||selected===t.id))embers(ctx,p,phase,dot.dataset.state==='error'?'#ff9774':'#a2e5ff',t.x*17+t.y,'pin');
    }
    showChip(blocks);
  }
  function pick(x, y) {
    if (editing) return { tile: ground(x, y)?.id };
    const a = hit(x, y, matchMedia("(pointer:coarse)").matches ? 21 : 14);
    if (a) return { actor: a.id };
    const info = scene.pick(x, y, (q) => q.isPickable && !!q.metadata);
    if (info.hit) {
      const d = info.pickedMesh.metadata;
      return d.actor ? { actor: d.actor } : { tile: d.id };
    }
    return { tile: ground(x, y)?.id };
  }
  function edgeNear(x, y) {
    if (!showLinks || editing) return null;
    let best = null, bd = 9, bestD = 9;
    for (const e of edges) {
      let prev = null;
      for (let i = 0; i <= 16; i++) {
        const pt = project(...e.curve(i / 16));
        if (pt.z < 0 || pt.z > 1) { prev = null; continue; }
        if (prev) {
          const dx = pt.x - prev.x, dy = pt.y - prev.y, l2 = dx * dx + dy * dy || 1;
          let t = ((x - prev.x) * dx + (y - prev.y) * dy) / l2;
          t = Math.max(0, Math.min(1, t));
          const d = Math.hypot(x - (prev.x + dx * t), y - (prev.y + dy * t));
          if (d < bd) { bd = d; best = e; bestD = d; }
        }
        prev = pt;
      }
    }
    return best ? { e: best, d: bestD } : null;
  }
  function showHover(p, target) {
    if (!target || !ui.hoverCard) { tip.hidden = true; return; }
    const card = ui.hoverCard(target);
    if (!card) { tip.hidden = true; return; }
    const add = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; tip.append(n); return n; };
    tip.className = "hover-card"; tip.replaceChildren();
    add("div", "hc-kind", card.kind || "");
    add("div", "hc-title", card.title || "");
    if (card.sub) add("div", "hc-sub", card.sub);
    if ((card.rows || []).length) {
      const dl = add("dl", "hc-rows");
      for (const [k, v] of card.rows) { const dt = document.createElement("dt"); dt.textContent = k; const dd = document.createElement("dd"); dd.textContent = String(v); dl.append(dt, dd); }
    }
    tip.hidden = false;
    const cw = tip.offsetWidth || 220, ch = tip.offsetHeight || 120;
    tip.style.left = clamp(p[0] + 14, 6, Math.max(6, W - cw - 6)) + "px";
    tip.style.top = clamp(p[1] - ch - 14, 6, Math.max(6, H - ch - 6)) + "px";
  }
  const pointers = new Map();
  let moved = false,
    origin,
    pan = false,
    span;
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  const dist = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if(walk.active)return;
    canvas.setPointerCapture(e.pointerId);
    origin = point(e);
    pointers.set(e.pointerId, origin);
    pan = e.shiftKey || e.button !== 0 || panMode;
    moved = pointers.size > 1;
    if (pointers.size === 2) span = dist();
    lock = clock + 2;
    tip.hidden = true;
    hover = null;
  };
  canvas.onpointermove = (e) => {
    if(walk.active)return;
    const p = point(e),
      prev = pointers.get(e.pointerId);
    if (!prev) {
      if (tour.active)return;
      if (editing) {
        const id=ground(...p)?.id;if(hover!==id){hover=id;ui.hover(id)}
        return;
      }
      const a = hit(...p);
      hover = a?.id;
      let target = null;
      if (a) target = a.kind === "particle" && a.edge ? { type: "edge", edge: a.edge } : { type: "actor", a };
      else {
        const near = edgeNear(p[0], p[1]);
        const info = scene.pick(p[0], p[1], (q) => q.isPickable && !!q.metadata);
        const bhit = info.hit && info.pickedMesh.metadata?.id ? { type: "tile", id: info.pickedMesh.metadata.id } : null;
        if (bhit && (!near || near.d > 4.5)) target = bhit;
        else if (near) target = { type: "edge", edge: near.e };
        else if (bhit) target = bhit;
        else {
          const g = ground(p[0], p[1]);
          if (g && (monitor(g) || g.name || g.service || g.url)) target = { type: "tile", id: g.id };
        }
      }
      showHover(p, target);
      canvas.style.cursor = target ? "pointer" : panMode ? "move" : "grab";
      return;
    }
    pointers.set(e.pointerId, p);
    lock = clock + 2;
    if (pointers.size === 2) {
      let s = dist();
      if (s && span) zoom(span / s);
      span = s;
      return;
    }
    if (!moved && Math.hypot(p[0] - origin[0], p[1] - origin[1]) < 4) return;
    moved = true;
    const dx = p[0] - prev[0],
      dy = p[1] - prev[1];
    if (pan) {
      const f = (goal.r * 0.53) / H;
      goal.x = clamp(
        goal.x + (dx * Math.sin(cam.alpha) + dy * Math.cos(cam.alpha)) * f,
        -7,
        7,
      );
      goal.z = clamp(
        goal.z + (-dx * Math.cos(cam.alpha) + dy * Math.sin(cam.alpha)) * f,
        -7,
        7,
      );
    } else {
      goal.a -= dx * 0.007;
      goal.b = clamp(goal.b - dy * 0.006, 0.025, 1.54);
    }
  };
  canvas.onpointerup = (e) => {
    if(walk.active)return;
    if (
      !pointers.delete(e.pointerId) ||
      moved ||
      pointers.size ||
      e.button !== 0
    )
      return;
    if(tour.active)return;
    let p = pick(...point(e));
    if (p.actor) ui.pickActor(p.actor);
    else ui.pickTile(p.tile);
  };
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    moved = true;
  };
  canvas.onpointerleave = () => {
    if(editing)ui.hover(null);
    hover = null;
    tip.hidden = true;
  };
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if(walk.active)return;
      zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0017));
    },
    { passive: false },
  );
  function frame() {
    let now = performance.now(),
      dt = Math.min(0.08, Math.max(0, (now - last) / 1000));
    last = now;
    if(document.hidden)return;
    clock += dt;
    climate.frame(dt,paused);env=tour.environment(climate.env);walk.step(dt);
    if(env.quality==='auto'){
      frames++;elapsed+=dt;
      if(elapsed>=3){const fps=frames/elapsed;frames=elapsed=0;
        const next=fps<38?Math.max(.7,adaptive-.1):fps>55?Math.min(1,adaptive+.05):adaptive;
        if(next!==adaptive){adaptive=next;size()}
      }
    }
    const d = paused ? 0 : dt * speed;
    phase += d;
    if(following){const vessel=ui.actor();if(vessel?.id!==following||!env.ships||editing||walk.active)following=null;
      else{const p=vessel.obj.position;goal.x=p.x;goal.z=p.z;goal.h=.05;}}

    if (auto && !editing && !pointers.size && clock > lock) goal.a += d * 0.043;
    const ease = 1 - Math.exp(-dt * 16);
    const before =
      cam.alpha +
      cam.beta +
      cam.radius +
      cam.target.x +
      cam.target.z +
      cam.target.y;
    cam.alpha += (goal.a - cam.alpha) * ease;
    cam.beta += (goal.b - cam.beta) * ease;
    cam.radius += (goal.r - cam.radius) * ease;
    cam.target.x += (goal.x - cam.target.x) * ease;
    cam.target.z += (goal.z - cam.target.z) * ease;
    cam.target.y += (goal.h - cam.target.y) * ease;
    if (
      dirty || walk.active || clock-reflectionTime>.8 ||
      Math.abs(
        before -
          cam.alpha -
          cam.beta -
          cam.radius -
          cam.target.x -
          cam.target.z -
          cam.target.y,
      ) > 0.00001 ||
      scene.getFrameId() < 12
    ) {
      if(dirty||clock-reflectionTime>=(env.quality==='eco'?1/12:env.quality==='high'?0:1/32)){
       mat.mirror.resetRefreshCounter();reflectionTime=clock;dirty=false;
      }
    }
    const row = ui.live();
    for (const a of actors) {
      const node = a.edge ? row?.nodes[monitor(a.edge.source)] : null;
      const rate = a.edge?.gateway ? 1 : a.edge
        ? row
          ? (0.8 + 0.05 * Math.log10(1 + (row.rx || 0) + (row.tx || 0))) /
            (1 + Math.min(node?.ms || 0, 1000) / 800)
          : 1
        : 1;
      a.d =
        (a.d +
          1 +
          (d * a.velocity * rate * (a.dir || 1)) / (a.lane?.length || 1)) %
        1;
    }
    place();
    const eye=scene.activeCamera.position;
    tour.frame(eye);city.updateLOD?.(eye);for(const a of actors)if(a.obj&&a.obj.isEnabled())updateFleet(a.obj,eye,phase);
    exhaust?.update(phase,env,eye);
    // Even when the clock is stopped, approaching a lot can enable a different caster LOD.
    const moved=!lastEye||!lastEye.equalsWithEpsilon(eye,.0001);
    mat.update(eye,phase,{...env,walking:walk.active,paused,clock,invalidateShadow:shadowDirty||(paused&&moved)});
    shadowDirty=false;if(!lastEye)lastEye=eye.clone();else lastEye.copyFrom(eye);
    scene.render();
    draw();
    ui.frame(clock);
  }
  rebuild(ui.map());
  engine.runRenderLoop(frame);
  return {
    scene,
    engine,
    cam,
    tour,settings,walk,enter,get phase(){return phase},get env(){return env},version: Engine.Version,
    get actors() {
      return actors;
    },
    get edges() {
      return edges;
    },
    get map() {
      return m;
    },
    get selected() {
      return selected;
    },
    get paused() {
      return paused;
    },
    get spin() {
      return auto;
    },
    follow,get following(){return following},
    get editing() {
      return editing;
    },
    pick,
    marker,
    target,
    project,
    goal,
    zoom,
    turn,
    plan,
    home,
    focus,
    rebuild,
    select(id) {
      following=null;selected = id;
    },
    edit(on) {
      editing = on;
      hover = null;
      tip.hidden = true;
      mat.water.setFloat("edit", on ? 1 : 0);
      if (on) auto = false;
    },
    toggle(key, value) {
      if (key === "pause") paused = !paused;
      if (key === "spin") auto = !auto;
      if (key === "pan") panMode = !panMode;
      if (key === "labels") showLabels = !showLabels;
      if (key === "links") showLinks = !showLinks;
      if (key === "speed") speed = value;
      return {
        labels: showLabels,
        links: showLinks,
        pan: panMode,
        spin: auto,
        pause: paused,
      };
    },
  };
}