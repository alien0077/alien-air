import {wallGrid} from '../window-grid.js'
import {paintWalls} from '../facades.js'
import assert from 'node:assert/strict'
const canvas=()=>{
 const context={count:0,createLinearGradient(){return {addColorStop(){}}},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},fillRect(x,y,w,h){
    assert(x>=0&&y>=0&&x+w<=2048&&y+h<=576)
    this.count++
 }}
 return {width:2048,height:576,getContext:()=>context}
}
const day=canvas(),lit=canvas()
paintWalls(day,lit)
const variants=new Set()
for(let l=1;l<=150;l++)for(let b=1;b<=95;b++){
 const uv=[]
 const {bays,kind}=wallGrid(uv,b,l,13*l,-b*7.5)
 const [x,y,u,,a,v]=uv
 assert(x>=0&&u>x&&a===u&&v>y&&uv.length===8)
 assert.equal(u-x,bays)
 assert.equal(v-y,l)
 assert.equal(Math.floor(u/1024),kind)
 variants.add(kind)
}
assert.equal(variants.size,6)
console.log('Texture commands',day.getContext().count,lit.getContext().count,'/ 14250 facade UV checks for six window layouts OK')
