import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import {mkdir} from 'node:fs/promises'
await mkdir('preview',{recursive:true})
const port=process.argv[2]
let b
for(let i=0;i<35&&!b;i++){
try{b=await chromium.connectOverCDP('http://127.0.0.1:'+port)}catch{await delay(500)}
}
assert(b,'WebView2 unavailable')
try{
const p=b.contexts()[0].pages()[0]
p.setDefaultTimeout(10000)
p.on('pageerror',console.error)
p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
await p.waitForSelector('canvas')
async function check(label,screenshot=false){
await delay(450)
await p.getByText('Manifold',{exact:true}).waitFor()
console.log(label,await p.locator('footer').innerText())
if(screenshot)await p.screenshot({path:'preview/'+label+'.png'})
}
await check('A1',true)
for(let i=1;i<=4;i++){
await p.locator('.profiles button').nth(i).dispatchEvent('click')
await check('Profile '+i)
}
await p.locator('.modes button').nth(2).dispatchEvent('click')
await check('Quad-Ring',true)
for(let i of [0,2,1]){await p.locator('.section button').nth(i).dispatchEvent('click');await delay(250)}
await p.locator('.modes button').nth(1).dispatchEvent('click')
await p.locator('.tabs button').last().dispatchEvent('click')
await check('Wireframe');assert.equal(await p.locator('aside input[type=range]').count(),6);await p.locator('.modes button').nth(2).dispatchEvent('click');await check('Cuff',true)
await p.locator('.printer').dispatchEvent('click')
await p.locator('.beds button').nth(1).dispatchEvent('click')
await p.locator('.modes button').last().dispatchEvent('click')
await p.getByText('Автораскладка',{exact:true}).dispatchEvent('click')
await delay(3500)
await check('H2S',true)
assert.match(await p.locator('footer').innerText(),/331.2 × 289.3 × 4.2/)
await p.locator('.tabs button').first().dispatchEvent('click')
await p.locator('.modes button').first().dispatchEvent('click')
await p.getByLabel('Сегменты окружности',{exact:true}).fill('96')
await p.getByLabel('Сегменты профиля',{exact:true}).fill('32')
await check('Mesh')
assert.match((await p.locator('footer').innerText()).replace(/\s/g,''),/6144/)
}finally{await b.close()}
