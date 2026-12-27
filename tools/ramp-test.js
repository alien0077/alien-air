import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {mkdirSync} from 'node:fs'
const dir='/private/tmp/alien-air-ref/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const p=await browser.newPage({viewport:{width:1280,height:800}})
p.setDefaultTimeout(80000)
p.on('pageerror',e=>{console.log('ERR',String(e).slice(0,400));process.exitCode=1})
p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,300));process.exitCode=1}})
const click=sel=>p.locator(sel).first().click()
const op=k=>click('[data-op="'+k+'"]')
const pic=async name=>{await p.waitForTimeout(850);await p.screenshot({path:dir+name+'.jpg',quality:92});console.log(name)}
try{
 await p.goto(pathToFileURL(path.resolve('Alien-Air.html')).href)
 await click('#mode')
 await p.selectOption('#pickJet','5');await p.fill('#pickTime','13:00')
 await click('#accept');await op('read')
 for(let i=0;i<12;i++){
   await p.waitForSelector('#walk [data-check="next"]')
   if(i===2)await pic('inspectEngine')
   await click('#walk [data-check="next"]')
 }
 await click('#settings');await click('[data-id="模擬速度3"]');await click('#close')
 await op('tab-roof')
 for(const k of ['bat','gpu','irs','nav'])await op(k)
 await op('tab-fmc')
 await p.waitForFunction(()=>document.querySelector('#service small').textContent.match(/燃油 [1-9]/))
 await p.keyboard.type('AE8');await pic('loading')
 await click('#serviceView')
 await pic('bags')
 await click('#service div button:nth-child(2)');await pic('food')
 await click('#service div button:nth-child(3)');await pic('fuel')
 await click('#serviceView')
 await p.keyboard.type('11');await p.keyboard.press('Enter')
 await pic('rampDeck')
}finally{await browser.close()}
