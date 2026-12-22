import { chromium } from "playwright-core";
import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const mode = process.argv[2] || "local",
  live = mode === "live",
  offline = mode === "offline";
const path = "proof/breakwater/" + mode;
fs.mkdirSync("proof/breakwater", { recursive: true });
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
 const p=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true,reducedMotion:'reduce'});
 const errors=[],requests=[];p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.message.slice(-200)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-190))});p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(new URL(r.url()).pathname)});
 if(offline)await p.context().setOffline(true);
 await p.goto(url);await p.waitForSelector('#load',{state:'hidden'});
 const draft=()=>p.evaluate(()=>localStorage.getItem('warx.harbor.atlas.v3'));
 const original=await draft();assert.equal(requests.filter(s=>s.endsWith('/strata.json')).length,0);
 await p.click('#world');assert.ok(await p.locator('#detailTour').isVisible(),'World needs a detail tour');
 await p.click('#detailTour');await p.waitForSelector('#study[data-ready=yes]');
 const frames=async(n=8)=>p.evaluate(async n=>{while(n--)await new Promise(r=>requestAnimationFrame(r))},n);
 for(const [n,lot] of ['G04','G12','I06'].entries()){
  if(n)await p.click('#studyNext');
  await frames();assert.match(await p.innerText('#studyLot'),new RegExp(lot));
  await p.screenshot({path:path+'-'+lot+'.png'});
  await p.click('#studyBase');await frames();assert.equal(await p.getAttribute('#studyBase','aria-pressed'),'true');
  await p.screenshot({path:path+'-'+lot+'-base.png'});
  await p.click('#studyDetail');await frames();assert.equal(await p.getAttribute('#studyDetail','aria-pressed'),'true');
  if(offline){const report=await p.evaluate(()=>{const w=harbor,sm=w.scene.customRenderTargets.find(m=>m.name==='directional shadow');const m=w.scene.meshes.filter(m=>m.name.startsWith('strata:')&&m.isEnabled());return {active:m.map(o=>o.name),shadow:m.every(o=>sm.renderList.includes(o)),gl:w.engine._gl.getError(),frame:w.scene.getFrameId()}});console.log(lot,report);assert.ok(report.active.length===3&&report.shadow&&!report.gl);}
 }
 await p.selectOption('#studyLight','night');await frames();await p.screenshot({path:path+'-night.png'});
 await p.click('#studyExit');await frames();assert.ok(await p.isHidden('#study'));assert.equal(await draft(),original);
 if(offline)assert.deepEqual(requests,[]);else{assert.equal(requests.filter(s=>s.endsWith('/strata.json')).length,1);assert.ok(!requests.some(s=>s.startsWith('/admin/')))}
 assert.deepEqual(errors,[]);console.log('PASS',mode,'detail tour',browser.version());
}finally{await browser.close();server.close()}
