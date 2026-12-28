import {chromium} from 'playwright-core'
import {statSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:820}})
 p.setDefaultTimeout(65000)
 const errors=[],entry=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',async r=>{
   const url=new URL(r.request().url())
   if(url.origin!=='http://localhost')return r.abort()
   const name=url.pathname.slice(1)||'index.html'
   if(name.includes('..'))return r.abort()
   const path='docs/'+name
   entry.push([name,statSync(path).size])
   return r.fulfill({path})
 })
 await p.goto('http://localhost/')
 const ready=async()=>p.waitForSelector('#sight canvas[data-sculpture="true"]')
 await ready()
 console.log('entry',entry.reduce((a,[,n])=>a+n,0))
 for(const [id,index] of [['rio',0],['liberty',21],['sphinx',13]]){
   if(index){
     await p.click('#world')
     await p.locator('#content [data-id="'+index+'"]').first().click()
     await p.waitForSelector('#streamStatus',{state:'hidden'})
     if(id==='sphinx')await p.click('[data-point="sphinx"]')
     await ready()
   }
   const title=await p.innerText('#sight strong')
   assert(title.includes({rio:'基督像',liberty:'自由女神',sphinx:'獅身人面'}[id]))
   console.log(id,title)
   for(const view of ['Wide','Close']){
     await p.click('#giza'+view)
     await p.waitForTimeout(850)
     await p.screenshot({path:'preview/sculptures/'+id+'-'+view+'.jpg',quality:95})
     for(const sel of ['#scene','#sight canvas']){
       assert.equal(await p.locator(sel).evaluate(c=>c.getContext('webgl2').getError()),0)
     }
   }
   if(id==='sphinx'){
     await p.click('#gizaPhoto')
     await p.waitForSelector('#gizaReference')
     await p.click('#gizaPhoto')
     await p.click('[data-point="giza"]')
     await p.waitForSelector('#gizaTools',{state:'hidden'})
     await p.click('[data-point="sphinx"]')
     await ready()
   }
 }
 for(const [id,index,title] of [['petra',3,'卡茲尼'],['taj',5,'泰姬'],['abusimbel',15,'阿布辛貝']]){
   await p.click('#world')
   await p.locator('#content [data-id="'+index+'"]').first().click()
   await p.waitForSelector('#streamStatus',{state:'hidden'})
   await p.waitForSelector('#sight strong:has-text("'+title+'")')
   await ready()
   assert(await p.isHidden('#gizaTools'))
   await p.locator('#sight canvas').screenshot({path:'preview/sculptures/'+id+'-card.jpg'})
   console.log(title,'OK')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
