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
try{
 for(const width of [390,320,1280]){
 const p=await browser.newPage({viewport:{width,height:width<600?844:900},isMobile:width<600,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&offline)errors.push('external')});
 if(offline)await p.context().setOffline(true);
 await p.goto(url+'#detail');await p.waitForSelector('#study[data-ready=yes]',{timeout:16000});
 const pose=async()=>p.evaluate(async()=>{for(let f=0;f<8;f++)await new Promise(r=>requestAnimationFrame(r));
 const controls=[...document.querySelectorAll('#study button,#study select')].filter(e=>e.checkVisibility());
 const taps=controls.every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height>=43&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))});
 const box=document.querySelector('#city').getBoundingClientRect(),name=document.querySelector('#studyLot').textContent.slice(0,3);
 if(!window.harbor)return {taps,name};
 const w=harbor,m=w.scene.getMeshByName('strata:'+name+':0');if(!m?.isEnabled())throw Error('Missing near model');
 const verts=m.getVerticesData('position'),colors=m.getVerticesData('color'),matrix=m.computeWorldMatrix(true).m;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(let i=0;i<verts.length;i+=3){if(colors[i/3*4+3]!==17)continue;
 const x=verts[i],y=verts[i+1],z=verts[i+2];const pos=w.project(x*matrix[0]+z*matrix[8]+matrix[12],y+matrix[13],x*matrix[2]+z*matrix[10]+matrix[14]);
 left=Math.min(left,pos.x);right=Math.max(right,pos.x);top=Math.min(top,pos.y);bottom=Math.max(bottom,pos.y);
 }
 const foot=document.querySelector('.study-dock').getBoundingClientRect().top-box.top;
 return {name,taps,fit:left>=6&&right<=box.width-6&&top>=62&&bottom<foot-5,bounds:[left,right,top,bottom,foot].map(Math.round)};});
 for(const lot of ['G04','G12','I06']){const stats=await pose();console.log(width,stats);assert.equal(stats.name,lot);assert.ok(stats.taps);if(offline)assert.ok(stats.fit,'hero model clipped');await p.screenshot({path:path+'-'+width+'-'+lot+'.png'});await p.tap('#studyNext')}
 await p.tap('#studyBase');await p.tap('#studyDetail');await p.tap('#studyExit');await p.waitForSelector('#study',{state:'hidden'});assert.deepEqual(errors,[]);await p.close();
 }
}finally{await browser.close();server.close()}
