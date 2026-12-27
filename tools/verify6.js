import {readFileSync,existsSync} from 'node:fs'
import {Script} from 'node:vm'
import assert from 'node:assert/strict'
import {services,suitable} from '../navigation.js'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {build} from 'esbuild'
const bin=await build({entryPoints:['taipei101.js'],platform:'node',format:'esm',bundle:true,write:false,loader:{'.jpg':'dataurl','.bin':'binary'}})
const {taipei101}=await import('data:text/javascript;base64,'+Buffer.from(bin.outputFiles[0].contents).toString('base64'))
const read=f=>readFileSync(f,'utf8')
const game=read('Alien-Air.html')
new Script(game.match(/<script[^>]*>([\s\S]+?)<\/script>/)[1])
for(const str of ['taipei','sightSwitch','backupPanel','GEAR','STEER ','RJFF 16L','RCKH 09','RJBB 06R'])assert(game.includes(str),str)
const city=JSON.parse(gunzipSync(readFileSync('assets/city/taipei.bin')))
assert.equal(city.buildings.length,14500)
assert.equal(Object.values(city.courts).flat().length,231)
assert.equal(read('preview/tests/sights6b.log').trim().split('\n').length,16)
for(const detail of [true,false]){
 const object=taipei101(detail)
 const bounds=new T.Box3().setFromObject(object)
 assert(Math.abs(bounds.max.y-508)<.01)
 let tris=0
 object.traverse(o=>{if(o.geometry)tris+=o.geometry.index.count/3*(o.count||1)})
 console.log('Taipei 101',detail?'near':'far',bounds.max.y.toFixed(2),'m',tris,'triangles')
}
console.log(Buffer.byteLength(game),'bytes, syntax and identifiers OK')
const log=name=>read('preview/tests/'+name+'.log').trim()
for(const name of ['gallery6','front6','arrivals6','contact6','rigid6','wheels6','physics6','visual6','tower6b','closeup6','sights6b']){
 assert(!/Error|^ERR/m.test(log(name)),name)
}
assert(log('gallery6').includes('gallery OK'))
assert(log('tower6b').includes('OK rotation'))
for(let i=0;i<9;i++){
 assert(log('front6').includes('hit-test '+i+' []'))
 assert(log('front6').includes('baro '+i+' '))
 assert(log('contact6').includes(i+' both sides'))
}
for(const item of ['VAPP','跑道剩餘','航班完成','verified stand','GS 0 kt'])assert.equal(log('arrivals6').split(item).length-1,4)
for(const path of ['README.md','preview/第六版驗收.md','preview/flight6.html']){
 const dir=path.substring(0,path.lastIndexOf('/')+1)
 for(const [,link] of read(path).matchAll(/(?:\]\(|href=")([^")]+)[")]/g)){
   if(!link.startsWith('http')&&!link.includes("'"))assert(existsSync(dir+link),link)
 }
}
console.log('9 cockpits, 4 gate arrivals, 15 sights, local links OK')
for(const [name,max] of [['coverage6',151],['regional-weather6',756]]){
 const lines=log(name).split('\n'),visited=new Set()
 for(const line of lines){
   const [j,i,w]=line.split(' ').map(Number)
   assert(line.includes('park 航班完成'),line)
   assert(suitable(i,j)&&services[i]&&j<9&&w<7)
   visited.add(i+'-'+j+(name==='coverage6'?'':'-'+w))
 }
 assert.equal(visited.size,lines.length)
 assert.equal(visited.size,max)
 console.log(name,visited.size,'of',max,visited.size===max?'complete':'partial')
}
