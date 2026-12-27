import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:820}})
 const issues=[]
 p.on('pageerror',e=>{console.error(e.message);issues.push(e.message)})
 const shot=async name=>{await p.waitForTimeout(360);await p.screenshot({path:'preview/rev8/brand/'+name+'.jpg',quality:94})}
 await p.route('http://localhost/**',r=>r.fulfill({path:'/private/tmp/alien-air-inspect8/'+(new URL(r.request().url()).pathname.slice(1)||'index.html')}))
 await p.goto('http://localhost/')
 await p.waitForSelector('#sight strong')
 assert.match(await p.title(),/^Alien Air/)
 await p.waitForSelector('#brand svg[aria-label="Alien Air"]')
 for(const width of [320,360,390,420,430,550,740,768,900,920,1024,1200,1360]){
   await p.setViewportSize({width,height:820})
   const gap=await p.evaluate(()=>{
    const [brand,views,tools]=['#brand','#views','.tools'].map(q=>document.querySelector(q).getBoundingClientRect())
    return [brand.width,views.left-brand.right,tools.left-views.right].map(Math.round)
   })
   console.log(width,...gap)
   if(!gap[0]||Math.min(gap[1],gap[2])<0)issues.push('header '+width)
 }
 await p.evaluate(()=>window.sampleScene('gate'))
 await p.click('#stations [data-op="tab-brief"]')
 await p.waitForSelector('.paper svg[aria-label="Alien Air"]')
 await shot('release')
 if(!process.argv.includes('--layout')){
   for(const i of [5,1,3,4,0,2,6,7,8]){
     for(const side of [1,-1]){
       const model=await p.evaluate(([i,side])=>window.brandScene(i,side),[i,side])
       await shot('fleet-'+i+(side>0?'-r':'-l'))
       console.log(model,side)
     }
   }
   await p.goto(pathToFileURL(resolve('Alien-Air.html')).href,{timeout:90000})
   await p.waitForSelector('#brand svg[aria-label="Alien Air"]')
   await p.waitForSelector('#sight strong',{timeout:60000})
   assert.match(await p.title(),/^Alien Air/)
   await shot('standalone')
 }
 assert.deepEqual(issues,[])
}finally{await browser.close()}
