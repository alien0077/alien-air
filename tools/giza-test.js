import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:820}})
 const faults=[],requests=[]
 p.on('pageerror',e=>{console.log(e.message);faults.push(e.message)})
 p.on('console',m=>{if(['error','warning'].includes(m.type())){console.log(m.text().slice(0,720));if(m.type()==='error')faults.push('console')}})
 await p.route('**/*',async r=>{
  const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
  requests.push(name)
  if(name.includes('..'))return r.abort()
  return r.fulfill({path:'/private/tmp/alien-air-inspect8/'+name})
 })
 await p.goto('http://localhost/')
 await p.waitForSelector('#sight strong')
 assert(!requests.some(n=>/giza|desert/.test(n)))
 await p.evaluate(()=>window.sampleScene('sphinx'))
 await p.waitForFunction(()=>window.hasCarving())
 const shot=async name=>{
  await p.waitForTimeout(750)
  const stats=await p.evaluate(()=>window.measureScene(3))
  console.log(name,stats)
  assert.equal(stats.gl,0)
  await p.screenshot({path:'preview/giza/'+name+'.jpg',quality:94})
 }
 await p.waitForSelector('#sight canvas[data-sculpture="true"]')
 await shot('view')
 for(const [k,z,a,b] of [['portrait',.24,-.18,.39],['side',.96,.67,.54],['overhead',1.32,.99,1.18]]){
   await p.evaluate(v=>window.gizaAngle(...v),[z,a,b])
   await shot(k)
 }
 assert.equal(await p.locator('#gizaPhoto').count(),1)
 {
   await p.click('#gizaWide')
   await p.click('#gizaClose')
   await p.click('#gizaPhoto')
   await p.waitForSelector('#gizaReference')
   await shot('reference')
   await p.click('#gizaPhoto')
   await p.click('[data-point="giza"]')
   await p.click('[data-point="sphinx"]')
   await p.waitForSelector('#sight canvas[data-sculpture="true"]')
 }
 await p.evaluate(()=>window.sampleScene('taipei'))
 await p.evaluate(()=>window.sampleScene('sphinx'))
 await p.waitForFunction(()=>window.hasCarving())
 await shot('return')
 assert.deepEqual(faults,[])
}finally{await browser.close()}
