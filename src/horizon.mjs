import { Batch, rng, tau } from './mesh.mjs';

// Only geometric tile fields are consumed; city names, IDs and device metadata are ignored.
export function neighborShapes(cities = []) {
  const output = [];
  for (const city of (Array.isArray(cities) ? cities : []).slice(0, 8)) {
    const tiles = Array.isArray(city?.board?.tiles) ? city.board.tiles : [];
    const group = [];
    for (const tile of tiles.slice(0, 256)) {
      if (!Number.isFinite(tile?.x) || !Number.isFinite(tile?.y)) continue;
      if (Math.abs(tile.x) > 100 || Math.abs(tile.y) > 100) continue;
      const model = typeof tile.model === 'string' ? tile.model : '';
      if (['water', 'road', 'plaza', 'woods', 'park', 'field', 'trail', 'pond', 'pool', 'bush', 'meadow', 'orchard', 'pine', 'bloom'].includes(model)) continue;
      const height = /spire|tower|fin|hub|radio/.test(model) ? 1.1 : /block|loft|vault/.test(model) ? .75 : .4;
      group.push({x: tile.x, y: tile.y, height});
    }
    output.push(group);
  }
  return output;
}

// Returns owned meshes only. Caller disposes these on a settings rebuild.
export function horizon(scene, mat, cities = [], env = {}) {
  const meshes = [], city = new Batch(820), land = new Batch(821);
  const R = rng(821);
  if (env.backgroundCity) {
    // Low far-shore ring so the distant skyline stands on land, not open water.
    for (let i = 0; i < 72; i++) {
      const a = tau*i/72, r = 21.8;
      city.slab(Math.cos(a)*r, -.26, Math.sin(a)*r, 7.6, .30 + R()*.06, 7.6, env.theme === 'meadow' ? 0x91a989 : 0x647a7d, 0);
    }
    for (let i = 0; i < 180; i++) {
      const a = tau * R(), r = 19.2 + R() * 4.8, w = .3 + R() * .55;
      city.slab(Math.cos(a)*r, -.16, Math.sin(a)*r, w, .18 + R()**2 * 1.4, w, 0x71828b, 0);
    }
  }
  if (env.backgroundLand) {
    for (let i = 0; i < 48; i++) {
      const a = tau*i/48, r = 27 + R()*3;
      land.slab(Math.cos(a)*r, -.22, Math.sin(a)*r, 4, .18 + R()*.38, 4, env.theme === 'meadow' ? 0x91a989 : 0x647a7d, 0);
    }
  }
  for (const [batch, name] of [[city,'distant city'], [land,'distant land']]) {
    if (batch.p.length) meshes.push(batch.mesh(scene, mat.surface, name));
  }
  return meshes;
}
