import sites from "../sites.json" with { type: "json" };
import models from "../models.json" with { type: "json" };
export { sites, models };
export const directions = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
export const cell = (m, x, y) => m.tiles.find((t) => t.x === x && t.y === y);
export const tile = (m, id) => m.tiles.find((t) => t.id === id);
export const address = (t) =>
  String.fromCharCode(72 + t.x) + String(t.y + 8).padStart(2, "0");
export const label = (t) => t.name || `${models[t.model].name} ${address(t)}`;
export function upgrade(v) {
  if (v?.version === 2) return validate(v);
  if (v?.version !== 1 || !Array.isArray(v.plots) || v.plots.length > 225)
    throw Error("Not a city layout.");
  const tiles = [];
  for (let x = -7; x <= 7; x++)
    for (let y = -7; y <= 7; y++) {
      const p = v.plots.find((q) => q.x === x && q.y === y),
        id = p?.bind,
        host = id && sites[id]?.[0];
      if (id && !host) throw Error("Unknown site");
      tiles.push({
        id: id || "t" + tiles.length,
        x,
        y,
        model: p ? p.model : "water",
        name: host || "",
        type: host ? "Web service" : "",
        service: host ? "HTTPS" : "",
        url: host ? "https://" + host + "/" : "",
        port: host ? 443 : null,
        monitor: host ? "auto" : "none",
        auto: !!host && id !== "core",
        turn: p?.turn ?? 0,
        scale: 1,
      });
    }
  if (
    v.plots.length !== tiles.filter((t) => t.model !== "water").length ||
    !Object.keys(sites).every((k) => tiles.some((p) => p.id === k))
  )
    throw Error("Incomplete v1 layout");
  return validate({ version: 2, tiles, links: v.links || [] });
}
export function monitor(t) {
  if (t.monitor !== "auto") return t.monitor === "none" ? null : t.monitor;
  try {
    const u = new URL(t.url);
    if (t.port && t.port !== 443) return null;
    return (
      Object.keys(sites).find((k) => u.href === `https://${sites[k][0]}/`) ||
      null
    );
  } catch {
    return null;
  }
}
export const pair = (a, b) => [a, b].sort().join(":");
export function links(m) {
  const result = m.links.map((e) => {
    const a = tile(m, e.a), b = tile(m, e.b);
    const router = t => t && !bridge(t) && (t.model === 'router' || t.type.trim().toLowerCase() === 'router');
    const bridge = t => t && ['ingress', 'egress'].includes(t.model);
    const br = bridge(a) && router(b) ? a : bridge(b) && router(a) ? b : null;
    if (!br) return { ...e, manual: true };
    const r = br === a ? b : a;
    return { ...e, gateway:br.model, a: br.model === 'ingress' ? br.id : r.id, b: br.model === 'ingress' ? r.id : br.id, manual: true };
  });
  for (const t of m.tiles)
    if (
      t.id !== "core" &&
      t.auto &&
      monitor(t) &&
      !result.some((e) => pair(e.a, e.b) === pair(t.id, "core"))
    )
      result.push({ a: t.id, b: "core", kind: "Monitor", manual: false });
  return result;
}
export function validate(m) {
  const ok = (test, msg = "Invalid layout") => {
    if (!test) throw Error(msg);
  };
  const exact = (obj, fields) =>
    ok(
      obj &&
        typeof obj === "object" &&
        Object.keys(obj).sort().join("|") ===
          fields.split(" ").sort().join("|"),
    );
  const str = (v, l) =>
    typeof v === "string" && v.length <= l && !/[\x00-\x1f\x7f]/.test(v);
  exact(m, "version tiles links");
  ok(
    m.version === 2 &&
      Array.isArray(m.tiles) &&
      m.tiles.length === 225 &&
      Array.isArray(m.links) &&
      m.links.length <= 180,
  );
  const ids = new Set(),
    places = new Set(),
    edges = new Set();
  for (const t of m.tiles) {
    exact(t, "id x y model name type service url port monitor auto turn scale");
    ok(str(t.id, 32) && /^[a-z][a-z0-9-]*$/.test(t.id) && !ids.has(t.id));
    ids.add(t.id);
    ok(
      [t.x, t.y].every((v) => Number.isInteger(v) && Math.abs(v) <= 7) &&
        !places.has(address(t)),
    );
    places.add(address(t));
    ok(
      str(t.model, 32) &&
        Object.hasOwn(models, t.model) &&
        [0, 1, 2, 3].includes(t.turn) &&
        Number.isFinite(t.scale) &&
        t.scale >= 0.45 &&
        t.scale <= 2,
      "Invalid model or dimensions",
    );
    ok(
      str(t.name, 56) &&
        str(t.type, 36) &&
        str(t.service, 56) &&
        str(t.url, 420),
      "Check field lengths",
    );
    ok(
      t.port === null ||
        (Number.isInteger(t.port) && t.port > 0 && t.port <= 65535),
      "Port must be 1–65535",
    );
    if (t.url) {
      let u;
      try {
        u = new URL(t.url);
      } catch {}
      ok(
        u &&
          /^https?:\/\//i.test(t.url) &&
          !u.username &&
          !u.password &&
          !u.search &&
          !u.hash,
        "Use HTTP(S) without credentials, query or fragment.",
      );
    }
    ok(
      [
        "auto",
        "none",
        "cpu",
        "ram",
        "rx",
        "tx",
        ...Object.keys(sites),
      ].includes(t.monitor) && typeof t.auto === "boolean",
      "Invalid monitor",
    );
  }
  ok(ids.has("core"), "Missing central tile");
  for (const e of m.links) {
    exact(e, "a b kind");
    ok(
      ids.has(e.a) && ids.has(e.b) && e.a !== e.b,
      "Choose two different tiles",
    );
    ok(str(e.kind, 40) && e.kind.trim(), "Name the connection");
    let k = pair(e.a, e.b);
    ok(!edges.has(k), "Already connected");
    edges.add(k);
  }
  return m;
}
export function swap(m, a, b) {
  let n = structuredClone(m),
    p = tile(n, a),
    q = tile(n, b);
  [p.x, q.x] = [q.x, p.x];
  [p.y, q.y] = [q.y, p.y];
  return validate(n);
}
export function neighbors(m, p) {
  return directions
    .map(([x, y]) => cell(m, p.x + x, p.y + y))
    .filter((t) => t?.model === "road" || t?.model === "trail");
}
export function path(m, e) {
  const a = tile(m, e.a),
    b = tile(m, e.b),
    queue = [[a]],
    seen = new Set([a]);
  for (const l of queue) {
    const last = l.at(-1);
    if (l.length > 1 && Math.abs(last.x - b.x) + Math.abs(last.y - b.y) === 1)
      return [...l, b];
    for (const t of neighbors(m, last))
      if (!seen.has(t)) {
        seen.add(t);
        queue.push([...l, t]);
      }
  }
  return [];
}
// Find the longest fundamental cycle, or a reversible lane for a tree-shaped road network.
export function circuit(m) {
  let best = [],
    lane = [];
  const seen = new Set();
  function visit(t, prev, seq) {
    seen.add(t);
    if (seq.length > lane.length) lane = seq;
    for (const n of neighbors(m, t)) {
      if (n === prev) continue;
      if (!seen.has(n)) visit(n, t, [...seq, n]);
      else {
        const i = seq.indexOf(n);
        if (i >= 0 && seq.length - i > best.length) best = seq.slice(i);
      }
    }
  }
  for (const t of m.tiles)
    if ((t.model === "road" || t.model === "trail") && !seen.has(t)) visit(t, null, [t]);
  return best.length
    ? best
    : lane.length > 1
      ? [...lane, ...lane.slice(1, -1).reverse()]
      : [];
}
// Quadratic corner fillets; parameter is laps, not frames.
export function track(points, lap) {
  const n = points.length,
    f = (((lap % 1) + 1) % 1) * n,
    i = Math.floor(f) % n,
    t = f - Math.floor(f),
    a = points[(i + n - 1) % n],
    b = points[i],
    c = points[(i + 1) % n];
  const curve = (k) =>
    b[k] + 0.5 * ((a[k] - b[k]) * (1 - t) ** 2 + (c[k] - b[k]) * t * t);
  const grad = (k) => (b[k] - a[k]) * (1 - t) + (c[k] - b[k]) * t;
  return {
    x: curve("x"),
    y: curve("y"),
    angle: Math.atan2(grad("x"), grad("y")),
  };
}
