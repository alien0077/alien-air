import {create,tick,engage,strip} from '../physics.js'
import airports from '../assets/thresholds.json' with {type:'json'}
import assert from 'node:assert/strict'
const u={pitch:0,yaw:0,roll:0}
let best=Infinity,worst=0,n=0,passed=0
const errors=[]
for(const [code,,name,country,strips] of airports){
 for(const [id,lat,lon,axis,elevation,len,width] of strips){
   const row=['online',code,country,code+' '+id,lat,lon,axis,elevation,len,width]
   const s=create(row,5,'land')
   const takeoff=create(row,5,'takeoff')
   assert.equal(takeoff.h,elevation)
   assert.equal(takeoff.hdg,axis)
   assert.equal(takeoff.agl,0)
   engage(s);s.app=true
   const height=()=>elevation
   for(let i=0;i<3400&&!s.end;i++){
     if(s.touch)s.brake=s.spoiler=true
     tick(s,.05,u,height)
   }
   n++
   const distance=strip(s.x,s.z,axis)[0]
   assert(Number.isFinite(s.h+s.x+s.z+s.v))
   if(s.end!=='降落成功')errors.push([code,id,len,elevation,s.end])
   else{passed++;best=Math.min(len-distance,best);worst=Math.max(distance,worst)}
 }
}
console.log('787-10 APP, still air, flat surface at threshold altitude, 20 Hz, brakes and spoilers at touchdown')
console.log({n,passed,minRemaining:Math.round(best),maxStoppingStation:Math.round(worst),failed:errors.length})
console.log('exceptions',errors.slice(0,16))
