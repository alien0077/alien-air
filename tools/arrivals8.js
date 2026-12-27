import {ports,charter} from '../journeys.js'
import {create,tick} from '../physics.js'
import {groundStep,instruction,operate} from '../ops.js'
import {parkingCue} from '../docking.js'
import {response} from '../pm.js'
import {charterArrival} from '../arrival.js'
import {roads} from '../taxi.js'
import assert from 'node:assert/strict'
const u={pitch:0,yaw:0,roll:0}
for(const dest of ports){
 for(const idx of [5,1,7,8,0,2,3,4,6]){
  const s=create(dest,idx,'land')
  s.six=true;s.ap=s.at=s.app=true
  s.nav=charter(dest[0]==='tpe'?'fuk':'tpe',dest[0])
  for(let j=0;j<13000&&!s.end;j++){
   if(s.touch)s.brake=s.spoiler=true
   tick(s,1/60,u,()=>dest[7])
  }
  assert.equal(s.end,'降落成功',dest[0]+idx+s.end)
  const score=s.score,fuel=s.fuel
  assert(charterArrival(s));const o=s.ops
  assert.equal(o.phase,'inbound')
  let answered=false,near=false
  for(let j=0;j<50000&&!s.end;j++){
    if(response(s)){assert(s.brake);o.confirmed=true;answered=true}
    const k=instruction(s)[1]
    if(k)operate(s,k)
    if(groundStep(s,.05,u)===false)throw Error('lost ground control')
    if(parkingCue(s)?.range<19)near=true
  }
  assert(near&&answered&&s.brake&&s.score===score&&s.fuel<fuel&&s.spd===0)
  assert.equal(s.end,'航班完成')
  assert.equal(o.b.stand,roads[dest[0]].stand)
  assert.equal(parkingCue(s).code,'STOP')
  assert(o.sw.door&&!o.eng.some(Boolean))
  if(idx===5)console.log(dest[0],o.b.stand,Math.round(o.r.total),'m',s.end,s.score)
 }
}
console.log('33 × 9 OK')
