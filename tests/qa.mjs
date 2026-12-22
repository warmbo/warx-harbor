import { chromium } from "playwright-core";
import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const mode = process.argv[2] || "local",
  live = mode === "live",
  offline = mode === "offline";
const path = "proof/access/owner-" + mode;
fs.mkdirSync("proof/access", { recursive: true });
const server = http.createServer((req, res) => {
  let x = req.url.split("?")[0],
    p =
      x === "/"
        ? "private/admin/index.html"
        : x === "/admin/editor.js" ? "private/admin/editor.js"
        : x === "/admin/reports.json" ? "tests/report.json"
        : x === "/pulse.json"
          ? "proof/sample.json"
          : "dist" + x;
  if (x.includes("..") || !fs.existsSync(p) || !fs.statSync(p).isFile()) {
    res.writeHead(x === "/pulse.json" ? 204 : 404);
    res.end();
    return;
  }
  res.setHeader(
    "Content-Type",
    {
      html: "text/html",
      js: "text/javascript",
      css: "text/css",
      woff2: "font/woff2",
      json: "application/json",
    }[p.split(".").pop()] || "application/octet-stream",
  );
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self' https://api.open-meteo.com https://api.zippopotam.us",
  );
  res.end(fs.readFileSync(p));
});
if (!live && !offline)
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
assert.ok(!live,"Use tests/viewer.mjs live for the public route; do not pass credentials here");
const url = live
  ? "https://warx.org/"
  : offline
    ? pathToFileURL("release/Warx-Harbor.html").href
    : `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--mute-audio", "--enable-webgl"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  });
  page.setDefaultTimeout(7500);
  const errors = [],
    requests = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(String(e.stack).slice(0, 600));
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text().slice(0, 160));
      console.log(errors.at(-1));
    }
  });
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  if (offline) await page.context().setOffline(true);
  const snap = async (n) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: path + "-" + n + ".jpg", quality: 94 });
  };
  const click = (s) => page.locator(s).first().click(),
    show = async () => await page.innerText("aside");
  const wait = async (ms = 550) => page.waitForTimeout(ms);
  await page.goto(url);
  await page.waitForFunction(() => window.harbor?.scene?.getFrameId() > 5);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector("#load",{state:"hidden"});
  await snap("home");
  assert.ok(await page.locator("#load").isHidden());
  const change = await page.evaluate(() => harbor.cam.alpha);
  await page.mouse.move(320, 425);
  await page.mouse.down();
  await page.mouse.move(500, 480, { steps: 14 });
  await page.mouse.up();
  await wait(400);
  assert.ok(
    Math.abs((await page.evaluate(() => harbor.cam.alpha)) - change) > 1,
  );
  await click("#home");
  await wait(730);
  await click("#spin");
  await wait(2200);
  assert.ok(await page.evaluate(() => harbor.spin));
  await click("#spin");
  await click("#home");
  await wait(640);
  await click("#plus");
  await wait(510);
  await snap("close");
  await click("#home");
  await wait(750);

  assert.equal(await page.evaluate(() => harbor.version), "8.32.0");
  assert.ok(
    await page.evaluate(() =>
      harbor.scene.meshes.every((m) =>
        m.getWorldMatrix().asArray().every(Number.isFinite),
      ),
    ),
  );
  console.log(
    await page.evaluate(() => [
      harbor.scene.meshes.length,
      harbor.scene.getActiveIndices() / 3,
      harbor.actors.length,
      harbor.engine.getRenderWidth(),
      harbor.engine.getRenderHeight(),
    ]),
  );

  const drawId = async (id) => {
    const p = await page.evaluate((id) => {
      const a = harbor.actors.find((a) => a.id === id);
      const r = document.querySelector("#city").getBoundingClientRect();
      return [a.screen.x + r.left, a.screen.y + r.top];
    }, id);
    await page.mouse.click(...p);
  };
  const canvasPt = async (id) =>
    page.evaluate((id) => {
      const t = harbor.map.tiles.find((t) => t.id === id),
        a = harbor.marker(t),
        r = document.querySelector("#city").getBoundingClientRect();
      return [a.x + r.left, a.y + r.top];
    }, id);
  const t = await page.evaluate(() => [
    harbor.cam.alpha,
    harbor.actors.map((a) => a.d),
  ]);
  await wait(350);
  assert.ok(
    await page.evaluate(
      (d) => harbor.actors.every((a, i) => a.d !== d[i]),
      t[1],
    ),
  );
  await click("#pause");
  await wait(150);
  const frozen = await page.evaluate(() => harbor.actors.map((a) => a.d));
  await wait(160);
  assert.deepEqual(
    await page.evaluate(() => harbor.actors.map((a) => a.d)),
    frozen,
  );
  await click("#tags");
  await click("#top");
  await wait(850);
  await snap("plan");
  // Far port approaches reach 24 units; widen the plan view so every actor is on canvas.
  await click("#minus");
  await wait(900);
  const ids = await page.evaluate(() => harbor.actors.map((a) => a.id));
  for (const id of ids) {
    await page.waitForFunction(
      () => document.querySelector("#city").clientWidth === 1440,
    );
    await wait(75);
    await drawId(id);
    assert.ok(
      (await show()).includes(id),
      "missed " + id + ": " + (await show()).slice(0, 150),
    );
    if (id === "P-01" || id === "C-01") await snap(id);
    await click("#close");
  }
  await click("#home");
  await wait(710);
  await click("#tags");
  await click("#pause");
  await click("#right");
  await snap("turn");
  for (let i = 0; i < 7; i++) await click("#right");
  await wait(850);
  assert.ok(
    Math.abs(
      (await page.evaluate(() => harbor.cam.alpha)) - t[0] - Math.PI * 2,
    ) < 0.01,
  );
  await click("#edit");
  await snap("editor");
  assert.ok(await page.isVisible("#form"), "missing per tile editor");

  const tileById = (id) =>
    page.evaluate((id) => harbor.map.tiles.find((t) => t.id === id), id);
  const mapClick = async (id) => {
    const [x, y] = await canvasPt(id);
    await page.mouse.click(x, y);
  };
  await click("#top");
  await wait(700);
  await mapClick("core");
  assert.equal(await page.evaluate(() => harbor.selected), "core");
  const testId = await page.evaluate(
    () => harbor.map.tiles.find((t) => t.x === -1 && t.y === 1).id,
  );
  await mapClick(testId);
  assert.equal(await page.evaluate(() => harbor.selected), testId);
  const form = async (s, v) => page.fill("#form [name=" + s + "]", v),
    select = async (s, v) => page.selectOption("#form [name=" + s + "]", v);
  await form("name", "Harbor test <NE>");
  await form("url", "https://media.example.org/");
  await form("port", "8443");
  await form("service", "Archive");
  await form("type", "NAS");
  await select("monitor", "ram");
  await select("model", "loft");
  await select("turn", "2");
  await form("scale", "1.25");
  await click("#apply");
  const expected = await tileById(testId);
  assert.equal(expected.name, "Harbor test <NE>");
  assert.equal(expected.monitor, "ram");
  assert.equal(expected.port, 8443);
  assert.equal(expected.type, "NAS");
  assert.equal(expected.service, "Archive");
  assert.equal(expected.url, "https://media.example.org/");
  assert.equal(expected.scale, 1.25);
  assert.equal(expected.turn, 2);
  assert.equal(expected.model, "loft");
  await page.click('[role=tab][data-section="links"]');
  await page.selectOption("#peer", "archive");
  await page.fill("#kind", "Storage");
  await click("#link");
  assert.ok(
    await page.evaluate(() =>
      harbor.edges.some((e) => e.manual && e.kind === "Storage"),
    ),
  );
  await snap("link");
  await page.click('[role=tab][data-section="builder"]');
  await click("[data-tool=move]");
  await mapClick("core");
  assert.equal((await tileById(testId)).x, 0);
  assert.equal((await tileById("core")).x, -1);
  await click("#undo");
  assert.equal((await tileById(testId)).x, -1);
  await click("#redo");
  assert.equal((await tileById(testId)).x, 0);
  await click("#undo");
  await click("[data-tool=road]");
  const empty = await page.evaluate(
    () => harbor.map.tiles.find((t) => t.x === 3 && t.y === 1).id,
  );
  await mapClick(empty);
  assert.equal((await tileById(empty)).model, "road");
  await click("[data-tool=select]");
  const download = page.waitForEvent("download");
  await page.click('[role=tab][data-section="more"]');
  await click("#export");
  const file = await (await download).path();
  const exported = JSON.parse(fs.readFileSync(file));
  assert.deepEqual(exported, await page.evaluate(() => harbor.map));
  await page.reload();
  await page.waitForFunction(() => window.harbor?.scene.getFrameId() > 5);
  assert.deepEqual(await page.evaluate(() => harbor.map), exported);
  await click("#edit");
  await page.click('[role=tab][data-section="more"]');
  await click("#reset");
  assert.equal((await tileById(testId)).name, "");
  await page.setInputFiles("#file", file);
  await page.waitForFunction(() => harbor.map.links.length === 5);
  assert.deepEqual(await page.evaluate(() => harbor.map), exported);
  await page.setInputFiles("#file", {
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await wait(120);
  assert.deepEqual(await page.evaluate(() => harbor.map), exported);
  await click("#close");
  await click("#traffic");
  await page.click('[role=tab][data-section="pulses"]');
  const pulse=await page.evaluate(()=>harbor.actors.find(a=>a.edge?.kind==='Storage').id);
  await click(`[data-action=actor][data-id="${pulse}"]`);
  assert.ok((await show()).includes("Storage"));
  await click("#close");
  await click("#network");
  await page.fill("#search", "Archive");
  await click('[data-action=tile][data-id="' + testId + '"]');
  assert.ok((await show()).includes("8443"));
  await click("[data-action=edit]");
  await page.click('[role=tab][data-section="links"]');
  await click("[data-action=unlink]");
  assert.equal(await page.evaluate(() => harbor.map.links.length), 4);
  await page.click('[role=tab][data-section="more"]');
  await click("#reset");
  await click("#close");
  await page.reload();
  await page.waitForFunction(() => window.harbor?.scene.getFrameId() > 5);
  await wait(300);
  const fps = await page.evaluate(async () => {
    let t = performance.now(),
      f = harbor.scene.getFrameId();
    await new Promise((r) => setTimeout(r, 1500));
    return Math.round(
      ((harbor.scene.getFrameId() - f) * 1000) / (performance.now() - t),
    );
  });
  console.log("render callbacks/s", fps);
  await page.setViewportSize({ width: 1366, height: 768 });
  await snap("laptop");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  await page.tap("#network");
  await page.tap("[data-action=tile][data-id=archive]");
  await page.tap("[data-action=edit]");
  await snap("mobile-editor");
  assert.ok(
    await page.evaluate(
      () =>
        document.querySelector("#apply").getBoundingClientRect().top >
        document.querySelector("#form [name=port]").getBoundingClientRect()
          .bottom,
    ),
    "editor buttons overlap inputs",
  );
  await form("name", "Touch test");
  await page.tap("#apply");
  assert.equal((await tileById("archive")).name, "Touch test");
  await page.tap("#close");
  await page.tap("#traffic");
  await page.click('[role=tab][data-section="air"]');
  await page.tap('[data-action=actor][data-id="A-01"]');
  assert.match(await show(), /Watch airship/);
  await page.tap('[data-action=traffic]');
  await page.click('[role=tab][data-section="cars"]');
  await page.tap('[data-action=actor][data-id="C-01"]');
  assert.ok((await show()).includes("C-01"));
  await page.tap("#close");
  for (const width of [320, 360, 410, 640, 768, 960, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await wait(100);
    const issues = await page.evaluate(() =>
      [...document.querySelectorAll("body,header,footer,.metric,#motion,#cam")]
        .filter(
          (b) =>
            b.offsetWidth &&
            (b.scrollWidth > b.clientWidth + 2 ||
              b.getBoundingClientRect().right > innerWidth + 1),
        )
        .map((b) => [b.id || b.dataset.key, b.clientWidth, b.scrollWidth]),
    );
    assert.deepEqual(
      issues,
      [],
      "layout " + width + " " + JSON.stringify(issues),
    );
  }
  assert.ok(!requests.some((s) => s.includes("example.org")));
  if (live)
    assert.equal(await page.getAttribute("#status", "data-state"), "Live");
  assert.deepEqual(errors, []);
  if (offline) assert.deepEqual(requests, []);
  console.log("PASS", mode, browser.version());
} finally {
  await browser.close();
  server.close();
}