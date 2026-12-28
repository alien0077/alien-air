import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(new URL('../preview/giza/index.html',import.meta.url).href)
 for(const width of [1440,390]){
   await p.setViewportSize({width,height:850})
   for(const btn of await p.locator('nav button').all()){
     await btn.click()
     await p.locator('#main').evaluate(img=>img.decode())
     assert.equal(await p.locator('#before').isVisible(),(await btn.innerText())==='前後對照')
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
   }
   console.log(width,'OK')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
