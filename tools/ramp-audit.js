import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const dir='preview/scenery/'+(process.argv[2]||'ramp')+'/'
fs.mkdirSync(dir,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1080,height:650}})
 p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,530));process.exitCode=1}})
 await p.route('http://localhost/**',r=>r.fulfill({path:'/private/tmp/alien-air-inspect8/'+(new URL(r.request().url()).pathname.slice(1)||'index.html')}))
 await p.goto('http://localhost/')
 await p.waitForSelector('#sight strong',{timeout:90000})
 await p.evaluate(()=>window.sampleScene('gate'))
 for(const [id,name,t] of [['face','face'],['walk','walk',7.4],['crew','crew'],['reach','reach',35.125],['bags','bags'],['lift','lift'],['rising','lift',17],['fuel','fuel'],['tug','tug'],['pin','pin']]){
   const {gl,count,photo}=await p.evaluate(([name,t])=>window.rampInspect(name,t),[name,t])
   console.log(id,count,gl)
   assert.equal(gl,0)
   assert(photo.length>12000)
   fs.writeFileSync(dir+id+'.jpg',Buffer.from(photo.split(',')[1],'base64'))
 }
 const result=await p.evaluate(()=>window.rampMotion())
 fs.writeFileSync(dir+'motion.json',JSON.stringify(result,null,2))
 const {faces,steps}=result
 assert(result.overBelt>0&&result.minGap>0,'Arm or glove intersects the belt, gap '+result.minGap)
 assert(faces.every(n=>n>6000),'Missing crew face or incorrect texture orientation')
 assert(steps.every(v=>!v.invalid&&v.hose===(v.time>=15&&!v.clear)),'Invalid transform or disconnected fuel line')
 const [start,mid,parked,stop,,,,reach,rest,,last]=steps
 assert(start.x>mid.x&&mid.x>parked.x)
 assert(Math.abs((start.angle-mid.angle)*.48-(start.x-mid.x))<1e-6)
 assert.equal(stop.angle,rest.angle)
 assert.equal(mid.worker[0],parked.worker[0])
 assert(mid.worker[2]>parked.worker[2]&&parked.worker[2]===rest.worker[2])
 assert(Math.abs(reach.arm-rest.arm)>.12&&rest.onDuty===3)
 assert(!last.truck&&!last.onDuty)
 console.log('Four faces, walk, reach, wheel travel, hose and departure OK')
}finally{await browser.close()}
