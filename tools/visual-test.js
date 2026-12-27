import {build} from 'esbuild'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const stage=process.argv[2]||'after'
const dir='/private/tmp/alien-air-ref/'
const read=f=>fs.readFileSync(f,'utf8')
const hook=`
import {position} from './taxi.js'
window.compareDesk=async()=>{
 const gl=renderer.getContext()
 const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
 const draw=(enable)=>{
   const a=renderer.setScissorTest
   if(!enable)renderer.setScissorTest=()=>{}
   render(performance.now())
   const data=new Uint8Array(width*height*4)
   gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data)
   renderer.setScissorTest=a
   return data
 }
 draw(true)
 const full=draw(false),part=draw(true)
 let changed=0
 for(let i=0;i<part.length;i+=4)if(part[i]!==full[i]||part[i+1]!==full[i+1]||part[i+2]!==full[i+2])changed++
 return {width,height,changed}
}
window.auditFrames=async(full=false)=>{
 const orig=renderer.setScissorTest
 if(full)renderer.setScissorTest=()=>{}
 const gl=renderer.getContext(),pixel=new Uint8Array(4)
 const start=performance.now(),times=[]
 for(let j=0;j<60;j++){
   const t=performance.now()
   await new Promise(r=>requestAnimationFrame(r))
   yaw+=j%2?.001:-.001
   render(performance.now());gl.readPixels(50,50,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   times.push(performance.now()-t)
 }
 renderer.setScissorTest=orig
 const rate=60000/(performance.now()-start)
 return {rate,frame95ms:times.sort((a,b)=>a-b)[56],glError:gl.getError()}
}
window.shot=async k=>{
 const zero={pitch:0,yaw:0,roll:0}
 if(document.querySelector('#pilots'))document.querySelector('#pilots').hidden=true
 if((k.startsWith('jet')||k==='approach')&&showLines())document.querySelector('#lineSwitch').click()
 if(/^(roof|console|fmc|legs|perf|prog)[0-9]$/.test(k)){
   const id=Number(k.slice(-1))
   fullFlight(briefing(id,5,0,145,3000),'13:30')
   const o=s.ops
   o.read=o.checked=true;o.panel=k.slice(0,-1)
   o.page=({legs:1,prog:2,perf:3})[o.panel]||0
   if(o.page)o.panel='fmc'
   Object.assign(o.sw,{bat:true,gpu:true,irs:true,nav:true,pump:true})
   o.service.time=32
   s.time=32
   if(o.panel==='fmc'){o.values=o.b.entries.slice(0,4).map(t=>t[2]);o.selected=4}
   if(o.panel==='console'){
     o.exec=true;o.phase='taxi';o.sw.gen=true;o.sw.gpu=false;o.eng.fill(1);o.service.clear=10
     s.flap=s.flapPos=1;s.throttle=21;s.brake=false
   }
   stations.draw()
 }else if(k==='cruise'||k==='touchdown'){
   const high=k==='cruise'
   routeStart(high?0:5,5)
   for(let i=0;i<200000&&!s.end&&(high?s.lon<130.685:!s.touch);i++){
     direct(s);tick(s,s.mode==='ocean'?.2:1/60,pilot(s,zero),()=>s.mode==='ocean'?0:s.elev)
   }
   if(high){patchRoute();camera(3);yaw=-.4;tilt=1.33;zoom=1.28}
   else{changeRegion(s.nav.row);camera(3);yaw=.88;tilt=.19;zoom=1.16}
   console.log(s.lat,s.lon,s.h,s.nav.phase)
   if(high?(s.nav.phase!=='巡航'||row[0]!=='kumamoto'):!s.touch)throw Error(k)
 }else if(k==='inspectEngine'||k==='pilot'||k.startsWith('fan')){
   fullFlight(briefing(k.startsWith('fan')?Number(k.slice(3)):5,5,0,237,6000),'13:30')
   const o=s.ops;o.panel='front';o.read=true;o.checkIndex=2
   if(k==='pilot'){o.checked=true;o.sw.bat=o.sw.gpu=true;crew(s,1,false)}
 }else if(k.startsWith('nose')){
   fullFlight(briefing(Number(k.slice(4)),5,0,140,3000),'13:30')
   const o=s.ops;o.read=true;o.panel='front';o.checkIndex=0
 }else if(k.startsWith('cockpit')){
   load(1,+k.slice(7),'takeoff',false);camera(1)
 }else if(k.startsWith('wx')){
   load(1,5,'land',false);camera(3);yaw=.32;tilt=.18;zoom=1.19
   setWeather(s,Number(k.slice(2)));atmos(s,1/60)
 }else if(k.startsWith('jet')){
   load(1,+k.slice(3),'takeoff',false);camera(3);yaw=2.34;tilt=.13;zoom=1.03
 }else if(k.startsWith('site')){
   const site=+k.slice(4)
   load(site,5,'tour',false)
   camera(5)
 }else if(k.startsWith('field')){
   load(20+Number(k.slice(5)),5,'land',false);camera(5);zoom=.62;tilt=.58
 }else if(k==='takeoff'){
   routeStart(5,5)
   for(let i=0;i<4200&&s.agl<116;i++){
     direct(s);tick(s,1/60,pilot(s,zero),w.height)
   }
   camera(3);yaw=.69;tilt=.37;zoom=1.22
 }else if(k==='city'){
   routeStart(5,5);changeRegion(['ocean','航路巡航','日本',''])
   Object.assign(s,{mode:'ocean',ground:false,h:2820,agl:2820,x:0,z:0,lat:35.91095,lon:139.52522,hdg:60,spd:241,v:144,pitch:1,bank:-12,time:9480,gear:false,gearPos:0,flap:0,flapPos:0})
   Object.assign(s.nav,{next:3,left:109000,bearing:60,dist:16000,phase:'下降'})
   patchRoute()
   camera(3);yaw=-.48;tilt=.93;zoom=1.3
 }else if(k==='approach'){
   load(21,5,'land',false);camera(3);yaw=-.28;tilt=.34;zoom=1.34
 }else if(k==='ground'){
   load(1,5,'takeoff',false);camera(3);yaw=1.12;tilt=.092;zoom=1.24
 }else if(k==='deck'){
   load(1,5,'takeoff',false);camera(1)
 }else if(k==='airfield'){
   load(1,5,'takeoff',false);camera(5);zoom=.46;tilt=.48
 }else if(k==='rio'){
   load(0,5,'tour',false);camera(3);yaw=.38;tilt=.5;zoom=1.14
 }else if(['belt','crew','board','food','fuel'].includes(k)){
   fullFlight(briefing(5,5,0,237,6000),'13:30')
   const o=s.ops;o.read=o.checked=o.exec=true;o.panel=k!=='crew'?'fmc':'front'
   o.service.time=41;s.time=41
   if(k==='board'){o.phase='boarding';o.elapsed=11}
   if(k==='crew'){o.phase='start';o.pin=true;o.service.clear=10;o.elapsed=5}
 }else if(k==='airport'){
   load(25,5,'land',false);camera(5);zoom=.52;tilt=.56
 }
 s.startHour=(k==='wx0'?17.52:k==='wx1'?21:k==='wx2'?6.4:13)-s.time/3600;s.clockLon=s.lon
 paused=true;stamp=''
 await w.group.userData.ready
 await new Promise(r=>setTimeout(r,850))
 render(performance.now())
 if(k==='pilot'){crew(s,1,false);document.querySelector('#pilots').hidden=false}
 if(['belt','food','fuel','board'].includes(k)){
   document.querySelectorAll('#service div button')[['belt','food','fuel','','board'].indexOf(k)].click()
   render(performance.now())
   document.querySelector('#service').classList.add('large')
 }
 return [Math.round(s.agl),renderer.info.render.calls,renderer.info.render.triangles]
}
`
const code=await build({stdin:{contents:read('game.js')+hook+read('tools/arrival-hook.txt'),resolveDir:process.cwd()},bundle:true,minify:true,write:false,loader:{'.mp3':'dataurl','.jpg':'dataurl','.bin':'binary','.md':'text'},target:'es2021'})
if(!process.env.SAVED_FIXTURE)fs.writeFileSync(dir+'test-'+stage+'.html',read('index.html').replace('/*style*/',()=>read('ui.css')+read('systems.css')).replace('/*js*/',()=>code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
const p=await browser.newPage({viewport:{width:1360,height:850}})
p.setDefaultTimeout(180000)
p.on('pageerror',e=>{console.log('ERR',e.message.slice(0,350));process.exitCode=1})
p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,320));process.exitCode=1}})
try{
 await p.goto(pathToFileURL(dir+'test-'+stage+'.html').href,{timeout:120000})
 if(process.env.AUDIT)await p.setViewportSize({width:1100,height:710})
 for(const name of process.argv.length>3?process.argv.slice(3):['takeoff','cruise','city','approach','touchdown','ground','airfield','deck','belt','crew','rio','airport','board','food','fuel']){
   if(name.startsWith('arrival')){
     const prefix=name.slice(7)
     const route=prefix?Number(prefix):5
     for(const step of ['final','contact',...(['rev5','rev6'].includes(stage)?['rollout']:[]),'inbound','docking','park']){
       const stats=await p.evaluate(([n,i])=>window.arrival(n,i),[step,route])
       if(['rev5','rev6'].includes(stage)&&['final','rollout'].includes(step)){
         const hint=await p.locator('#trainer').innerText()
         console.log('phase hint',hint.replaceAll('\n',' '))
         if(!hint.includes(step==='final'?'VAPP':'跑道剩餘'))throw Error(hint)
       }
       if(step==='docking'&&!(stats.cue?.range>17&&stats.cue.range<=18))throw Error('docking cue unavailable')
       if(step==='park'){
         const gs=await p.locator('#spd em').textContent()
         if(stats.cue?.code!=='STOP'||!stats.brake||stats.dist>=1||gs!=='GS 0 kt')throw Error('parking '+JSON.stringify(stats)+' '+gs)
         console.log('verified stand',stats.stand,gs)
       }
       console.log(stats)
       await p.waitForTimeout(400)
       await p.screenshot({path:'preview/'+stage+'/'+prefix+step+'.jpg',quality:91})
     }
     for(const op of ['tab-console','cut','tab-roof','beacon','belts','tab-console','door']){
       await p.locator('[data-op="'+op+'"]').first().click({timeout:180000})
       console.log('click',op)
     }
     await p.waitForSelector('#modal:not([hidden]) h1')
     const result=await p.locator('#content').innerText()
     if(!result.includes('航班完成'))throw Error(result)
     console.log(result)
     await p.screenshot({path:'preview/'+stage+'/'+prefix+'fullEnd.jpg',quality:91})
     await p.click('[data-id="reset"]')
     continue
   }
   const stats=await p.evaluate(n=>window.shot(n),name)
   await p.waitForTimeout(350)
   if(name==='pilot')await p.evaluate(()=>{document.querySelector('#pilots').hidden=false})
   await p.screenshot({path:'preview/'+stage+'/'+name+'.jpg',quality:91})
   console.log(name,...stats)
   if(process.env.PIXEL){
     console.log('pixels',name,await p.evaluate(()=>window.compareDesk()))
     if(name==='cockpit5')for(const old of [true,false,false,true]){
       console.log('full render',old,await p.evaluate(v=>window.auditFrames(v),old))
     }
   }
   if(process.env.FPS){
     const result=await p.evaluate(()=>window.auditFrames())
     console.log(name,result)
     if(result.glError)throw Error('WebGL error')
   }
 }
}finally{await browser.close()}
