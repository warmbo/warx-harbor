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
 const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});p.setDefaultTimeout(15000);
 const errors=[],requests=[],results={};p.on('pageerror',e=>errors.push(e.message.slice(-130)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-150))});p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(new URL(r.url()).pathname)});
 if(offline)await p.context().setOffline(true);
 await p.goto(url);await p.waitForSelector('#load',{state:'hidden'});
 const frames=(n=16)=>p.evaluate(async n=>{while(n--)await new Promise(r=>requestAnimationFrame(r))},n);
 const start=async()=>{await p.click('#world');await p.click('#detailTour');await p.waitForSelector('#study[data-ready=yes]');await frames()};
 const finish=async()=>{await p.keyboard.press('Escape');await p.waitForSelector('#study',{state:'hidden'});await frames()};
 const state=()=>p.evaluate(()=>{const w=harbor;return [w.scene.meshes.length,w.scene.textures.length,w.scene.materials.length,w.scene.customRenderTargets.find(t=>t.name==='directional shadow').renderList.length,w.env.hour,w.engine._gl.getError()]});
 await frames(40);
 if(offline){
  const before=await state();await start();await p.click('#studyNext');await frames(35);
  const measure=async (id)=>{await p.click('#study'+id);await frames(20);return p.evaluate(async()=>{
   const w=harbor,gl=w.engine._gl,ts=[];const slow=gl.getExtension('WEBGL_debug_renderer_info');const renderer=slow?gl.getParameter(slow.UNMASKED_RENDERER_WEBGL):'unknown';
   const start=w.scene.getFrameId();for(let j=0;j<=120;j++)ts.push(await new Promise(r=>requestAnimationFrame(r)));
   const deltas=ts.slice(1).map((x,i)=>x-ts[i]).sort((a,b)=>a-b);
   return {renderer,ms:(ts.at(-1)-ts[0])/120,p95:deltas[113],frames:w.scene.getFrameId()-start,gl:gl.getError(),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],geometry:w.scene.meshes.filter(m=>m.name.startsWith('strata:')&&m.isEnabled()).reduce((n,m)=>n+m.getTotalIndices()/3,0)};
  })};
  results.timing=[];for(const id of ['Base','Detail','Detail','Base']){const r=await measure(id);assert.ok(!r.gl&&r.frames>100&&(id==='Base'?r.geometry===0:r.geometry>20000));results.timing.push({id,...r})}
  await p.click('#studyDetail');await p.keyboard.press('-');await frames(20);await p.click('#studyReset');await frames();
  await p.selectOption('#studyLight','night');await frames();assert.equal((await state())[4],22);await finish();
  results.before=before;results.after=await state();assert.deepEqual(results.after,before);
  await p.click('#world');await p.click('.climate-meadow');await p.waitForFunction(()=>harbor.env.theme==='meadow');await p.click('#detailTour');await p.waitForSelector('#study[data-ready=yes]');await p.click('#studyNext');await frames();assert.match(await p.innerText('#studyLot'),/G12/);await p.screenshot({path:path+'-meadow.png'});
  const detailVisible=()=>p.evaluate(()=>{const s=harbor.scene.getMeshByName('strata:G12:0'),d=harbor.scene.getMeshByName(s.metadata.id+'-detail');return d.isEnabled()&&d.isVisible});
  assert.equal(await detailVisible(),false,'flowers penetrate the trial stump');
  await p.click('#studyBase');await frames();assert.equal(await detailVisible(),true);await p.click('#studyDetail');await frames();assert.equal(await detailVisible(),false);
  await p.click('#studyNext');await frames();assert.match(await p.innerText('#studyLot'),/G04/);await finish();assert.deepEqual(requests,[]);
 }else if(!live){
  await p.route('**/strata.json',route=>route.fulfill({status:200,contentType:'application/json',body:'{}'}));await p.click('#world');await p.click('#detailTour');await p.waitForSelector('#toast:not([hidden])');assert.match(await p.innerText('#toast'),/unavailable/);assert.ok(await p.isHidden('#study'));await p.unroute('**/strata.json');await start();await finish();await start();await finish();assert.equal(requests.filter(s=>s.endsWith('/strata.json')).length,2);
 }
 assert.deepEqual(errors,[]);results.errors=errors;results.mode=mode;results.browser=browser.version();fs.writeFileSync(path+'-checks.json',JSON.stringify(results,null,2));console.log(results);
}finally{await browser.close();server.close()}
