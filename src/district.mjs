import {foundry} from './foundry.mjs';
import {refine} from './refinements.mjs';
import { Batch, rng, tau } from "./mesh.mjs";
import { models, cell, directions } from "./map.mjs";
import { garden } from "./garden.mjs";
import { gatewayGeometry } from './gateway.mjs';
const steel = 0x48515a,
  iron = 0x242b30,
  stone = 0x606060,
  salt = 0x97a6a8,
  amber = 0xffab54,
  ice = 0xb2eaff,
  red = 0xff4026;
export function district(scene, mat, m, tex, theme = 'harbor') {
  if (theme === 'meadow') return garden(scene, mat, m, tex, theme);
  const gardenIds = new Set(['port','bay','home','field','bush','fort','orchard','cottage','mill','pond','pine','meadow','barn','woods','bloom']);
  const close=[], lots = new Map(),
    meshes = [],
    anchors = new Map(),
    g = tex.getContext(),
    S = tex.getSize().width / 15;
  g.fillStyle = "#0000ff";
  g.fillRect(0, 0, 15 * S, 15 * S);
  const paint = (x, z, r, color) => {
    x = (x + 7.5) * S;
    z = (z + 7.5) * S;
    r *= S;
    const grad = g.createRadialGradient(x, z, 0, x, z, r);
    grad.addColorStop(0, color);
    grad.addColorStop(0.4, color + "66");
    grad.addColorStop(1, color + "00");
    g.fillStyle = grad;
    g.fillRect(x - r, z - r, 2 * r, 2 * r);
  };
  for (const t of m.tiles)
    if (models[t.model].height) paint(t.x, t.y, 1.02, "#000000");
  const ground = new Batch(),
    flares = new Batch(),
    props = new Batch();
  function lantern(x, z, h = 0.194) {
    props.slab(x, 0, z, 0.011, h, 0.011, iron);
    props.slab(x - 0.018, h, z, 0.054, 0.008, 0.012, steel);
    props.slab(x - 0.038, h - 0.009, z, 0.03, 0.01, 0.022, 0xffdf9e, 15);
    flares.halo(x - 0.038, h, z, 0.185, amber, 0.185, 16);
    paint(x - 0.04, z, 0.375, "#7020aa");
  }
  for (const [ix, t] of m.tiles.entries()) {
    if (gardenIds.has(t.model)) continue;
    const { x, y: z } = t,
      conf = models[t.model],
      shape = conf.shape,
      h = conf.height * t.scale;
    anchors.set(t.id, 0.08);
    if (shape === "sea") {
      // Only mark the outside channel, not every water square or a berth.
      if ((m.tiles.length===1 || Math.max(Math.abs(x),Math.abs(z))===7 && (ix%5===1)) && !m.tiles.some(p=>['port','bay'].includes(p.model)&&Math.hypot(x-p.x,z-p.y)<2))
        refine(ground,'water',theme,{x:x+.36,z:z+.34});
      continue;
    }
    if (['router','ingress','egress'].includes(t.model)) {
      const b = new Batch(ix * 7);
      const top = gatewayGeometry(b, t.model, theme);
      const mesh = b.mesh(scene, mat.surface, t.id);
      mesh.position.set(x, 0, z); mesh.rotation.y = t.turn * Math.PI / 2;
      mesh.scaling.y = t.scale; mesh.metadata = { id: t.id }; mesh.isPickable = true;
      lots.set(t.id, mesh); meshes.push(mesh); anchors.set(t.id, top * t.scale);
      continue;
    }
    ground.slab(x, -0.157, z, 0.9998, 0.15, 0.9998, steel, 8);
    ground.top(x, -0.006, z, 1, 1, shape === "road" ? 0x20282b : 0x454e52, shape === "road" ? 26 : 5);
    for (const [dx, dz] of directions) {
      const adjacent = cell(m, x + dx, z + dz)?.model;
      const X = x + dx * 0.485,
        Z = z + dz * 0.485;
      if (!adjacent || adjacent === "water") {
        ground.slab(
          X,
          -0.146,
          Z,
          dx ? 0.033 : 1,
          0.16,
          dz ? 0.033 : 1,
          0x525658,
          8,
        );
        for (let i = -4; i <= 4; i += 2) {
          let a = X + dz * i * 0.108,
            b = Z + dx * i * 0.108;
          props.slab(a, -0.142, b, 0.039, 0.17, 0.039, iron);
          if (i === 0) {
            props.slab(a, 0.018, b, 0.05, 0.017, 0.05, amber, 15);
            flares.halo(a, 0.04, b, 0.105, amber, 0.105, 16);
            paint(a, b, 0.24, "#531797");
          }
        }
      } else if (shape !== "road") {
        ground.slab(
          X,
          -0.006,
          Z,
          dx ? 0.022 : 0.99,
          0.018,
          dz ? 0.022 : 0.99,
          0x70797b,
        );
      }
    }
    if (shape === "road" || shape === "flat") refine(ground,t.model,theme,{x,z});
    if (shape === "road") {
      const ext = directions.map(
          ([dx, dz]) => ["road", "trail"].includes(cell(m, x + dx, z + dz)?.model),
        ),
        junction = ext.filter(Boolean).length > 2;
      const rect = (i, u, v, w, l, c, Y = 0.001, material = 28) => {
        let [dx, dz] = directions[i];
        ground.top(
          x + dx * u - dz * v,
          Y,
          z + dz * u + dx * v,
          dx ? w : l,
          dx ? l : w,
          c,
          material,
        );
      };
      for (let i = 0; i < 4; i++) {
        if (ext[i]) {
          for (const side of [-1, 1]) {
            rect(i, 0.385, side * 0.293, 0.23, 0.009, 0xa5ab9f);
            if (!ext[(i + (side === 1 ? 1 : 3)) % 4])
              rect(i, 0.13, side * 0.293, 0.28, 0.009, 0x999b8f);
          }
          for (let j = junction ? 2 : 0; j < 3; j++)
            rect(i, 0.08 + j * 0.167, 0, 0.087, 0.009, 0xba975a);
          if (junction)
            for (let j = -5; j <= 5; j++)
              rect(i, 0.374, j * 0.044, 0.061, 0.021, 0xc3c7bc, 0.003);
        } else {
          rect(i, 0.413, 0, 0.17, 1, 0x474d4f, 0.002,27);
          rect(i, 0.324, 0, 0.012, 1, 0x788188, 0.003,27);
          // Drain casting, slots and a steel rim along the gutter. Leave the crossing clear.
          const p=((ix+i)%3-1)*.14;
          rect(i,.295,p,.038,.092,0x596369,.0045,29);
          for(let j=-3;j<=3;j++)rect(i,.295,p+j*.011,.03,.0055,0x10191d,.0049,0);
          for (let k = -4; k <= 4; k++)
            rect(i, 0.415, k * 0.112, 0.165, 0.004, 0x242b2c, 0.004,0);
        }
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          ground.top(
            x + a * 0.417,
            0.005,
            z + b * 0.417,
            0.162,
            0.162,
            0x454b4d,
            4,
          );
      lantern(x + 0.361, z - 0.36);
      lantern(x - 0.36, z + 0.36);
      continue;
    }
    if (shape === "flat") {
      for (let i = -3; i <= 3; i++) {
        ground.top(x, 0.001, z + i * 0.134, 0.89, 0.005, 0x202326);
        ground.top(x + i * 0.134, 0.001, z, 0.004, 0.89, 0x262729);
      }
      lantern(x + 0.37, z + 0.31);
      continue;
    }
    const D = new Batch(ix*9), B = new Batch(ix * 7),
      L = new Batch(),
      R = B.rand;
    const box = (...a) => B.slab(...a),
      pipe = (...a) => B.tube(...a),
      beam = (...a) => B.beam(...a),
      lamp = (a, y, b, c = amber, size = 0.12) => {
        box(a, y, b, 0.022, 0.018, 0.022, c, 6);
        L.halo(a, y + 0.014, b, size, c);
      };
    const cap = (a, b, w, d, y) => {
      box(a, y, b, w + 0.023, 0.023, d + 0.023, steel, 4);
      for (let j of [-1, 1]) {
        box(a + (j * w) / 2, y + 0.02, b, 0.016, 0.023, d, iron);
        box(a, y + 0.02, b + (j * d) / 2, w, 0.023, 0.016, iron);
      }
      const count = Math.max(1, Math.floor(w / 0.18));
      for (let i = 0; i < count; i++) {
        const u = a + (i - (count - 1) / 2) * 0.145;
        box(u, y + 0.023, b, 0.118, 0.046, 0.124, 0x58616a, 8);
        pipe(u, y + 0.069, b, 0.04, 0.006, iron, 0, 0.04, 10);
        pipe(u, y + 0.075, b, 0.014, 0.005, steel, 0, 0.014, 8);
      }
      if (d > 0.36) {
        box(a - 0.04, y + 0.026, b - 0.134, w * 0.6, 0.022, 0.032, 0x758087);
        box(a + w * 0.24, y + 0.024, b - 0.1, 0.05, 0.045, 0.12, steel);
      }
    };
    function office(a, b, w, d, y, H, k = 2, c = steel) {
      box(a, y, b, w, H, d, c, k);
      cap(a, b, w, d, y + H);
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          box(
            a + i * w * 0.493,
            y,
            b + j * d * 0.493,
            0.024,
            H,
            0.024,
            0x687277,
            8,
          );
      for (let v = 0.27; v < H - 0.04; v += 0.38)
        box(a, y + v, b, w + 0.013, 0.017, d + 0.013, 0x202a30);
      if (H > 0.63) lamp(a + w / 2, y + H + 0.043, b + d / 2, red, 0.095);
    }
    function entry(w, d) {
      box(0, 0, d * 0.5, 0.196, 0.108, 0.019, 0xd9944e, 6);
      for (let a = -3; a <= 3; a++)
        box(a * 0.032, 0, d * 0.5 + 0.012, 0.005, 0.111, 0.01, iron);
      box(0, 0.111, d * 0.5 + 0.024, 0.26, 0.018, 0.11, steel);
      L.halo(0, 0.08, d * 0.5 + 0.027, 0.22, 0xe37326);
      paint(x, z + 0.34, 0.25, "#7b2ad8");
    }
    const pedestal = () => {
      box(0, 0, 0, 0.842, 0.052, 0.842, steel, 4);
      box(0, 0.052, 0, 0.786, 0.146, 0.786, iron, 3);
      box(0, 0.198, 0, 0.828, 0.023, 0.828, stone);
      entry(0.8, 0.8);
    };
    let top = h + 0.12;
    const recipes = {
      spire() {
        pedestal();
        office(0, 0, 0.66, 0.62, 0.22, h * 0.31, 1);
        office(0, 0, 0.51, 0.48, 0.22 + h * 0.31, h * 0.57, 1);
        let y = 0.22 + h * 0.88;
        office(0, 0, 0.4, 0.39, y, h * 0.13, 1);
        y += h * 0.13;
        for (const i of [-1, 1]) {
          for (let j of [-1, 1]) {
            let a = 0.217 * i,
              b = 0.212 * j;
            box(a, 0.22, b, 0.052, y - 0.14, 0.05, 0x8e9192, 8);
            box(a + 0.027 * i, 0.25, b, 0.006, y - 0.18, 0.009, ice, 6);
            lamp(a, y + 0.084, b, ice, 0.165);
          }
          box(0.33 * i, 0.22, 0, 0.065, h * 0.54, 0.25, steel, 1);
          box(0, y - 0.05, 0.208 * i, 0.412, 0.018, 0.008, ice, 6);
        }
        box(0, y + 0.03, 0, 0.222, 0.126, 0.205, steel, 8);
        pipe(0, y + 0.15, 0, 0.048, 0.48, salt, 0, 0.009);
        lamp(0, y + 0.63, 0, red, 0.22);
        lamp(0, y + 0.37, 0, red, 0.13);
        top = y + 0.68;
      },
      mast() {
        pedestal();
        const r = (v) => 0.268 - 0.232 * v;
        for (let j = 0; j < 9; j++) {
          const s = j / 9,
            e = (j + 1) / 9,
            Y = 0.22 + h * s,
            T = 0.22 + h * e;
          for (const a of [-1, 1])
            for (const b of [-1, 1]) {
              const p = [a * r(s), Y, b * r(s)];
              beam(p, [a * r(e), T, b * r(e)], 0.011, salt);
              beam(p, [-a * r(e), T, b * r(e)], 0.005, steel);
              beam(p, [a * r(e), T, -b * r(e)], 0.005, steel);
            }
          if ([3, 6, 8].includes(j)) {
            pipe(0, T, 0, r(e) + 0.098, 0.038, iron);
            pipe(0, T + 0.04, 0, r(e) + 0.096, 0.014, 0xe75c34, 6);
            lamp(0, T + 0.06, r(e) + 0.09, red, 0.2);
          }
        }
        pipe(0, 0.22 + h, 0, 0.017, 0.39, salt, 0, 0.004);
        lamp(0, 0.61 + h, 0, red, 0.28);
        top = 0.65 + h;
      },
      dome() {
        pedestal();
        pipe(0, 0.22, 0, 0.351, h * 0.42, steel, 3);
        let y = 0.22 + h * 0.42;
        pipe(0, y, 0, 0.39, 0.039, steel);
        pipe(0, y + 0.04, 0, 0.368, 0.012, ice, 6);
        for (let i = 0; i < 12; i++) {
          const f = (j) => 0.33 * Math.sqrt(1 - (j / 12) ** 2);
          pipe(
            0,
            y + 0.052 + i * 0.0275,
            0,
            f(i),
            0.0275,
            0x859195,
            0,
            f(i + 1),
            30,
          );
        }
        for (let j = 0; j < 16; j++) {
          let a = (j * tau) / 16;
          for (let i = 0; i < 6; i++) {
            const v = (i) => [
              0.333 * Math.cos((i * tau) / 24) * Math.sin(a),
              y + 0.052 + 0.333 * Math.sin((i * tau) / 24),
              0.333 * Math.cos((i * tau) / 24) * Math.cos(a),
            ];
            beam(v(i), v(i + 1), 0.003, steel);
          }
        }
        lamp(0, y + 0.389, 0, red);
        top = y + 0.43;
      },
      dish() {
        pedestal();
        pipe(0, 0.22, 0, 0.083, h * 0.47, steel);
        let y = 0.22 + h * 0.47;
        for (let j = 0; j < 32; j++) {
          const v = (a, r) => [
            r * Math.cos(a),
            y + 1.3 * r * r + 0.44 * r * Math.cos(a),
            r * Math.sin(a),
          ];
          let a = (j * tau) / 32,
            b = ((j + 1) * tau) / 32;
          for (let i = 0; i < 5; i++) {
            let r = i * 0.065;
            B.face(
              v(a, r),
              v(b, r),
              v(b, r + 0.065),
              v(a, r + 0.065),
              [-0.46, 1, -0.2],
              0x89979d,
            );
          }
          beam(v(a, 0.325), v(b, 0.325), 0.007, salt);
          if (j % 8 === 0)
            beam(v(a, 0.325), [-0.14, y + 0.38, 0], 0.006, steel);
        }
        lamp(-0.14, y + 0.38, 0, amber);
        top = y + 0.42;
      },
      tank() {
        for (const a of [-0.211, 0.211])
          for (const b of [-0.211, 0.211]) {
            pipe(a, 0, b, 0.179, h, 0x737f81, 8, 0.179, 24);
            for (const Y of [0.02, h * 0.38, h * 0.94])
              pipe(a, Y, b, 0.186, 0.014, iron);
            pipe(a, h, b, 0.183, 0.052, 0x919698, 0, 0.03, 24);
            pipe(a, h + 0.052, b, 0.038, 0.016, steel);
            lamp(a + 0.14, h, b, amber, 0.095);
          }
      },
      office() {
        office(0, 0, 0.741, 0.64, 0, h, 3, 0x5d5650);
        entry(0.74, 0.64);
      },
      tower() {
        office(0, 0, 0.58, 0.6, 0, h, 1);
        for (const i of [-1, 1])
          for (let j = -2; j <= 2; j++)
            box(j * 0.13, 0, i * 0.31, 0.017, h, 0.02, 0x4b626b);
        entry(0.58, 0.62);
      },
      twins() {
        office(-0.18, -0.03, 0.34, 0.65, 0, h, 2);
        office(0.188, 0.09, 0.32, 0.44, 0, h * 0.76, 3);
        box(0, h * 0.5, 0, 0.46, 0.069, 0.137, iron, 2);
        entry(0.71, 0.65);
      },
      steps() {
        office(0, 0, 0.78, 0.705, 0, h * 0.4, 2);
        office(-0.055, -0.045, 0.591, 0.53, h * 0.4, h * 0.31, 2);
        office(-0.112, -0.075, 0.43, 0.395, h * 0.71, h * 0.29, 2);
        entry(0.78, 0.71);
      },
      park() {
        box(0, 0, 0, 0.87, 0.015, 0.87, 0x1d2926);
        for (let i = 0; i < 16; i++) {
          let a = (R() - 0.5) * 0.74,
            b = (R() - 0.5) * 0.74,
            H = h * (0.64 + R() * 0.73);
          pipe(a, 0, b, 0.013, H * 0.54, 0x231e18, 0, 0.01, 5);
          for (let j = 0; j < 4; j++)
            pipe(
              a,
              H * (0.18 + 0.14 * j),
              b,
              0.094 - 0.014 * j,
              H * 0.4,
              j % 2 ? 0x24342e : 0x192622,
              0,
              0,
              8,
            );
        }
        top = h * 1.38;
      },
      depot() {
        foundry(B,D,h);cap(0,0,.798,.629,h);
        lamp(0,Math.min(.18,h*.8),.338,amber);entry(.8,.66);
      },
      plant() {
        office(-0.1, 0, 0.59, 0.73, 0, h, 3);
        for (const j of [-1, 1]) {
          pipe(0.295, 0, j * 0.19, 0.088, h * 1.73, 0x827770, 8, 0.046);
          for (let i = 0; i < 3; i++)
            pipe(
              0.295,
              h * (1.39 + i * 0.14),
              j * 0.19,
              0.057,
              0.024,
              0x963e20,
            );
          lamp(0.295, h * 1.74, j * 0.19, red, 0.115);
        }
        top = h * 1.76;
      },
    };
    recipes[shape]();
    refine(B,t.model,theme,{height:h});
    lantern(x - 0.42, z - 0.42);
    anchors.set(t.id, top);
    for (const [batch, matl] of [
      [B, mat.surface],
      [L, mat.light],
    ])
      if (batch.p.length) {
        const mesh = batch.mesh(scene, matl, t.id);
        mesh.position.set(x, 0, z);
        mesh.rotation.y = (t.turn * Math.PI) / 2;
        mesh.metadata = { id: t.id };
        meshes.push(mesh);
        if (batch === B) {
          mesh.isPickable = true;
          lots.set(t.id, mesh);
          if(D.p.length){const detail=D.mesh(scene,mat.surface,t.id+'-detail');detail.parent=mesh;meshes.push(detail);close.push({detail,x,z})}
        }
      }
  }
  tex.update(false);
  for (const [b, M] of [
    [ground, mat.surface],
    [props, mat.surface],
    [flares, mat.light],
  ])
    if (b.p.length) meshes.push(b.mesh(scene, M, "quay"));
  const extras=m.tiles.filter(t=>gardenIds.has(t.model));
  const extra=extras.length?garden(scene,mat,{...m,tiles:extras},tex,'harbor',false):null;
  if(extra){
    for(const [id,mesh] of extra.lots)lots.set(id,mesh);
    for(const [id,height] of extra.anchors)anchors.set(id,height);
    meshes.push(...extra.meshes);
  }
  function updateLOD(eye){
    extra?.updateLOD(eye);
    for(const {detail,x,z} of close){const d=(eye.x-x)**2+(eye.z-z)**2+eye.y**2;
      detail.setEnabled(d<(detail.isEnabled()?36:25));}
  }
  return {lots,meshes,anchors,updateLOD};
}
export function skyline(scene, mat) {
  const b = new Batch(13),
    R = rng(821);
  for (let i = 0; i < 510; i++) {
    const a = tau * R(),
      r = 11.6 + R() * 6,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      w = 0.26 + R() * 0.64,
      h = R() ** 2 * 2.5 + 0.19;
    b.slab(x, -0.16, z, w, h, w * 0.84, 0x455362, (i % 3) + 1);
    b.slab(x, h - 0.16, z, w * 0.62, 0.08, w * 0.51, steel);
    if (i % 7 === 0) {
      b.slab(x, h - 0.12, z, 0.014, 0.24, 0.014, iron);
      b.slab(x, h + 0.13, z, 0.02, 0.025, 0.02, red, 6);
    }
  }
  for (let i = 0; i < 95; i++) {
    const a = (tau * i) / 95,
      r = 11.8 + R() * 0.24,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    b.slab(x, -0.155, z, 1.15, 0.24, 1.15, iron);
    b.slab(x, 0.094, z, 0.38, 0.034, 0.058, amber, 6);
  }
  return b.mesh(scene, mat.surface, "Outer districts");
}
export function car(scene, mat, i) {
  const b = new Batch(),
    l = new Batch(),
    paint = [0xe3c094, 0x758ca0, 0xad5b36, 0xc6cdd0][i % 4];
  b.slab(0, 0.013, 0, 0.114, 0.039, 0.231, paint);
  b.slab(0, 0.052, -0.014, 0.098, 0.033, 0.136, 0x13212f);
  b.slab(0, 0.085, -0.018, 0.095, 0.008, 0.097, paint);
  for (const s of [-1, 1]) {
    for (const j of [-1, 1])
      b.slab(s * 0.054, 0, j * 0.067, 0.017, 0.039, 0.043, 0x080a0b);
    b.slab(s * 0.048, 0.05, -0.034, 0.006, 0.035, 0.008, paint);
    b.slab(s * 0.037, 0.03, 0.117, 0.03, 0.018, 0.011, 0xfff6c8, 6);
    b.slab(s * 0.037, 0.03, -0.117, 0.03, 0.017, 0.006, red, 6);
    l.halo(s * 0.037, 0.044, 0.13, 0.102, 0xffe7b7);
    l.halo(s * 0.037, 0.044, -0.13, 0.083, red);
  }
  const obj = b.mesh(scene, mat.surface, "car-" + i),
    glow = l.mesh(scene, mat.light, "headlights");
  glow.parent = obj;
  return obj;
}
