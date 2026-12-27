import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import places from '../places.json' with {type:'json'}
import airports from '../airports.json' with {type:'json'}
import parts from '../assets/models/parts.json' with {type:'json'}
const bytes=fs.readFileSync('assets/models/parts.bin')
let next=0
for(const [name,[start,n,m]] of Object.entries(parts)){
 assert.equal(start,next)
 assert.equal(m%3,0)
 next=start+n*16+m*2
 for(let i=start+n*16;i<next;i+=2)assert(bytes.readUInt16LE(i)<n)
 for(let i=start;i<start+n*16;i+=16){
   const len=Math.hypot(...[6,7,8].map(x=>bytes.readInt8(i+x)/127))
   assert(Math.abs(len-1)<.018,name+' normal '+i)
 }
 console.log(name,n,m/3)
}
assert.equal(next,bytes.length)
let total=0,roads=0,supplemental=0
for(const [k] of [...places,...airports]){
 const file='assets/city/'+k
 const r=JSON.parse(gunzipSync(fs.readFileSync(file+'.bin')))
 assert.equal(r.bounds.length,3);assert(r.bounds[2]>3000)
 assert(fs.statSync(file+'.jpg').size>1000)
 if(airports.some(([key])=>key===k)||k==='tpe')assert(fs.statSync(file+'-path.jpg').size>1000)
 assert.equal(fs.statSync('assets/'+k+'.bin').size,513*513*2)
 for(const b of r.buildings){assert(b.length>=8&&b.length%2===0&&b[0]>b[1]&&b.every(Number.isFinite))}
 for(const p of [...r.roads,...r.trees,...r.water])assert(p.length%2===0&&p.every(Number.isFinite))
 const packed=r.outlines||[]
 let j=0
 while(j<packed.length){
   const n=packed[j++],h=packed[j++]
   assert(n>=3&&h>0&&h<=32)
   for(let i=0;i<n*2;i++)assert(Number.isInteger(packed[j++]))
   supplemental++
 }
 assert.equal(j,packed.length)
 total+=r.buildings.length;roads+=r.roads.length
 console.log(k,r.buildings.length,r.roads.length)
}
console.log({total,roads,supplemental})
