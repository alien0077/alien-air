// Browser QA fixture. Render specific instants without waiting for a real-time flight.
import {build} from 'esbuild'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='/private/tmp/alien-air-ref/'
fs.mkdirSync(dir,{recursive:true})
const read=f=>fs.readFileSync(f,'utf8')
const hook=`
import {position} from './taxi.js'
window.hold=()=>{
 fullFlight(briefing(5,5,5,237,6000),'19:00')
 const o=s.ops
 o.read=o.checked=o.exec=true
 Object.assign(o.sw,{bat:true,gen:true,nav:true,taxi:true,wxr:true,beacon:true})
 o.eng=[1,1];o.panel='front';o.phase='hold';o.r.at=o.r.hold
 position(s,o.r,o.r.at)
 s.fuel=30000;s.m=188000;s.flap=s.flapPos=1;s.nav.phase='等待點'
}
window.pin=()=>{
 const o=s.ops
 o.phase='start';o.pin=true;o.elapsed=5;o.panel='front';o.service.clear=10
}
window.scenario=(id,h)=>{
 load(1,8,'land',false)
 timeInput(s,h)
 setWeather(s,id);atmos(s,.01)
 s.ap=s.at=s.app=true
}
window.alarmTest=()=>{
 const w={height:()=>400}
 const p={hdg:0,x:20,z:0,h:450,agl:150,vs:-3,v:80,mode:'tour',gearPos:1}
 const results=[]
 for(const [key,a] of Object.entries({pull:{},stall:{stall:true},gear:{gearPos:0,vs:-7},speed:{spd:380},impact:{end:'碰觸地形'},sink:{vs:-10,h:1000},bump:{wx:{severity:1},h:2000},config:{ground:true,spd:83,flapPos:0}})){
   warnings({...p,...a},w)
   results.push(document.querySelector('#caution').textContent)
 }
 return results
}
`
const code=await build({stdin:{contents:read('game.js')+hook,resolveDir:process.cwd()},bundle:true,minify:true,write:false,loader:{'.mp3':'dataurl','.jpg':'dataurl','.bin':'binary','.md':'text'},target:'es2021'})
fs.writeFileSync(dir+'scenario.html',read('index.html').replace('/*style*/',()=>read('ui.css')+read('systems.css')).replace('/*js*/',()=>code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const p=await browser.newPage({viewport:{width:1280,height:800}})
p.on('pageerror',e=>{console.log('ERR',e.message.slice(0,350));process.exitCode=1})
p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,320));process.exitCode=1}})
await p.addInitScript(()=>{
 const start=OscillatorNode.prototype.start
 window.tones=0
 OscillatorNode.prototype.start=function(...a){window.tones++;return start.apply(this,a)}
})
const pic=async name=>{await p.waitForTimeout(800);await p.screenshot({path:dir+name+'.jpg',quality:91});console.log(name)}
try{
 await p.goto(pathToFileURL(dir+'scenario.html').href)
 await p.click('#settings');await p.click('#testTone');await p.click('#close')
 await p.evaluate(()=>window.hold());await pic('stopbar')
 await p.evaluate(()=>window.pin());await pic('wave');await p.click('#walk button.active');await p.click('[data-op="tab-front"]')
 await p.click('#lineSwitch');await p.click('[data-op="tab-roof"]')
 await p.click('[data-op="landing"]')
 await p.waitForTimeout(245)
 await p.screenshot({path:dir+'hand.jpg'})
 await p.click('[data-op="tab-front"]')
 const alerts=await p.evaluate(()=>window.alarmTest())
 console.log(alerts)
 assert.equal(new Set(alerts).size,8)
 const tones=await p.evaluate(()=>window.tones);console.log('oscillators',tones);assert(tones>=24)
 for(const [id,time,n] of [[4,'09:00','snow'],[2,'06:10','fog'],[3,'15:20','rain'],[0,'12:00','noon'],[0,'17:38','gold'],[0,'21:20','night']]){
   await p.evaluate(([i,h])=>window.scenario(i,h),[id,time]);await pic(n)
 }
}finally{await browser.close()}
