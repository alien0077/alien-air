import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const read=f=>fs.readFileSync(f,'utf8')
const dir='/private/tmp/alien-air-ref/flight2/'
fs.mkdirSync(dir,{recursive:true})
const hook=`
window.groundFixture=(idx,phase)=>{
 fullFlight(briefing(idx,0,0,130,3200),'09:15')
 paused=true
 Object.assign(s.ops,{read:true,checked:true,panel:'console',phase,exec:true})
 Object.assign(s.ops.sw,{bat:true,gen:true,nav:true,irs:true})
 s.ops.eng.fill(1);s.ops.service.clear=10
 s.throttle=phase==='taxi'?0:20;s.brake=false;s.lnav=s.ap=s.at=false;s.gearPos=1
 if(phase==='flight'){s.ops.announced=true;s.ground=false;s.h=s.agl=1500}
 stations.draw();guidance(s)
}
window.positionReport=()=>[s.throttle,s.flap,s.flapPos,s.spoiler,s.ops.sw.light||false,s.levers]
window.travel=()=>{actuate(s,1);stations.draw()}
window.auto=()=>{s.lnav=true;stations.draw()}
`
const {outputFiles}=await build({stdin:{contents:read('game.js')+hook,resolveDir:process.cwd()},bundle:true,minify:true,write:false,loader:{'.mp3':'dataurl','.jpg':'dataurl','.bin':'binary','.md':'text'},target:'es2021'})
fs.writeFileSync(dir+'hardware.html',read('index.html').replace('/*style*/',()=>read('ui.css')+read('systems.css')).replace('/*js*/',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const page=await browser.newPage({viewport:{width:1360,height:850}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message.slice(0,250)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
const op=k=>page.locator('[data-op="'+k+'"]').first().click()
const report=()=>page.evaluate(()=>window.positionReport())
async function drag(sel,start,end){
 const el=page.locator(sel);await el.scrollIntoViewIfNeeded()
 const box=await el.boundingBox()
 const x=box.x+box.width/2,y=box.y
 assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y+box.height*start]),sel.slice(1))
 await page.mouse.move(x,y+box.height*start);await page.mouse.down()
 await page.mouse.move(x,y+box.height*end,{steps:6});await page.mouse.up()
}
try{
 await page.goto(pathToFileURL(dir+'hardware.html').href,{timeout:100000})
 for(const idx of [5,8]){
   await page.evaluate(i=>window.groundFixture(i,'taxi'),idx)
   await page.waitForSelector('.mechanisms')
   assert.equal(await page.locator('[data-track="lever"]').count(),idx===5?2:4)
   await drag('#lever',.98,.42)
   const v=await report();console.log('taxi',idx,v)
   await page.waitForFunction(()=>!document.querySelector('[data-op="taxiPower"].todo'))
   assert(v[0]>50&&v[0]<68)
   await op('sync')
   await drag('#engine0',.4,.18)
   const powers=(await report())[5]
   console.log('split',idx,powers)
   assert.equal(powers.length,idx===5?2:4)
   assert(powers[0]>76&&powers.slice(1).every(x=>x===v[0]))
   await page.waitForTimeout(550)
   await page.screenshot({path:'preview/rev3/split'+idx+'.jpg',quality:92})
   await op('sync')
   assert.equal((await report())[5],null)
   await drag('#flapHandle',.01,.98)
   assert.equal((await report())[1],0)
   await op('tab-roof');await op('light')
   assert.equal((await report())[4],true)
   await op('tab-fmc');await op('page1')
   const t=await page.locator('.legRows').innerText()
   assert(t.includes('DEP'));await op('nextLeg')
   assert.notEqual(await page.locator('.legRows').innerText(),t)
   await op('activeLeg');assert.equal(await page.locator('.legRows').innerText(),t)
   await op('page2');assert((await page.locator('.perf').innerText()).includes('KSFO'))
   await op('page3');assert((await page.locator('.perf').innerText()).includes('V1'))
   await page.evaluate(i=>window.groundFixture(i,'flight'),idx)
   await drag('#flapHandle',.01,.98)
   await drag('#speedbrake',.01,.98)
   await page.evaluate(()=>window.travel())
   const a=await report();console.log('manual',idx,a)
   assert(a[1]===3&&a[2]>0&&a[2]<.13&&a[3])
   await page.evaluate(()=>window.auto());await drag('#lever',.8,.12)
   assert.equal((await report())[0],a[0])
 }
 for(const size of [{width:1024,height:740},{width:390,height:844}]){
   await page.setViewportSize(size)
   for(const k of ['roof','console','fmc']){
     await op('tab-'+k)
     const extra=await page.locator('#unit').evaluate(el=>el.scrollWidth-el.clientWidth)
     console.log(k,size.width,extra)
     assert(extra<=1)
   }
 }
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await browser.close()}
