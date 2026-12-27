import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:900}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,160)))
 p.setDefaultTimeout(120000)
 await p.goto(pathToFileURL('preview/flight6.html').href)
 const images=new Set()
 const click=(id,i)=>p.locator('#'+id+' button').nth(i).click()
 async function verify(){
   const src=await p.evaluate(async()=>{
     const img=document.querySelector('#mainpic')
     await img.decode()
     if(img.naturalWidth<1100||document.body.scrollWidth>innerWidth)throw Error('image or layout')
     return img.src
   })
   images.add(src)
 }
 await verify()
 await p.screenshot({path:'preview/rev6/gallery.jpg',quality:89,fullPage:true})
 for(let i=0;i<5;i++){
   await click('groups',i)
   for(let r=0;r<(i===3?4:1);r++){
     if(i===3)await click('options',r)
     const count=await p.locator('#list button').count()
     for(let j=0;j<count;j++){
       await click('list',j)
       await verify()
       if(await p.locator('#compare').isVisible()){
         await click('compare',0);await verify();await click('compare',1)
       }
     }
   }
   console.log(i,images.size)
 }
 await p.setViewportSize({width:390,height:810});await verify()
 assert.equal(errors.length,0)
 console.log('gallery OK, previous and current photos',images.size)
}finally{await browser.close()}
