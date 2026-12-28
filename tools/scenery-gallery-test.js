import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1200,height:858}})
 page.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await page.goto(pathToFileURL('preview/scenery/index.html').href)
 await page.waitForSelector('#now[src="review/taipei.jpg"]')
 await page.screenshot({path:'preview/scenery/compare.jpg',quality:92})
 await page.locator('input').fill('70')
 assert.equal(await page.locator('#line').evaluate(e=>e.style.left),'70%')
 for(const [group,key] of [['內建機場','tpe'],['街景與航廈','taipei-frames'],['地勤與車輛','face']]){
   await page.selectOption('#group',group)
   await page.waitForFunction(k=>document.querySelector('#scene').value===k,key)
 }
 await page.click('#next')
 await page.waitForSelector('#now[src="ramp/pin.jpg"]')
 await page.setViewportSize({width:375,height:730})
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 const count=await page.evaluate(async()=>{
   const urls=shots.flatMap(s=>[s.file,s.before,s.old]).filter(Boolean)
   for(const src of urls){
     const img=new Image()
     img.src=src
     await img.decode()
     if(!img.naturalWidth)throw Error(src)
   }
   return urls.length
 })
 await page.setViewportSize({width:1200,height:890})
 const total=await page.evaluate(()=>shots.length)
 for(let index=0;index*24<total;index++){
   const offset=index*24
   await page.evaluate(async start=>{
     const wall=document.createElement('div')
     wall.style.cssText='position:absolute;inset:0;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:#0b171f;font-size:13px'
     document.body.replaceChildren(wall)
     for(const shot of shots.slice(start,start+24)){
       const tile=document.createElement('div'),img=new Image()
       img.src=shot.file
       tile.append(img,shot.name)
       wall.append(tile)
       await img.decode()
     }
   },offset)
   await page.screenshot({path:'preview/scenery/overview-'+index+'.jpg',fullPage:true,quality:87})
 }
 console.log(count,'gallery files decoded, navigation, comparison and mobile width OK')
}finally{await browser.close()}
