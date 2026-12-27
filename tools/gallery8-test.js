import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const faults=[]
 page.on('pageerror',e=>faults.push(e.message))
 await page.goto(new URL('../preview/flight8.html',import.meta.url).href)
 const nav=page.locator('nav button')
 assert.equal(await nav.count(),19)
 for(let i=0;i<19;i++){
  await nav.nth(i).click()
  await page.locator('#current').evaluate(o=>o.decode())
  assert.equal(await page.locator('.control').isVisible(),i<13)
  if(i<13){
   await page.getByText('左右比較',{exact:true}).click()
   await page.locator('#old').evaluate(o=>o.decode())
   assert.equal(await page.locator('input').inputValue(),'50')
   await page.locator('input').press('ArrowRight')
   assert.equal(await page.locator('input').inputValue(),'51')
  }
 }
 await page.setViewportSize({width:375,height:780})
 assert(await page.evaluate(()=>document.body.scrollWidth<=375))
 assert.deepEqual(faults,[])
 console.log('19 views, 13 comparisons OK')
}finally{await browser.close()}
