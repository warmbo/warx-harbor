import fs from "node:fs";
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { validate, upgrade } from "../src/map.mjs";
const read = (f) => fs.readFileSync(f, "utf8");
const m = validate(upgrade(JSON.parse(read("layout.json"))));
import {previews} from './previews.mjs';
const thumbs=previews();
const detail=fs.readFileSync('src/strata.json');
const credits=JSON.parse(read('tools/strata-sources.json'));
const artists=Object.entries({...credits.assets,...JSON.parse(read('tools/breakwater-sources.json')).assets}).map(([slug,a])=>`${slug}: ${a.author} · ${a.url}`).join('\n');
const BOOT=`(function(){var t=setTimeout(function(){var l=document.getElementById("load");if(l&&!l.hidden&&!window.__harborReady&&l.textContent.indexOf("Building")===0)l.textContent="The 3D view could not start. Check your connection and reload.";},12000);
window.addEventListener("error",function(e){var s=e.target;if(s&&s.tagName==="SCRIPT"){var l=document.getElementById("load");if(l&&!l.hidden&&!window.__harborReady&&l.textContent.indexOf("Building")===0)l.textContent="The 3D view could not load. Check your connection and reload.";}},true);
window.__harborBoot=function(){clearTimeout(t);};})();`;
const bundleApp = async (owner) => (
  await build({
    entryPoints: ["src/app.mjs"],
    define: {__OWNER__: JSON.stringify(owner), __TILE_IMAGES__:owner?JSON.stringify(thumbs):"null"},
    platform: "browser",
    target: "es2022",
    format: "iife",
    bundle: true,
    write: false,
    minify: true,
    legalComments: "inline",
  })
).outputFiles[0].text;
const js = await bundleApp(false), editor = await bundleApp(true);
const template = read("src/index.html");
const html = template.replace(/<button id="edit"[^>]*>[\s\S]*?<\/button>/,'').replace(/<input type="file"[^>]*>/,'').replace('and edit the city','and inspect the city');
if(/local-wartab-wharf|haBoard|\/admin\/|placeDescription|placeName|New city|Apply tile|Edit tile|warx\.harbor\.v2|City editor|Add connection/.test(js)) throw Error('Editor code in public bundle');
const war=read('vendor/war-style.css');
if(createHash('sha256').update(war).digest('hex')!=='4cca66f3e96e2a692fb2ab2f638c03cb962e888859874ef2dfbe67f4ff7dff46')throw Error('Unexpected war-style release');
let css = war+'\n'+['style','builder','climate','walk','atlas','war'].map(name=>read(`src/${name}.css`)).join('\n');
const files = {};
const licenses = [`Detail tour · adapted models and materials: Poly Haven · CC0 1.0 · ${credits.terms}\n${artists}\n`,read("node_modules/@babylonjs/core/license.md"),read("vendor/war-style.LICENSE"),
"Wake foam texture: ambientCG Foam002 · CC0 1.0 · https://ambientcg.com/view?id=Foam002\n"];
for (const [name, font, w] of [
  ["Mono", "ibm-plex-mono", 500],
  ["Space", "space-grotesk", 600],
  ["Space", "space-grotesk", 700],
]) {
  const folder = "node_modules/@fontsource/" + font,
    key = name + w + ".woff2";
  files[key] = fs.readFileSync(
    `${folder}/files/${font}-latin-${w}-normal.woff2`,
  );
  licenses.push(read(folder + "/LICENSE"));
  css =
    `@font-face{font-family:${name};font-weight:${w};font-display:swap;src:url(${key}) format('woff2')}\n` +
    css;
}
let full = css;
for (const [key, data] of Object.entries(files))
  full = full.replace(
    key,
    () => `data:font/woff2;base64,${data.toString("base64")}`,
  );
Object.assign(files, {
  "boot.js": BOOT,
  "harbor.js": js,
  "strata.json": detail,
  "style.css": css,
  "licenses.txt": [...new Set(licenses)].join("\n"),
});
const hash = createHash("sha256");
for (const data of Object.values(files)) hash.update(data);
const bundle = "harbor-" + hash.digest("hex").slice(0, 14);
const out = "dist/" + bundle;
fs.rmSync("dist", { force: true, recursive: true });
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync("release", { recursive: true });
for (const [k, v] of Object.entries(files)) fs.writeFileSync(out + "/" + k, v);
const offlinePage=template.replace('<!--JS-->',()=>`<script type="application/json" id="detailPack">${detail.toString().replaceAll('<','\\u003c')}</script><!--JS-->`);
const fill = (css, js, page=html) =>
  page.replace("<!--CSS-->", () => css).replace("<!--JS-->", () => js);
fs.writeFileSync(
  "dist/index.html",
  fill(
    `<link rel="stylesheet" href="/${bundle}/style.css">`,
    `<script src="/${bundle}/boot.js"></script><script src="/${bundle}/harbor.js"></script>`,
  ),
);
fs.mkdirSync('private/admin',{recursive:true});
const adminPage=template.replace(/<title>[^<]*<\/title>/, '<title>Signal Harbor · Private editor</title><meta name="robots" content="noindex,nofollow">').replace('NETWORK MAP','PRIVATE EDITOR');
fs.writeFileSync('private/admin/index.html',fill(`<link rel="stylesheet" href="/${bundle}/style.css">`, `<script src="/${bundle}/boot.js"></script><script src="/admin/editor.js?v=${bundle}"></script>`,adminPage));
fs.writeFileSync('private/admin/editor.js',editor);
fs.writeFileSync(
  "release/Warx-Harbor.html",
  fill(
    `<style>${full}</style>`,
    `<script>${BOOT}</script><script>${editor.replace(/<\/script/gi, "<\\/script")}</script><!--${files["licenses.txt"].replaceAll("--", "—")}-->`,offlinePage,
  ),
);
console.log(bundle, js.length, "JS characters", m.tiles.length, "tiles");