import assert from 'node:assert/strict'
import {parkingCue} from '../docking.js'
import {taxiRoute} from '../taxi.js'
import airports from '../airports.json' with {type:'json'}
for(const row of airports){
 const s={nav:{row},axis:row[6],x:0,z:0,length:68.3,wx:{grip:.8},v:1}
 const r=taxiRoute(s,true)
 s.ops={r,phase:'inbound',assist:false}
 r.at=r.total-98
 assert.equal(parkingCue(s),undefined)
 r.at=r.total-9
 ;[s.x,s.z]=r.point(r.at)
 const [x,z]=r.point(r.total),[a,b]=r.point(r.total-24)
 const d=Math.hypot(x-a,z-b)
 assert.equal(parkingCue(s).code,'SLOW') // 1 m/s at 9 m
 s.v=.5
 assert.equal(parkingCue(s).code,'AHEAD')
 for(const side of [-1,1]){
   const [u,v]=r.point(r.at)
   s.x=u+side*3*(b-z)/d;s.z=v+side*3*(x-a)/d
   assert.equal(parkingCue(s).code,side>0?'LEFT':'RIGHT')
 }
 s.v=8
 assert.equal(parkingCue(s).code,'SLOW')
 s.ops.phase='park';s.v=0
 assert.equal(parkingCue(s).code,'STOP')
 console.log(row[0],'OK')
}
