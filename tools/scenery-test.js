import {closeView} from './scenery-views.js'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {ports,destinations} from '../journeys.js'
const json=p=>JSON.parse(fs.readFileSync('assets/'+p+'.json'))
const fields={...json('fields'),...json('tour-fields')}
const phase=process.argv[2]||'after',baseline=phase==='before',keys=process.argv.slice(3)
const out='preview/scenery/'+phase+'/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
let p,n=0
try{
 for(const [key,name] of destinations.concat(ports)){
   if(keys.length&&!keys.includes(key))continue
   if(!keys.length&&fs.existsSync(out+key+'-near.jpg')&&process.env.RESUME_SCENERY==='1'&&fs.existsSync(out+key+'.json')&&fs.existsSync(out+key+'.jpg'))continue
   if(n++%7===0){
     await p?.close()
     p=await browser.newPage({viewport:phase==='detail'?{width:1600,height:966}:{width:960,height:580}})
     p.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,175));process.exitCode=1})
     p.on('console',m=>{if(m.type()==='error'||m.text().includes('區域細節未載入')){console.error(m.text().slice(0,530));process.exitCode=1}})
     await p.route('http://localhost/**',r=>{
       const file=new URL(r.request().url()).pathname.slice(1)||'index.html'
       if(file.includes('..'))return r.abort()
       return r.fulfill({path:'/private/tmp/alien-air-inspect8/'+file})
     })
     await p.goto('http://localhost/')
     await p.waitForSelector('#sight strong',{timeout:90000})
   }
   const airport=!!fields[key]
   const t=fields[key]?.filter(r=>r[0]==='terminal').sort((a,b)=>b[4].length-a[4].length)[0]?.[4]
   const target=t?[0,1].map(i=>t.reduce((sum,a)=>sum+a[i],0)/t.length):({ams:[3598,2145],dwc:[1737,2316],abs:[579,2217]})[key]
   const {photo,...info}=await p.evaluate(args=>window.sceneryAudit(args),{key,airport,target,baseline})
   console.log(key,name,info.width,info.detail,info.path,info.inset,info.gl)
   assert.ok(info.width&&info.extent&&info.field===airport&&info.gl===0&&photo.length>12000,key)
   if(!baseline){
     assert.ok(info.detail&&(!airport||info.path),key)
     if(json('city/us-ortho')[key])assert.ok(info.inset,key)
   }
   fs.writeFileSync(out+key+'.jpg',Buffer.from(photo.split(',')[1],'base64'))
   if(!baseline){
     const view=closeView(key,fields[key])
     await p.waitForFunction(()=>window.probeStatus().every(([,size])=>size>0),null,{timeout:20000})
     const result=await p.evaluate(camera=>window.streetAudit(camera),view)
     assert(result.gl===0&&result.photo.length>12000,key+' close-up')
     assert(!airport||result.parts>0,key+' terminal missing')
     info.close={...view,parts:result.parts}
     info.probes=await p.evaluate(()=>window.probeStatus())
     fs.writeFileSync(out+key+'-near.jpg',Buffer.from(result.photo.split(',')[1],'base64'))
   }
   if(['taipei','tpe'].includes(key)&&!baseline){
     const views=key==='tpe'?[
       ['hall',[2405,93,-1070],[2136,17,-935]],
       ['truss',[2318,9,-993],[2225,15,-1017]],
       ['apron',[2080,7,-530],[2132,7,-657]]
     ]:[
       ['balcony',[-124,6,6],[-145,7,-3]],
       ['office',[351,116,41],[277,128,-27]],
       ['frames',[304,147,-1],[273,145,-19]],
       ['roof',[391,308,59],[294,239,-43]],
       ['street',[-105,58,328],[-194,32,237]]
     ]
     for(const [id,eye,look] of views){
       const capture=await p.evaluate(args=>window.streetAudit(args),{eye,look})
       console.log(id,capture.parts)
       assert(capture.parts>0)
       fs.writeFileSync(out+key+'-'+id+'.jpg',Buffer.from(capture.photo.split(',')[1],'base64'))
     }
   }
   if(key==='taipei'&&!baseline){
     await p.evaluate(()=>window.streetAudit({eye:[351,116,41],look:[277,128,-27]}))
     const size=p.viewportSize()
     await p.mouse.dblclick(size.width*.54,size.height*.48)
     await p.waitForFunction(()=>window.hasBuildingFocus(),null,{timeout:4000})
     await p.keyboard.press('Digit6')
     await p.waitForFunction(()=>!window.hasBuildingFocus(),null,{timeout:4000})
     console.log('double-click and reset OK')
   }
   fs.writeFileSync(out+key+'.json',JSON.stringify({...info,name,target}))
 }
}finally{await browser.close()}
