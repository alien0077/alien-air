import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(new URL('../preview/flight7.html',import.meta.url).href)
 const photos=p.locator('figure img')
 assert.equal(await photos.count(),22)
 await photos.evaluateAll(images=>Promise.all(images.map(el=>{el.loading='eager';return el.decode()})))
 await photos.first().click()
 for(let i=0;i<22;i++){
   const img=p.locator('dialog[open] img')
   assert.equal(await img.getAttribute('src'),await photos.nth(i).getAttribute('src'))
   await img.evaluate(el=>el.decode())
   await p.keyboard.press('ArrowRight')
 }
 await p.keyboard.press('Escape')
 for(const width of [390,1280]){
   await p.setViewportSize({width,height:800})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[])
 console.log('Gallery OK, 22 images, keyboard navigation and widths 390 / 1280')
}finally{await browser.close()}
