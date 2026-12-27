import {resampleTerrain} from '../relief-grid.js'
import {footprints,closeScene} from '../detail-tiles.js'
import assert from 'node:assert/strict'
import ports from '../assets/thresholds.json' with {type:'json'}
const size=768,pixels=new Uint8Array(size*size*4)
for(let x=0;x<size;x++)for(let y=0;y<size;y++){
 const v=32768+x+y,p=4*(y*size+x)
 pixels[p]=v>>8;pixels[p+1]=v&255
}
const {h}=resampleTerrain(pixels,size)
for(let i=0;i<h.length;i++)assert(Math.abs((i%513+Math.floor(i/513)+1)*size/513-1-h[i]/4)<.126)
console.log('Elevation interpolation 263169 samples OK')
let count=0
for(const [,,,,runways] of ports)for(const r of runways){
 const [near,path]=footprints(r[1],r[2],r)
 const a=r[3]*Math.PI/180
 for(const [patch,d] of [[near,0],[near,r[5]],[path,-4900]]){
   const [x,y,k]=patch.rect,dx=d*Math.sin(a)-x,dy=-d*Math.cos(a)-y
   assert(dx>0&&dy>0&&dx<k&&dy<k)
 }
 count++
}
console.log(count,'threshold, far end and approach coverage OK')
for(const [lat,lon] of [[79.9,-180],[-79.9,180],[0,0]]){
 const [{jobs}]=footprints(lat,lon)
 for(const [,,url] of jobs){
   const [level,y,x]=url.slice(0,-4).split('/').slice(-3).map(Number)
   assert(x>=0&&x<2**level&&y>=0&&y<2**level)
 }
}
const image={close(){}}
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}}),toDataURL:()=>'ok'})}
globalThis.createImageBitmap=async()=>image
let misses=0
globalThis.fetch=async()=>({ok:misses++>0,blob(){}})
const results=await closeScene(22.57,120.33,['09',0,0,92,6,2900],new AbortController().signal,()=>{})
assert(!results[0]&&results[1])
console.log('Edge wrapping and incomplete source fallback OK')
