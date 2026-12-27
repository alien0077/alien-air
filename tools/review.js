import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {existsSync} from 'node:fs'
const dir='/private/tmp/alien-air-ref/'
const latest=process.argv.includes('--edition3')
const current=process.argv.includes('--controls')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1200,height:850}})
 page.on('pageerror',e=>errors.push(e.message.slice(0,250)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
 await page.goto(pathToFileURL(latest?'preview/flight3.html':current?'preview/controls.html':'preview/index.html').href)
 const sections=await page.locator('#tabs button').count()
 for(let i=0;i<sections;i++){
   const tab=page.locator('#tabs button').nth(i)
   await tab.click()
   const count=await page.locator('#pick option').count()
   for(let j=0;j<count;j++){
     await page.selectOption('#pick',{index:j})
     await page.evaluate(async()=>{
       const imgs=[document.querySelector('#now')]
       if(!document.querySelector('#old').hidden)imgs.push(document.querySelector('#old'))
       await Promise.all(imgs.map(img=>img.decode()))
     })
   }
   console.log('gallery',i,count)
   if(i===0)await page.screenshot({path:dir+'compare-gallery.jpg',quality:85})
   await page.evaluate(()=>{document.querySelectorAll('#list img').forEach(img=>img.loading='eager')})
   await page.addStyleTag({content:'#list{grid-template-columns:repeat(3,1fr)}'})
   await page.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('#list img'),a=>a.decode())))
   await page.locator('#list').screenshot({path:dir+'group'+i+'.jpg',quality:87})
 }
 await page.setViewportSize({width:390,height:810})
 await page.locator('#tabs button').first().click()
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.close()
 for(const f of [dir+(latest?'r3/previous.html':current?'flight2/prior.html':'Alien-Air-before.html'),'Alien-Air.html']){
   if(!existsSync(f))continue
   const p=await browser.newPage({viewport:{width:1100,height:710}})
   p.on('pageerror',e=>errors.push(e.message.slice(0,250)))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
   await p.goto(pathToFileURL(f).href,{timeout:120000})
   await p.waitForTimeout(2200)
   const stats=await p.evaluate(async()=>{
     const gl=document.querySelector('#scene').getContext('webgl2')
     const ext=gl.getExtension('WEBGL_debug_renderer_info')
     const hardware=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
     const frame=()=>new Promise(r=>requestAnimationFrame(r))
     await frame()
     const start=performance.now(),pixel=new Uint8Array(4)
     for(let i=0;i<60;i++){
       // Force a different orbit angle each frame, even while the coach is waiting.
       if(!i)document.querySelector('[data-cmd="v3"]').click()
       document.querySelector('#scene').dispatchEvent(new WheelEvent('wheel',{deltaY:i%2?-1:1}))
       await frame()
       gl.readPixels(50,50,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
     }
     return {hardware,rate:60000/(performance.now()-start),glError:gl.getError()}
   })
   console.log(f,stats)
   assert.equal(stats.glError,0)
   if(f==='Alien-Air.html'){
     await p.click('#mode')
     await p.waitForSelector('#pickJet')
     assert.equal(await p.locator('#pickJet option').count(),9)
     console.log('dispatch OK')
   }
   await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
