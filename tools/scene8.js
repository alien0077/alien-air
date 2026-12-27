import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const phase=process.argv[2]||'after'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:820}})
 p.on('pageerror',e=>{console.log('ERR',e.message,e.stack?.slice(0,240));process.exitCode=1})
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,300))})
 await p.route('**/*',async r=>{
  const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
  if(name.includes('..'))return r.abort()
  return r.fulfill({path:'/private/tmp/alien-air-inspect8/'+name})
 })
 await p.goto('http://localhost/')
 await p.waitForSelector('#sight strong')
 const keys=process.argv.slice(3)
 if(phase==='arrival'){
   p.setDefaultTimeout(10000)
   const shot=async k=>{await p.waitForTimeout(510);await p.screenshot({path:'preview/rev8/after/'+k+'.jpg',quality:92})}
   const step=async k=>{const info=await p.evaluate(stop=>window.charterStage(stop),k);console.log(k,info);return info}
   const op=async k=>p.click('#unit [data-op="'+k+'"]')
   const tab=async k=>p.click('#stations [data-op="tab-'+k+'"]')
   await step('land');await shot('readback')
   await p.click('#answer');await step('clear')
   await tab('console');await op('brake');await op('taxiPower')
   await step('taxi');await shot('taxi')
   const dock=await step('dock');assert(dock[3]<2.2);await shot('dock')
   await p.click('#sysOpen');await p.click('[data-page="TYRE"]')
   await p.locator('#systemScreen canvas').click({position:await p.locator('#systemScreen canvas').evaluate(c=>({x:c.clientWidth*.5,y:c.clientHeight*.185}))})
   await shot('tyre');await p.click('#systemScreen header button')
   const parked=await step('park');assert.equal(parked[0],'park');assert.equal(parked[3],0)
   await shot('park')
   await tab('console');await op('cut');await tab('roof');await op('beacon');await op('belts')
   await tab('console');await op('door')
   await p.waitForSelector('#content h1:has-text("航班完成")')
   assert((await p.innerText('#content')).includes('DXB-S1'))
   await shot('end');console.log('Arrival and shutdown OK')
 }else for(const key of keys.length?keys:['jet','takeoff','cruise','approach','gate','opera','giza','liberty','taipei','jumbo','super','cockpit']){
  const state=await p.evaluate(k=>window.sampleScene(k),key)
  await p.waitForTimeout(820)
  const stats=await p.evaluate(n=>window.measureScene(n),['jet','takeoff','cruise','approach'].includes(key)?30:2)
  console.log(key,state,stats)
  if(stats.gl)process.exitCode=1
  if(key==='sphinx')assert(await p.evaluate(()=>window.hasCarving()),'missing near sculpture')
  await p.screenshot({path:'preview/rev8/'+phase+'/'+key+'.jpg',quality:93})
 }
}finally{await browser.close()}
