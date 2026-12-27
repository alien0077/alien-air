import fs from 'node:fs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {sights,nearest} from '../sights.js'
import {offset} from '../navigation.js'
assert.equal(new Set(sights.map(v=>v.id)).size,28)
for(const site of sights){
 const s={mode:'ocean',...offset(site,180,50),hdg:0,agl:1000}
 const match=nearest(s)
 assert.equal(match.site.id,site.id);assert.equal(match.clock,12)
 assert(Math.abs(match.distance-50)<.1)
 for(const changes of [{ground:true},{agl:85},{stall:true},{ops:{com:'read',phase:'flight'}},{wx:{warn:true}}])assert(!nearest({...s,...changes}))
}
console.log('28 proximity, bearing and inhibit checks OK')
const js=await build({stdin:{contents:`
import {sightseeing} from './sight-guide.js'
import {sights} from './sights.js'
const guide=sightseeing()
const canvas=document.querySelector('#sight canvas')
window.draw=n=>{
 const site=sights[n]
 guide({mode:'ocean',hdg:0,lat:site.lat,lon:site.lon,agl:5000},0,performance.now(),false)
 const c=document.createElement('canvas');c.width=514;c.height=240
 const g=c.getContext('2d');g.drawImage(canvas,0,0)
 const data=g.getImageData(0,0,514,240).data
 let pixels=0
 for(let i=3;i<data.length;i+=4)if(data[i])pixels++
 const item=document.createElement('div')
 item.append(c,site.title);document.querySelector('main').append(item)
 return [site.id,pixels,canvas.getContext('webgl2').getError()]
}
`,resolveDir:process.cwd()},bundle:true,minify:true,write:false,loader:{'.jpg':'dataurl','.bin':'binary'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1510,height:1625}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e);console.log('ERR',e.message.slice(0,130))})
 await p.setContent('<style>body{background:#0b1922;color:#e4faf6;margin:20px;font:18px system-ui;text-align:center}#game{display:none}main{display:grid;gap:14px;grid-template-columns:repeat(4,1fr)}main div{background:#162c3b;border-radius:10px;padding-bottom:9px;overflow:hidden}canvas{width:100%;display:block;margin-bottom:7px;background:radial-gradient(ellipse at 50% 75%,#516771,#183447 75%)}</style><div id="game"><button id="lineSwitch"></button></div><main></main>')
 await p.addScriptTag({content:js.outputFiles[0].text})
 for(let n=0;n<sights.length;n++){
   const info=await p.evaluate(i=>window.draw(i),n)
   console.log(...info);assert(info[1]>650&&info[2]===0)
 }
 await p.screenshot({path:'preview/rev7/sights.jpg',quality:94,fullPage:true})
 const sprite=await p.evaluate(()=>{
   const card=document.createElement('canvas')
   card.width=4*176;card.height=7*96
   const g=card.getContext('2d')
   document.querySelectorAll('main canvas').forEach((el,i)=>g.drawImage(el,56,0,402,240,i%4*176,Math.floor(i/4)*96,176,96))
   return card.toDataURL('image/webp',.83).split(',')[1]
 })
 fs.writeFileSync('assets/guide.webp',Buffer.from(sprite,'base64'))
 assert.equal(errors.length,0)
}finally{await browser.close()}
