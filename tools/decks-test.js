import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:850}})
 p.setDefaultTimeout(120000)
 const errors=[]
 const check=async i=>{
   const blocked=await p.evaluate(()=>{
     const issues=[]
     for(const el of document.querySelectorAll('#deckKeys button,#screens .display,#duplicates canvas,#frontGear')){
       const a=el.getBoundingClientRect(),hit=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)
       if(!el.contains(hit))issues.push([el.dataset.desk||el.title||el.id,hit?.id,hit?.className])
     }
     return issues
   })
   console.log('hit-test',i,JSON.stringify(blocked))
   if(blocked.length)errors.push('blocked controls')
   await p.click(i===7?'.auxDial':'#standbyAI')
   const baro=p.locator('#backupPanel output')
   const value=()=>baro.textContent().then(parseFloat)
   const q=await value()
   await p.locator('#backupPanel nav button').nth(1).click()
   assert.equal(await value(),q+1)
   if(i===7)await snap('backup')
   await p.locator('#backupPanel nav button').nth(3).click()
   assert.equal(await value(),q)
   await p.locator('#backupPanel header button').click()
   console.log('baro',i,q)
   await p.click('[data-desk="key21"]')
   await p.waitForSelector('[data-page="FUEL"][aria-pressed="true"]')
   await p.click('#systemScreen header button')
   await p.click('[data-desk="key30"]')
   await p.click('[data-desk="key33"]')
   await p.click('[data-desk="warning1"]')
   await p.waitForSelector('[data-desk="warning-1"][aria-pressed=true]')
 }
 p.on('pageerror',e=>{console.log(e.message.slice(0,180));errors.push(e)})
 const snap=name=>p.screenshot({path:'preview/rev6/'+name+'.jpg',quality:92})
 await p.goto(pathToFileURL('Alien-Air.html').href,{timeout:180000})
 await p.click('#fleet');await p.click('[data-id="6"]');await p.keyboard.press('Digit2')
 for(const key of ['fd','locScale','mapMode','mapMode']){
   await p.click('[data-efis="'+key+'"]')
 }
 assert.equal(await p.innerText('[data-efis="mapMode"]'),'TERR')
 await snap('cockpit6');await check(6)
 await p.click('#frontGear')
 await p.waitForFunction(()=>document.querySelector('#frontGear').getAttribute('aria-pressed')==='true')
 await p.click('#pfd')
 await snap('fd')
 await p.click('#pfd')
 await p.click('#nd')
 await snap('terrain')
 await p.click('#nd')
 await p.click('#sysOpen')
 const panel=p.locator('#systemScreen')
 for(const [i,key] of ['ENG','FUEL','F/CTL','ELEC','AIR','PERF','WHEEL','GEAR'].entries()){
   await panel.locator('[data-page="'+key+'"]').click()
   assert.equal(await panel.locator('[aria-pressed=true]').textContent(),key)
   console.log(key,await panel.locator('footer').textContent())
   await snap('sys'+i)
 }
 for(const [width,height] of [[390,810],[810,390],[1360,850]]){
   await p.setViewportSize({width,height})
   const {x,y,width:w,height:h}=await panel.boundingBox()
   console.log(width,x,y,w,h)
   assert(x>=0&&y>=0&&x+w<=width+1&&y+h<=height+1)
 }
 await panel.locator('header button').click()
 for(const i of [0,1,2,3,4,5,7,8]){
   await p.click('#modelPlate');await p.click('[data-id="'+i+'"]')
   await p.keyboard.press('Digit2')
   await p.click('#frontGear')
   await p.waitForFunction(()=>document.querySelector('#frontGear').getAttribute('aria-pressed')==='true')
   await snap('cockpit'+i);await check(i)
   console.log('GEAR',i)
 }
 await p.keyboard.press('Digit1')
 await p.click('#lessons');await p.click('[data-id="6"]')
 await p.selectOption('#pickJet','5');await p.selectOption('#pickDest','1')
 await p.fill('#pax','304');await p.fill('#freight','15200')
 console.log(await p.innerText('#review'));assert(await p.isDisabled('#accept'))
 await snap('overweight')
 await p.fill('#freight','2000')
 console.log(await p.innerText('#review'));assert(await p.isEnabled('#accept'))
 assert.equal(errors.length,0)
}finally{await browser.close()}
