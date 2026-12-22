import { chromium } from "playwright-core";
import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const mode = process.argv[2] || "local",
  live = mode === "live",
  offline = mode === "offline";
const path = "proof/access/" + mode;
fs.mkdirSync("proof/access", { recursive: true });
const server = http.createServer((req, res) => {
  let x = req.url.split("?")[0],
    p =
      x === "/"
        ? "dist/index.html"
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
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'",
  );
  res.end(fs.readFileSync(p));
});
if (!live && !offline)
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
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

  // A local draft must never influence the public viewer or expose a way to change it.
  await page.addInitScript(()=>{localStorage.setItem('warx.harbor.v2','old-draft-sentinel')});
  if(!live&&!offline){
    // Explicit test fixture: exercise a failure, an unknown check and recovery.
    const keys=Object.keys(JSON.parse(fs.readFileSync('sites.json'))), now=Math.floor(Date.now()/1000);
    const history=Array.from({length:36},(_,i)=>({at:now-30*(35-i),cpu:0,ram:20,rx:12,tx:3,nodes:Object.fromEntries(keys.map(k=>[k,k==='core'&&i===12?{state:'error',ms:null}:k==='core'&&i===16?{state:'unknown',ms:null}:{state:'ok',ms:10+i}]))}));
    await page.route('**/pulse.json',r=>r.fulfill({json:{version:1,history}}));
  }
  await page.goto(url);await page.locator('#load').waitFor({state:'hidden'});
  await page.waitForSelector('#pins .pin');await snap('viewer');
  const noEditor=async()=>{assert.equal(await page.locator('#edit,#file,#form,[data-action=edit],[data-action=unlink],[data-tool]').count(),0);assert.equal(await page.evaluate(()=>typeof window.harbor),'undefined');assert.equal(await page.evaluate(()=>localStorage.getItem('warx.harbor.v2')),'old-draft-sentinel')};
  await noEditor();await click('#network');await click('[data-action=tile][data-id=bark]');await page.keyboard.press('F2');await noEditor();assert.match(await show(),/bark/);await click('#close');await click('#traffic');await page.click('[role=tab][data-section="cars"]');await click('[data-id="C-01"]');assert.match(await show(),/C-01/);await click('#close');
  await page.setViewportSize({width:390,height:844});await page.tap('#network');await page.tap('[data-action=tile][data-id=core]');await noEditor();await page.tap('#close');await snap('mobile');
  if(!offline){
    await page.waitForSelector('#status[data-state=Live]');await page.tap('#network');await page.tap('[data-action=history]');
    assert.equal(await page.locator('.check-line').count(),7);const core=page.locator('.check-line[data-id=core]');
    const count=await core.locator('[data-result]').count();assert.ok(count>=2 && count<=36);
    if(!live){assert.match(await core.innerText(),/34 passed · 1 failed · 1 unknown/);assert.match(await show(),/Failed → Passed/i)}
    await snap('history-phone');await core.tap();assert.match(await show(),/Median \/ p95/i);assert.equal(await page.locator('.check-strip i').count(),count);
    await page.click('[data-action=history]');await page.setViewportSize({width:1440,height:900});await snap('history');
    await page.click('[data-action=network]');await page.click('#close');await page.click('#nextCity');await page.click('#network');
    assert.equal(await page.locator('[data-action=history],.check-strip').count(),0);
    assert.equal(await page.textContent('#cityName'),'The Narrows');
    assert.equal(await page.getAttribute('#status','data-state'),'Example');
    await page.click('#close');await page.click('#nextCity');
    assert.equal(await page.textContent('#cityName'),'Signal Harbor');
    await page.waitForSelector('#status[data-state=Live]');await noEditor();
  }
  assert.ok(requests.every(s=>!new URL(s).pathname.startsWith('/admin')));assert.deepEqual(errors,[]);
  if(live)assert.equal(await page.getAttribute('#status','data-state'),'Live');console.log('PASS read-only',mode,browser.version());
}finally{await browser.close();server.close()}
