import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
export const tau = 2 * Math.PI;
export function rng(n) {
  return () => (n = (Math.imul(n, 1664525) + 0x3c6ef35f) >>> 0) / 4294967296;
}
const rgb = new Map();
function ink(c) {
  if (!rgb.has(c))
    rgb.set(c, [
      ((c >> 16) & 255) / 255,
      ((c >> 8) & 255) / 255,
      (c & 255) / 255,
    ]);
  return rgb.get(c);
}
// Each static lot is a single batch. Color.w is the material channel for the fragment shader.
export class Batch {
  constructor(seed = 0) {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
    this.u = [];
    this.seed = seed;
    this.rand = rng(seed + 51);
  }
  face(a, b, c, d, n, col, k = 0, w = 1, h = 1) {
    const j = this.p.length / 3;
    const rgb = ink(col);
    const o = k > 0 && k < 4 ? this.rand() * 15 : 0;
    for (const xyz of [a, b, c, d]) {
      this.p.push(...xyz);
      this.n.push(...n);
      this.c.push(...rgb, k);
    }
    this.u.push(o, 0, w + o, 0, w + o, h, o, h);
    this.i.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  slab(x, y, z, w, h, l, col, k = 0, roof = 0x3e4c55) {
    const a = x - w / 2,
      b = x + w / 2,
      c = z - l / 2,
      d = z + l / 2,
      t = y + h;
    this.face(
      [a, y, c],
      [b, y, c],
      [b, t, c],
      [a, t, c],
      [0, 0, -1],
      col,
      k,
      w,
      h,
    );
    this.face(
      [a, y, d],
      [b, y, d],
      [b, t, d],
      [a, t, d],
      [0, 0, 1],
      col,
      k,
      w,
      h,
    );
    this.face(
      [a, y, c],
      [a, y, d],
      [a, t, d],
      [a, t, c],
      [-1, 0, 0],
      col,
      k,
      l,
      h,
    );
    this.face(
      [b, y, c],
      [b, y, d],
      [b, t, d],
      [b, t, c],
      [1, 0, 0],
      col,
      k,
      l,
      h,
    );
    this.top(
      x,
      t,
      z,
      w,
      l,
      k > 0 && k < 4 ? roof : col,
      k > 0 && k < 4 ? 4 : k,
    );
  }
  top(x, y, z, w, l, col, k = 0) {
    const a = x - w / 2,
      b = x + w / 2,
      c = z - l / 2,
      d = z + l / 2;
    this.face(
      [a, y, c],
      [b, y, c],
      [b, y, d],
      [a, y, d],
      [0, 1, 0],
      col,
      k,
      w,
      l,
    );
  }
  tube(x, y, z, r, h, col, k = 0, R = r, count = 16) {
    for (let i = 0; i < count; i++) {
      const v = (i * tau) / count,
        u = ((i + 1) * tau) / count,
        s = Math.sin(v),
        c = Math.cos(v),
        S = Math.sin(u),
        C = Math.cos(u);
      const a = [x + r * c, y, z + r * s],
        b = [x + r * C, y, z + r * S],
        d = [x + R * c, y + h, z + R * s],
        e = [x + R * C, y + h, z + R * S];
      this.face(a, b, e, d, [c, (r - R) / h, s], col, k, (tau * r) / count, h);
      if (R > 0)
        this.face(
          d,
          e,
          [x, y + h, z],
          [x, y + h, z],
          [0, 1, 0],
          col,
          k === 6 ? 6 : 0,
        );
    }
  }
  beam(a, b, r, col, k = 0) {
    let [x, y, z] = b.map((v, i) => v - a[i]);
    const l = Math.hypot(x, z) || 1;
    const dx = ((z || (!x ? 1 : 0)) * r) / l,
      dz = (-x * r) / l;
    for (const [u, v, w] of [
      [dx, 0, dz],
      [0, r, 0],
      [r, 0, 0],
    ]) {
      const off = (p, s) => [p[0] + s * u, p[1] + s * v, p[2] + s * w];
      this.face(
        off(a, -1),
        off(a, 1),
        off(b, 1),
        off(b, -1),
        [0.4, 0.7, 0.4],
        col,
        k,
      );
    }
  }
  halo(x, y, z, r, color, l = r, channel=9) {
    const j = this.p.length / 3;
    for (let i = 0; i < 4; i++) {
      this.p.push(x, y, z);
      this.n.push(r, l, 0);
      this.c.push(...ink(color), channel);
    }
    this.u.push(-1, -1, 1, -1, 1, 1, -1, 1);
    this.i.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  mesh(scene, material, name) {
    const m = new Mesh(name, scene),
      v = new VertexData();
    v.positions = this.p;
    v.indices = this.i;
    v.normals = this.n;
    v.uvs = this.u;
    v.colors = this.c;
    v.applyToMesh(m);
    m.material = material;
    m.isPickable = false;
    m.hasVertexAlpha = false;
    return m;
  }
}
