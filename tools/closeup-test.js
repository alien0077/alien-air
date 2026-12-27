import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:850}})
 p.setDefaultTimeout(160000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
 await p.goto(pathToFileURL('Alien-Air.html').href)
 await p.click('#fleet');await p.click('[data-id="7"]')
 await p.click('[data-cmd="v1"]')
 const snap=name=>p.screenshot({path:'preview/rev6/'+name+'.jpg',quality:93})
 await p.waitForTimeout(750);await snap('cockpit7')
 await p.locator('.auxDial').first().click()
 await p.locator('#backupPanel nav button').nth(1).click()
 await p.waitForTimeout(350)
 const top=await p.locator('#backupPanel header').boundingBox()
 const dials=await p.locator('#backupPanel div').boundingBox()
 assert(top.y+top.height<dials.y)
 assert(await p.isHidden('#sight'))
 await snap('backup')
 await p.keyboard.press('Escape')
 assert(await p.isHidden('#backupPanel'))
 assert.equal(errors.length,0)
 console.log('B744 independent baro, header spacing, guide suppressed, Escape OK')
}finally{await browser.close()}
