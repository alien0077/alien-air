import {chromium} from 'playwright-core'
import {statSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const root=process.env.ALIEN_AIR_SITE||'docs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:820}})
 const errors=[],entry=new Map()
 p.setDefaultTimeout(85000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,310))})
 await p.route('**/*',r=>{
   const url=new URL(r.request().url())
   assert.equal(url.origin,'http://localhost')
   if(url.protocol==='blob:')return r.continue()
   const key=url.pathname.slice(1)||'index.html'
   const path=root+'/'+key
   entry.set(key,statSync(path).size)
   return r.fulfill({path})
 })
 await p.goto('http://localhost/')
 await p.waitForSelector('#sight canvas[data-sculpture="true"]')
 assert.equal(await p.locator('#brand svg').getAttribute('aria-label'),'Alien Air')
 const bytes=Array.from(entry.values()).reduce((a,b)=>a+b)
 assert(bytes<4500000)
 assert(!Array.from(entry.keys()).some(k=>/giza|desert/.test(k)))
 console.log('Entry',bytes)
 await p.keyboard.press('KeyJ')
 await p.click('[data-id="tour0"]')
 await p.waitForSelector('[data-point="sphinx"]')
 await p.click('[data-point="sphinx"]')
 await p.waitForSelector('#sight canvas[data-sculpture="true"]')
 for(const mode of ['Wide','Close','Photo']){
   await p.click('#giza'+mode)
   if(mode==='Photo')await p.locator('#gizaReference').evaluate(i=>i.decode())
   await p.waitForTimeout(950)
   for(const sel of ['#scene','#sight canvas'])assert.equal(await p.locator(sel).evaluate(el=>el.getContext('webgl2').getError()),0)
   await p.screenshot({path:'preview/giza/release-'+mode+'.jpg',quality:94})
   console.log(mode,'OK')
 }
 for(const key of ['gizaRoyal','glb/landmarks/sphinx.glb','giza-portrait'])assert(Array.from(entry.keys()).some(k=>k.includes(key)))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
