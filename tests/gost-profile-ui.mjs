import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const html=resolve(process.argv[2]||'release/Rings-Studio-1.3.13-Web.html');
const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
const errors=[],requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
try{
 await page.goto(pathToFileURL(html).href);
 const direct=page.getByRole('group',{name:'Выбор профиля ГОСТ'});
 const ready=page.getByText('Web • сетка проверена',{exact:true});
 await ready.waitFor();
 for(const [tab,count] of [['Колечки',5],['Манжеты',9]]){
  await page.getByRole('button',{name:tab,exact:true}).click();
  await direct.waitFor();
  assert.equal(await direct.getByRole('button').count(),count);
  for(let i=0;i<count;i++){
   const b=direct.getByRole('button').nth(i);
   const label=await b.getAttribute('aria-label');
   assert.ok((await b.locator('svg path').getAttribute('d')).length>15,label);
   await b.click(); await ready.waitFor();
   assert.equal(await b.getAttribute('aria-pressed'),'true',label);
   assert.equal(await direct.locator('button[aria-pressed=true]').count(),1,label);
   const f=page.getByRole('spinbutton',{name:tab==='Колечки'?'Внутренний Ø (ID)':'Внутренний Ø',exact:true});
   const initial=Number(await f.inputValue());
   await f.fill(String(Number((initial+.01).toFixed(3)))); await f.press('Enter');
   // Cuffs retain the independently adjustable OD; mild inner change stays within validated range.
   await ready.waitFor();
   const changed=Number(await f.inputValue());assert.equal(changed,Number((initial+.01).toFixed(3)),label);
   await b.click();assert.equal(Number(await f.inputValue()),changed,'same family must retain manual editing');
   if(tab==='Манжеты'){
     const mirror=page.getByRole('button',{name:'Развернуть манжету'});await mirror.click();await ready.waitFor(); assert.equal(await mirror.getAttribute('aria-pressed'),'true');
   }
  }
  assert.equal(await page.locator('.gostReference').getAttribute('open'),null,'reference optional');
  await page.locator('.gostReference summary').click();
  assert.equal(await page.getByRole('button',{name:'Применить типоразмер ГОСТ'}).isEnabled(),true);
  await page.locator('.gostReference summary').click();
  if(tab==='Манжеты')await page.screenshot({path:'release/cuff-profile-picker.png'});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('14 direct entries, section thumbnails, model checks, editable dimensions, retention, mirror, reference optional; no network or errors.');
} finally {await browser.close()}
