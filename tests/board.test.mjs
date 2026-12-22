import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const M = fs.existsSync("src/map.mjs") ? await import("../src/map.mjs") : {};
test("legacy map migrates to an individually addressable board; URLs match trusted monitors only", () => {
  assert.ok(M.upgrade, "missing migration");
  const m = M.upgrade(JSON.parse(fs.readFileSync("layout.json")));
  assert.equal(m.tiles.length, 225);
  assert.equal(M.links(m).filter(e=>!e.manual).length, 6);
  assert.equal(M.links(m).filter(e=>e.kind==="Gateway").length,2);
  assert.equal(M.monitor(m.tiles.find((t) => t.id === "core")), "core");
  assert.equal(
    M.monitor({ monitor: "auto", url: "https://beacon.example.org/", port: 443 }),
    "beacon",
  );
  for (const url of [
    "https://beacon.example.org.example.org/",
    "https://beacon.example.org/other",
    "https://beacon.example.org:8181",
    "http://beacon.example.org",
  ])
    assert.equal(M.monitor({ monitor: "auto", url }), null);
});
const board = () => M.upgrade(JSON.parse(fs.readFileSync("layout.json")));
test("swap carries device identity, manual peers and sensor. bad or duplicate links refused", () => {
  const m = board();
  assert.ok(M.validate);
  assert.deepEqual(M.validate(m), m);
  let a = M.cell(m, 1, 1),
    b = M.cell(m, 6, 6);
  a.service = "NAS";
  a.monitor = "cpu";
  m.links.push({ a: a.id, b: "beacon", kind: "Backup" });
  let n = M.swap(m, a.id, b.id);
  assert.equal(M.cell(n, 6, 6).service, "NAS");
  assert.equal(M.monitor(M.cell(n, 6, 6)), "cpu");
  assert.equal(M.links(n).length, M.links(m).length);
  assert.equal(M.links(n).filter(e=>e.kind==="Backup").length,1);
  assert.equal(M.cell(m, 1, 1).service, "NAS");
  for (const bad of [
    { a: a.id, b: a.id },
    { a: "beacon", b: a.id },
    { a: a.id, b: "missing" },
  ])
    assert.throws(() =>
      M.validate({ ...m, links: [...m.links, { ...bad, kind: "Bad" }] }),
    );
});
test("reject untrusted imports and unknown types", () => {
  for (const bad of [
    { x: 8 },
    { port: 65536 },
    { port: 0 },
    { port: 1.1 },
    { model: "constructor" },
    { url: "javascript:alert(1)" },
    { url: "https://a:b@example.org" },
    { monitor: "foo" },
    { turn: 9 },
    { scale: 0 },
    { auto: "yes" },
    { extra: true },
  ]) {
    const m = board();
    Object.assign(m.tiles[1], bad);
    assert.throws(() => M.validate(m));
  }
});
test("road paths connect services, closed car circuits and moving signals are continuous", () => {
  const m = board();
  assert.ok(M.path);
  for (const e of M.links(m)) {
    if(e.kind==="Gateway")assert.equal(M.path(m,e).length,0,"WAN spans are not street circuits");
    else assert.ok(M.path(m,e).length>2);
  }
  const ring = M.circuit(m);
  assert.ok(ring.length > 10);
  for (const p of ring) assert.equal(p.model, "road");
  for (const f of [0, 0.1, 0.5, 0.99999, 1]) {
    let a = M.track(ring, f),
      b = M.track(ring, f + 0.00001);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.01);
  }
  for (const t of m.tiles) if (t.model === "road") t.model = "plaza";
  assert.equal(M.circuit(m).length, 0);
  assert.deepEqual(M.path(m, M.links(m)[0]), []);
});
