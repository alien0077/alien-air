import {facadeUV,paintWalls} from '../facades.js'
import assert from 'node:assert/strict'
const canvas=()=>{
 const context={count:0,fillRect(x,y,w,h){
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
 facadeUV(uv,b,l,13*l,-b*7.5)
 const [x,y,u,,a,v]=uv
 assert(x>=0&&u>x&&a===u&&v>y&&uv.length===8)
 assert(u<=Math.floor(x*4)/4+.25)
 variants.add(Math.floor(x*4))
}
assert.equal(variants.size,4)
console.log('Texture commands',day.getContext().count,lit.getContext().count,'/ 14250 facade UV checks for four bands OK')
