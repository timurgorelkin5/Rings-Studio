import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const out=process.env.QA_DIR||'preview/advanced';await mkdir(out,{recursive:true});
if(!process.env.CHROME_BIN) throw new Error('Set CHROME_BIN to a Chromium executable');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
const url=process.env.RINGS_URL||'http://127.0.0.1:1435';
try{
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:393,height:825}:{width:1400,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(12000);
  if(mobile)await p.addInitScript(()=>{window.sent=[];window.checked=[];window.RingsAndroid={check:s=>{window.checked.push(JSON.parse(s));return ''},save:(...x)=>window.sent.push(x),copy:s=>window.sent.push(['copy',s])};});
  await p.goto(url);await p.waitForSelector('canvas');await p.locator('.tabs button').last().click();await p.locator('.cuffProfileButtons button').nth(1).click();await p.waitForTimeout(500);
  if(mobile)await p.getByLabel('Развернуть параметры').click();
  assert.equal(await p.locator('.advancedCuff').getAttribute('open'),null);
  await p.locator('.advancedCuff>summary').click();
  await p.locator('.cuffDiagram svg').scrollIntoViewIfNeeded();
  assert.equal(await p.locator('.cuffDiagramProfile').count(),1);
  const initial=await p.locator('.cuffDiagramProfile').getAttribute('points');
  await p.screenshot({path:join(out,mobile?'phone-diagram.png':'desktop-diagram.png')});
  await p.locator('.cuffDetailGroup').first().locator('summary').click();
  const heel=p.getByLabel('Ширина пятки',{exact:true});await heel.fill('2.10');await heel.press('Enter');
  await p.waitForTimeout(500);assert.notEqual(await p.locator('.cuffDiagramProfile').getAttribute('points'),initial);
  assert.match(await p.locator('.detailCount').innerText(),/1/);
  await heel.scrollIntoViewIfNeeded();await p.screenshot({path:join(out,mobile?'phone-advanced.png':'desktop-advanced.png')});
  if(mobile){await p.locator('.phoneBtn.primary').click();await p.locator('.pop.library button').first().click();const sent=await p.evaluate(()=>window.sent);assert.equal(sent.at(-1)[1],'stl');assert.ok(JSON.parse(sent.at(-1)[0]).path.length>0);}
  await heel.fill('999');await heel.press('Enter');await p.waitForTimeout(300);
  assert.equal(await p.locator('.cuffDiagramError').count(),1);
  await p.getByLabel('Авто: Ширина пятки',{exact:true}).click();await p.waitForTimeout(400);
  assert.equal(await p.locator('.cuffDiagramProfile').getAttribute('points'),initial);
  const fixture={cuff_type:1,dia_int:31.4,dia_ext:37.9,height:4.2,wall:.4,wall_ring:.8,cuff_base:1.9,cuff_fillet:.1,nx:1,ny:1,gap:4,cuff_advanced:{cuffHeelWidth:2.1,cuffSupportTop:.70}};
  await p.locator('input[type=file]').setInputFiles({name:'advanced.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});await p.waitForTimeout(400);
  assert.match(await p.locator('.detailCount').innerText(),/2/);assert.notEqual(await p.locator('.cuffDiagramProfile').getAttribute('points'),initial);
  await p.locator('.detailReset').click();await p.waitForTimeout(400);assert.equal(await p.locator('.cuffDiagramProfile').getAttribute('points'),initial);
  for(const [kind,count] of [[0,13],[1,14],[2,17],[3,17],[7,14]]){await p.locator('.cuffProfileButtons button').nth(kind).click();assert.equal(await p.locator('.detailField').count(),count);}
  assert.deepEqual(errors,[]);await p.close();console.log((mobile?'Android bridge/mobile viewport':'Desktop web preview')+' PASS: advanced editor, actual section, invalid recovery, JSON roundtrip, reset, all four profiles');
 }
}finally{await browser.close()}