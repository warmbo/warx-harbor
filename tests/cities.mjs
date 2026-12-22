import { chromium } from "playwright-core";
import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const mode = process.argv[2] || "local",
  live = mode === "live",
  offline = mode === "offline";
const path = "proof/atlas-" + mode;
fs.mkdirSync("proof", { recursive: true });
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
assert.ok(!live, "No production editor automation");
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
  const name=()=>page.textContent('#cityName'),getMap=()=>page.evaluate(()=>harbor.map),status=()=>page.getAttribute('#status','data-state');
  const ready=()=>page.waitForFunction(()=>window.harbor?.scene?.getFrameId()>6&&!document.querySelector('#atlas').open);
  const enter=async(id)=>{await click('#cities');await click(`[data-visit="${id}"]`);await ready()};
  assert.equal(await page.locator('#cities').count(),1,'Missing city picker');
  assert.equal(await name(),'Example Harbor');assert.equal(await page.textContent('#cityScope'),'example.org');
  const original=await getMap();await snap('harbor');
  await click('#cities');await snap('picker');
  // The shipped atlas is one generic example city; further maps come from the presets.
  assert.equal(await page.locator('[data-visit]').count(),1);
  await click('#newCity');await page.fill('#placeName','West Bank');await page.selectOption('#placeKind','subnet');await page.fill('#placeScope','198.51.100.1/24');await click('#saveCity');assert.ok((await page.textContent('#cityError')).length>1);
  await page.fill('#placeScope','198.51.100.0/24');await page.selectOption('#placePreset','blank');await click('#saveCity');await ready();assert.equal(await name(),'West Bank');assert.equal((await getMap()).tiles.filter(t=>t.model!=='water').length,1);assert.equal(await status(),'Local');
  await click('#edit');await page.fill('#form [name=name]','West test');await click('#apply');await click('#close');await page.reload();await ready();assert.equal(await name(),'West Bank');assert.equal((await getMap()).tiles.find(t=>t.id==='core').name,'West test');
  await click('#cities');await click('[data-modify^=local-]');await page.selectOption('#placeKind','domain');await page.fill('#placeScope','labs.example.org');await page.fill('#placeName','West Lab');await click('#saveCity');await ready();assert.equal(await name(),'West Lab');assert.equal(await page.textContent('#cityScope'),'labs.example.org');
  await click('#cities');const download=page.waitForEvent('download');await click('#exportAtlas');const file=await (await download).path();const exported=JSON.parse(fs.readFileSync(file));assert.equal(exported.cities.length,2);await click('[data-modify^=local-]');await click('#removeCity');await click('#confirmRemove');await ready();assert.deepEqual(await getMap(),original);
  await click('#cities');await page.setInputFiles('#atlasFile',file);await click('#confirmImport');await ready();assert.equal(await name(),'West Lab');assert.equal((await getMap()).tiles.find(t=>t.id==='core').name,'West test');
  // River-valley preset on a local subnet scope: no shared readings, its own road grid.
  await click('#cities');await click('#newCity');await page.fill('#placeName','The Narrows');await page.selectOption('#placeKind','subnet');await page.fill('#placeScope','192.0.2.0/24');await page.selectOption('#placePreset','narrows');await click('#saveCity');await ready();await wait(600);
  assert.equal(await name(),'The Narrows');assert.equal(await status(),'Local');assert.equal(await page.locator('.metric:visible').count(),0);
  const narrows=await getMap();assert.notDeepEqual(narrows,original);assert.ok(narrows.tiles.filter(t=>t.model==='road').length>20);await snap('narrows');
  await click('#traffic');await page.click('[role=tab][data-section="cars"]');await click('[data-id="C-01"]');assert.ok(!(await show()).includes('Shared host'));await click('#close');
  await click('#edit');await page.fill('#form [name=name]','Bridge 17');await click('#apply');await click('#close');await enter('harbor');assert.deepEqual(await getMap(),original);
  const localId=await page.evaluate(()=>JSON.parse(localStorage.getItem('warx.harbor.atlas.v3')).cities.find(c=>c.name==='The Narrows').id);
  await enter(localId);await click('#edit');assert.equal(await page.inputValue('#form [name=name]'),'Bridge 17');await click('#undo');assert.deepEqual(await getMap(),narrows);await click('#close');
  await page.setViewportSize({width:390,height:844});await page.tap('#cities');await snap('cities-phone');await page.tap(`[data-visit="${localId}"]`);await ready();await wait(550);await snap('narrows-phone');assert.equal(await name(),'The Narrows');await page.tap('#nextCity');await ready();assert.equal(await name(),'Example Harbor');
  await enter('harbor');await page.keyboard.press(']');await ready();assert.equal(await name(),'West Lab');await page.keyboard.press(']');await ready();assert.equal(await name(),'The Narrows');await page.keyboard.press('[');await ready();assert.equal(await name(),'West Lab');await page.keyboard.press('[');await ready();assert.deepEqual(await getMap(),original);
  assert.ok(!requests.some(s=>s.includes('example.org')||s.includes('198.51.100')));assert.ok(await page.locator('#wordmark').isVisible());
  assert.deepEqual(errors, []);
  if (offline) assert.deepEqual(requests, []);
  console.log("PASS", mode, browser.version());
} finally {
  await browser.close();
  server.close();
}