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
 await click('#fleet');await click('[data-id="8"]')
 for(const i of [0,1,2,3,4,5]){
   await click('#routes');await click('[data-id="'+i+'"]');await click('[data-id="practice"]')
   await p.waitForTimeout(250)
   await p.keyboard.press('Digit6');await pic('field'+i);await p.keyboard.press('Digit2')
   console.log(await p.locator('#coach h2').textContent())
   if(i===1)await pic('lax')
   if(i===2||i===3){await p.keyboard.press('Digit5');await pic('tower'+i);await p.keyboard.press('Digit2')}
   if(i===2){
     await p.keyboard.press('Digit3');await pic('fullflaps')
     await p.keyboard.press('Digit1');await pic('lhr')
   }
   if(i===5)await pic('narita')
 }
 await click('#routes');await click('[data-id="0"]');await click('[data-id="start"]')
 await p.waitForFunction(()=>document.querySelector('#radio').dataset.audio==='playing')
 await pic('towercom')
 await p.keyboard.press('Digit5');await pic('tower')
 await p.keyboard.press('Digit6');await pic('tpe')
 console.log('Errors',error)
 if(error)process.exitCode=1
}finally{await browser.close()}
