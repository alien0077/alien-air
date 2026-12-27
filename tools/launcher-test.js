import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import decks from '../assets/models/decks.json' with {type:'json'}
const server=spawn('python3',['tools/launch.py','--no-open'],{stdio:['ignore','pipe','inherit']})
let browser
try{
 const [output]=await once(server.stdout,'data')
 const url=String(output).match(/http:\/\/127\.0\.0\.1:\d+\//)[0]
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[],loaded=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{
  if(!r.ok())errors.push(r.url())
  if(r.url().includes('/maps/deck'))loaded.push(r.url().split('/').pop().split('-')[0])
 })
 page.setDefaultTimeout(16000)
 await page.goto(url)
 await page.waitForSelector('#sight strong')
 assert.equal(loaded.length,0)
 for(const [i,{id}] of decks.entries()){
   if(i){
     await page.keyboard.press('Digit1')
     await page.click('#fleet')
     await page.click('#content [data-id="'+i+'"]')
   }
   const response=page.waitForResponse(r=>r.url().includes('/maps/deck'+id+'-'))
   await page.keyboard.press('Digit2')
   const r=await response
   await r.finished()
   await page.waitForSelector('#airframePlate')
   assert((await page.innerText('#airframePlate')).includes(id))
   await page.click('[data-desk="STD"]')
   assert(await page.locator('[data-desk="STD"]').evaluate(el=>el.classList.contains('lit')))
   await page.click('#sysOpen')
   await page.click('[data-page="TYRE"]')
   await page.locator('#systemScreen canvas').click({position:await page.locator('#systemScreen canvas').evaluate(c=>({x:c.clientWidth*.5,y:c.clientHeight*.185}))})
   assert((await page.innerText('#systemScreen footer')).includes('支柱'))
   await page.click('#systemScreen header button')
   console.log(i,id,'mesh loaded and STD / TYRE active')
 }
 assert.deepEqual(loaded,decks.map(d=>'deck'+d.id))
 assert.deepEqual(errors,[])
 console.log('Mac launcher, 9 decks OK')
}finally{
 if(browser)await browser.close()
 server.kill('SIGINT')
}
