import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const before=process.argv[2]==='before', probe=process.argv[2]==='probe', out='proof/glow/panels';
fs.mkdirSync(out,{recursive:true});
const file=before||probe?'proof/glow/before-harbor-8aa6cfe8c2e847/release/Warx-Harbor.html':'release/Warx-Harbor.html';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-webgl']});
const result=[];
try {
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:844}});await context.setOffline(true);
  const page=await context.newPage();page.setDefaultTimeout(15000);await page.route(/^https?:/,r=>r.abort());
  await page.goto(pathToFileURL(file).href);await page.waitForSelector('#pins .pin');await page.waitForSelector('#load',{state:'hidden'});page.on('pageerror',e=>{throw e});
  if(probe){await page.addStyleTag({content:fs.readFileSync('src/war.css','utf8')});await page.addScriptTag({content:fs.readFileSync('src/panels.mjs','utf8').replace('export function arrange','function arrange')+'\nwindow.__arrange=arrange;'});}
  for(const mode of ['world','traffic','network','tile','editor','builder']){
   if(mode==='tile'){if(!before)await page.getByRole('tab',{name:'Mapped tiles'}).click();await page.locator('[data-action=tile]').first().click();}
   else if(mode==='editor'){await page.keyboard.press('F2');await page.waitForSelector('#form');}
   else if(mode==='builder'){if(before||probe)await page.locator('#design summary').click();else await page.getByRole('tab',{name:'Builder',exact:true}).click();}
   else await page.locator('#'+mode).click();
   if(probe && mode!=='builder')await page.evaluate(mode=>window.__arrange(document.querySelector('#details'),mode),mode);
   await page.waitForTimeout(200);
   const metrics=await page.evaluate(()=>{const d=document.querySelector('#details'),a=d.closest('aside');return {detailsVertical:d.scrollHeight-d.clientHeight,detailsHorizontal:d.scrollWidth-d.clientWidth,asideVertical:a.scrollHeight-a.clientHeight,documentHorizontal:document.documentElement.scrollWidth-document.documentElement.clientWidth,tabs:[...d.querySelectorAll('[role=tab]')].map(x=>x.textContent.trim())}});
   result.push({width,mode,...metrics});
   await page.screenshot({path:`${out}/${before?'before':probe?'probe':'after'}-${width}-${mode}.png`});
   if(!before){assert.equal(metrics.documentHorizontal,0,`${width} ${mode} document overflow`);assert.equal(metrics.detailsHorizontal,0,`${width} ${mode} details overflow`);assert.ok(metrics.tabs.length>=2,`${mode} tabs missing`);
    if(mode!=='builder'){const tabs=page.locator('#details [role=tab]');await tabs.first().focus();await page.keyboard.press('ArrowRight');assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');assert.equal(await tabs.nth(1).evaluate(e=>e===document.activeElement),true);await tabs.first().click();}
    if(mode==='world'){await page.getByRole('tab',{name:'Weather',exact:true}).click();await page.selectOption('#climate-weather','fog');await page.waitForTimeout(100);assert.equal(await page.getByRole('tab',{name:'Weather',exact:true}).getAttribute('aria-selected'),'true');}
    if(mode==='editor'){await page.getByRole('tab',{name:'Tile',exact:true}).click();assert.ok(await page.locator('#form').isVisible());await page.getByRole('tab',{name:'Builder',exact:true}).click();}
    if(mode==='builder'&&!probe){await page.click('#openGallery'); await page.waitForSelector('#gallery[open]');await page.fill('#gallery input','router');assert.equal(await page.locator('.builder-model:visible').count(),1);await page.keyboard.press('Escape');assert.equal(await page.isVisible('#gallery'),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'openGallery');}
   }
  }
  await context.close();
 }
 fs.writeFileSync(`${out}/${before?'before':probe?'probe':'after'}-metrics.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await browser.close()}
