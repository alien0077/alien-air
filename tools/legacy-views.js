import fs from 'node:fs'
import {chromium} from 'playwright-core'
const dir='/private/tmp/alien-air-ref/'
const name=dir+'test-before.html'
const old=fs.readFileSync(name,'utf8')
const a=old.lastIndexOf('if(t==="takeoff")'),b=old.lastIndexOf('else if(t==="city")')
if(a<0||b<=a)throw Error('需要原始比較檔')
const hook=`if(t==="cruise"){
 PU(0,5);for(let i=0;i<70000&&g.lon<130.685;i++){jo(g);wo(g,g.mode==='ocean'?.2:1/60,Vo(g,U),_2.height)}
 A7(['ocean','航路巡航','美國','']);B3(3);P3=-.4;t3=1.33;L2=1.28;console.log(g.lat,g.lon,g.h,g.nav.phase)
}else if(t==='touchdown'){
 PU(5,5);for(let i=0;i<200000&&!g.touch&&!g.end;i++){jo(g);wo(g,g.mode==='ocean'?.2:1/60,Vo(g,U),()=>g.mode==='ocean'?0:g.elev)}
 A7(g.nav.row);B3(3);P3=.88;t3=.19;L2=1.16;console.log(g.lat,g.lon,g.h,g.touch)
}else `
fs.writeFileSync(dir+'legacy.html',old.slice(0,a)+hook+old.slice(a))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1360,height:850}})
 p.on('console',m=>console.log(m.text().slice(0,160)))
 await p.goto('file://'+dir+'legacy.html')
 for(const name of ['cruise','touchdown']){
   console.log(name,await p.evaluate(n=>window.shot(n),name))
   await p.waitForTimeout(400)
   await p.screenshot({path:'preview/before/'+name+'.jpg',quality:91})
 }
}finally{await browser.close()}
