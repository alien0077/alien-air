import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {mkdirSync} from 'node:fs'
mkdirSync('/private/tmp/alien-air-ref',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const p=await browser.newPage({viewport:{width:1280,height:800}})
let error=0
p.on('pageerror',e=>{error++;console.log('ERR',String(e).slice(0,500))})
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
p.setDefaultTimeout(100000)
const click=async sel=>p.locator(sel).first().click()
const pic=async name=>{await p.waitForTimeout(700);await p.screenshot({path:'/private/tmp/alien-air-ref/'+name+'.jpg',quality:88});console.log(name)}
try{
 await p.goto(pathToFileURL(path.resolve('Alien-Air.html')).href)
 await pic('jet')
 await click('#lessons');await click('[data-id="1"]')
 await pic('deck0')
 for(const i of [7,8,5,3,1,6]){
   await click('#modelPlate');await click('[data-id="'+i+'"]')
   await pic('deck'+i)
   if(i===7||i===8){
     await p.keyboard.press('Digit1');await pic('air'+i)
     await p.keyboard.press('Digit3');await pic('wing'+i)
     await p.keyboard.press('Digit2')
   }
 }
 await click('#routes');await click('[data-id="5"]');await pic('plan')
 await click('[data-id="start"]');await pic('route')
 console.log('COM',await p.locator('#radio').textContent(),await p.locator('#radio').getAttribute('data-audio'))
 await click('#settings');await click('[data-id="模擬速度5"]');await click('#close')
 await p.keyboard.press('Digit1')
 await p.waitForFunction(()=>document.querySelector('#world b').textContent.includes('航路'),null,{timeout:125000})
 await pic('cruise')
 await p.waitForFunction(()=>document.querySelector('#navinfo').textContent.includes('最後進場'),null,{timeout:310000})
 await pic('arrival')
 await p.waitForFunction(()=>document.querySelector('#content h1')?.textContent==='降落成功',null,{timeout:215000})
 await pic('complete')
 console.log(await p.locator('#content').textContent())
 if(error)process.exitCode=1
}finally{await browser.close()}
