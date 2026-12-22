import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const m = existsSync("src/data.mjs") ? await import("../src/data.mjs") : {};
test("never show stale, malformed or future data as live", () => {
  const r = {
    version: 1,
    history: [
      {
        at: 100,
        cpu: 0,
        ram: 10,
        rx: 2,
        tx: null,
        nodes: { core: { state: "ok", ms: 18 } },
      },
    ],
  };
  assert.ok(m.classify);
  assert.equal(m.classify(r, 135), "Live");
  assert.equal(m.classify(r, 191), "Stale");
  assert.equal(m.classify(r, 40), "Unknown");
  assert.equal(m.classify({}, 135), "Unknown");
  r.history[0].ram = 400;
  assert.equal(m.classify(r, 135), "Unknown");
});
