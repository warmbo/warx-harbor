import { chromium } from "playwright-core";
import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const mode = process.argv[2] || "local",
  live = mode === "live",
  offline = mode === "offline";
const path = "proof/seasons/tour-" + mode;
fs.mkdirSync("proof/seasons", { recursive: true });
const server = http.createServer((req, res) => {
  let x = req.url.split("?")[0],
    p =
      x === "/admin/"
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
    : `http://127.0.0.1:${server.address().port}/admin/`;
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
  const provider=mode==='weather';
  if(!offline){
   await page.route('**/admin/library.json',r=>r.fulfill({json:{version:1,at:Date.now()/1000,entries:[{name:'QA Studio',url:'https://example.org/',group:'Projects',note:'Test entry'}]}}));
   await page.route('**/admin/reports.json',r=>r.fulfill({json:{version:1,source:'harbor.patrol.v1',firewall:{at:Math.floor(Date.now()/1000)-60,inbound:2.6,outbound:0},host:{at:Math.floor(Date.now()/1000),cpu:14,ram:32,uptime:8800}}}));
  }
  await page.goto(url);
  await page.waitForFunction(() => window.harbor?.scene?.getFrameId() > 5);
  await page.evaluate(() => document.fonts.ready);

  const env=()=>page.evaluate(()=>harbor.env), ready=()=>page.waitForFunction(()=>harbor.scene.isReady());
  const perf=async()=>page.evaluate(async()=>{const t=performance.now(),f=harbor.scene.getFrameId();await new Promise(r=>setTimeout(r,1050));return {fps:Math.round((harbor.scene.getFrameId()-f)*1000/(performance.now()-t)),triangles:harbor.scene.getActiveIndices()/3,meshes:harbor.scene.meshes.length}});
  await page.waitForSelector('#liveChip:not([hidden])',{timeout:14000});await snap('chip');
  if(!offline){await click('#traffic');assert.equal(await page.locator('[role=tab][data-section="host"]').count(),0);assert.ok(!(await show()).includes('hosting system'));await page.click('[role=tab][data-section="air"]');await click('[data-id="A-01"]');assert.ok(!(await show()).includes('packets'));await click('#close');}
  await click('#world');await click('.climate-meadow');await ready();await wait(200);assert.equal((await env()).theme,'meadow');await snap('settings');
  await page.click('[role=tab][data-section="world-3"]');for(const k of ['backgroundCity','backgroundLand','patrols','stats'])await click('#climate-'+k);
  await wait(100);assert.ok(await page.evaluate(()=>!harbor.scene.meshes.some(m=>['distant city','distant land','neighbor silhouettes'].includes(m.name))&&harbor.actors.filter(a=>a.kind==='air').every(a=>!a.obj.isEnabled())));
  await page.click('[role=tab][data-section="world-1"]');await page.selectOption('#climate-timeMode','cycle');const h=(await env()).hour;await wait(170);assert.ok((await env()).hour!==h);await page.selectOption('#climate-timeMode','realtime');await wait(120);assert.equal(Math.floor((await env()).hour),await page.evaluate(()=>new Date().getHours()));await page.selectOption('#climate-timeMode','manual');
  await page.click('[role=tab][data-section="world-3"]');await page.selectOption('#climate-quality','eco');await wait(160);assert.ok(await page.evaluate(()=>harbor.engine.getRenderWidth()<document.querySelector('#city').clientWidth));await page.selectOption('#climate-quality','auto');
  await page.click('[role=tab][data-section="world-2"]');await page.selectOption('#climate-weather','rain');await wait(120);assert.equal((await env()).weather,'rain');await snap('rain');await page.fill('#climate-zip','abc');await click('[data-action=follow]');assert.match(await show(),/five-digit/);
  if(provider){await page.fill('#climate-zip','10001');await click('[data-action=follow]');await page.waitForFunction(()=>document.querySelector('.climate-status')?.textContent.includes('Live weather'),null,{timeout:18500});console.log('Live provider response:',await page.textContent('.climate-status'));await click('[data-action=stop]')}
  await page.click('[role=tab][data-section="world-0"]');await click('.climate-harbor');await page.click('[role=tab][data-section="world-2"]');await page.selectOption('#climate-weather','clear');await click('#close');await ready();await click('#network');await click('[data-id=core]');await click('[data-action=walk]');await page.waitForSelector('.walk-prompt:visible');await snap('door');
  assert.equal(await page.evaluate(()=>harbor.scene.activeCamera===harbor.walk.camera),true);const door=await page.textContent('.walk-prompt-url');assert.equal(new URL(door).hostname,'example.org');
  await page.evaluate(()=>{window.__opened=[];window.open=(...a)=>window.__opened.push(a)});await page.keyboard.press('f');assert.deepEqual(await page.evaluate(()=>window.__opened),[[door,'_blank','noopener,noreferrer']]);
  const pos=()=>page.evaluate(()=>harbor.walk.position.asArray());const p=await pos();await page.keyboard.down('s');await wait(400);await page.keyboard.up('s');const p2=await pos();assert.ok(Math.hypot(p2[0]-p[0],p2[2]-p[2])>.08);await page.keyboard.press('Space');await wait(120);assert.ok((await pos())[1]>p[1]);await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>harbor.scene.activeCamera===harbor.cam),true);
  await click('#world');await click('.climate-meadow');await click('#close');await ready();await wait(620);await snap('meadow');console.log('Meadow',await perf());assert.equal((await env()).theme,'meadow');await click('#walk');await wait(400);await snap('street');await page.waitForFunction(()=>document.pointerLockElement?.id==='city');assert.ok(await page.isVisible('.walk-release'));await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.pointerLockElement&&!harbor.walk.active);
  await click('#edit');await click('#plan');await wait(780);await page.click('[role=tab][data-section="builder"]');await click('#openGallery');assert.equal(await page.locator('[data-builder-model]').count(),41);for(const m of ['home','port','bay','router','ingress','egress'])assert.equal(await page.locator(`[data-builder-model=${m}]`).count(),1);await page.waitForFunction(()=>document.querySelectorAll('.builder-model img').length===41&&[...document.querySelectorAll('.builder-model img')].every(i=>i.complete&&i.naturalWidth===128));assert.ok(await page.evaluate(()=>new Set([...document.querySelectorAll('.builder-model img')].map(i=>i.src)).size>15));await page.locator('[data-builder-model=fort]').scrollIntoViewIfNeeded();await snap('gallery');await click('[data-builder-model=fort]');await click('[data-builder-tool=rectangle]');await snap('brush');
  const mapPt=async(x,y)=>page.evaluate(([x,y])=>{const p=harbor.marker({x,y}),r=document.querySelector('#city').getBoundingClientRect();return [p.x+r.left,p.y+r.top]},[x,y]);const board=()=>page.evaluate(()=>harbor.map);const before=await board();
  await page.mouse.click(...await mapPt(-6,-6));await page.mouse.move(...await mapPt(-5,-5));await wait(150);assert.match(await page.innerText('.builder-preview'),/4 changes/);await page.mouse.click(...await mapPt(-5,-5));const after=await board();assert.equal(after.tiles.filter(t=>t.model==='fort').length-before.tiles.filter(t=>t.model==='fort').length,4);await click('#undo');assert.deepEqual(await board(),before);
  await click('[data-tool=select]');await page.click('[role=tab][data-section="more"]');await page.mouse.click(...await mapPt(-6,-6));await click('.privateShelf summary');
  if(offline){await page.locator('.shelfBody').filter({hasText:'available online'}).waitFor({state:'visible'});assert.match(await page.innerText('.shelfBody'),/available online/)}else{await page.fill('#libSearch','studio');await click('[data-entry]');await click('#placeProject');assert.ok((await board()).tiles.some(t=>t.name==='QA Studio'&&t.url==='https://example.org/'&&t.monitor==='none'));await click('#undo');assert.deepEqual(await board(),before)}
  await page.setViewportSize({width:390,height:844});await page.click('[role=tab][data-section="builder"]');await page.locator('.builder-preview').waitFor({state:'visible'});await page.locator('.builder-preview').scrollIntoViewIfNeeded();await snap('mobile-builder');console.log('mobile builder width',await page.evaluate(()=>[document.querySelector('aside').clientWidth,document.querySelector('aside').scrollWidth]));await page.tap('#close');await page.tap('#world');await snap('mobile-world');await page.tap('#close');await page.tap('#walk');await snap('mobile-walk');await page.tap('.walk-exit');
  assert.ok(!requests.some(v=>v.includes('example.org')));assert.deepEqual(errors,[]);if(offline)assert.deepEqual(requests,[]);console.log('PASS seasons',mode, browser.version());
} finally {await browser.close();server.close()}