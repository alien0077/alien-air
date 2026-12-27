import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:850}})
 p.setDefaultTimeout(95000)
 const errors=[]
 p.on('pageerror',e=>{console.log('ERR',e.message.slice(0,120));errors.push(e)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 p.on('requestfailed',r=>console.log(r.url().slice(0,95),r.failure()))
 let ortho=0
 p.on('response',r=>{if(r.url().includes('tiles.maps.eox.at')&&r.ok())ortho++})
 let tiles=0
 p.on('response',r=>{if(r.url().endsWith('pbf')&&r.ok())tiles++})
 const snap=async name=>p.screenshot({path:'preview/rev5/'+name+'.jpg',quality:91})
 await p.goto(pathToFileURL('Alien-Air.html').href)
 for(const [code,r,mode] of [['RJTT','16L','arrival'],['KJFK','04R','departure']]){
   await p.click('#world');await p.click('[data-id="airports"]')
   await p.fill('#portQuery','ZZZZZ')
   assert(await p.isDisabled('[data-id="arrival"]'))
   await p.fill('#portQuery',code)
   const options=await p.locator('#stripList option').allTextContents()
   await p.selectOption('#stripList',{index:options.findIndex(k=>k.startsWith(r))})
   console.log(code,options,await p.innerText('#stripDesc'))
   await snap('pick'+code)
   tiles=0;ortho=0
   if(code==='RJTT')await p.check('#fine')
   await p.click('[data-id="'+mode+'"]')
   await p.waitForFunction(()=>document.querySelector('#modal').hidden||document.querySelector('#stripStatus')?.textContent.includes('無法'))
   console.log('status',await p.locator('#stripStatus').textContent(),tiles,ortho)
   if(!await p.locator('#modal').isHidden()){await snap('error'+code);process.exitCode=1;break}
   await p.waitForTimeout(1400)
   console.log(await p.innerText('#world'),await p.locator('#alert').textContent(),await p.innerText('#coach'))
   assert((await p.innerText('#coach')).includes(code+' '+r))
   await snap(code)
   await p.keyboard.press('Digit6');await p.waitForTimeout(800);await snap(code+'map')
   assert(tiles>0)
   if(code==='RJTT')assert(ortho>9)
 }
 assert.equal(errors.length,0)
}finally{await browser.close()}
