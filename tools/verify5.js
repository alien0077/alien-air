import {readFileSync,existsSync} from 'node:fs'
import {Script} from 'node:vm'
import assert from 'node:assert/strict'
import {services,suitable} from '../navigation.js'
const read=f=>readFileSync(f,'utf8')
const log=name=>read('preview/tests/'+name+'5.log').trim()
const game=read('Alien-Air.html')
new Script(game.match(/<script[^>]*>([\s\S]+?)<\/script>/)[1])
for(const tag of ['WHEEL','RJFF 16L','RCKH 09','RJBB 06R','deckB779','deckA388','deckA35K','deckKeys','ANTI-SKID RELEASE'])assert(game.includes(tag),tag)
console.log(Buffer.byteLength(game),'bytes. Compiled script & feature IDs OK')
for(const [name,expected] of [['coverage',151],['regional-weather',756],['quick',151]]){
 const lines=log(name).split('\n'),visited=new Set()
 for(const line of lines){
   const quick=name==='quick',[x,y,z]=line.split(' ')
   assert(line.includes(quick?'降落成功':'park 航班完成'),line)
   const k=quick?x+'-'+y:y+'-'+x
   visited.add(name==='regional-weather'?k+'-'+z:k)
 }
 assert.equal(visited.size,expected)
 assert.equal(lines.length,expected)
 for(let i=0;i<services.length;i++)for(let j=0;j<9;j++){
   if(name==='regional-weather'){
     if(i>=6)for(let w=0;w<7;w++)assert(visited.has(i+'-'+j+'-'+w))
   }else if(suitable(i,j))assert(visited.has(i+'-'+j))
 }
 console.log(name,expected,'unique combinations OK')
}
const chrome=log('front')
for(let i=0;i<9;i++)assert(chrome.includes('hit-test '+i+' []'))
for(const item of ['VAPP','跑道剩餘','航班完成','verified stand','GS 0 kt'])assert.equal(log('arrivals').split(item).length-1,4)
for(const item of ['front','arrivals','visual','world','gallery'])assert(!/Error|^ERR/m.test(log(item)),item)
assert(log('world-physics').includes('passed: 8792'))
console.log('Nine cockpit hit tests, four gate arrivals, 8792 flat runways OK')
for(const path of ['README.md','preview/第五版驗收.md','preview/flight5.html']){
 const dir=path.substring(0,path.lastIndexOf('/')+1)
 for(const [,link] of read(path).matchAll(/(?:\]\(|href=")([^")]+)[")]/g)){
   if(!link.startsWith('http')&&!link.includes("'"))assert(existsSync(dir+link),link)
 }
}
console.log('Local links OK')
