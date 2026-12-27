import {fleet,create,tick,engage,strip} from '../physics.js'
import places from '../places.json' with {type:'json'}
import assert from 'node:assert/strict'
for(const mode of ['land','takeoff','tour'])for(const i in fleet){
 const s=create(places[mode==='tour'?0:1],+i,mode);s.six=process.env.RIGID!=='0'
 if(mode==='land'){engage(s);s.app=true}
 if(mode==='takeoff'){s.flap=1;s.throttle=100;s.brake=false}
 for(let j=0;j<60*140&&!s.end;j++){
   if(mode==='takeoff'&&!s.ground){s.gear=false;if(!s.ap)engage(s);if(s.spd>170)s.flap=0}
   if(s.touch){s.brake=true;s.spoiler=true}
   tick(s,1/60,{pitch:+(s.ground&&!s.touch&&s.spd>=s.vr),yaw:0,roll:0},()=>mode==='tour'?0:22)
 }
 assert.ok(Number.isFinite(s.h+s.spd+s.x+s.z+s.pitch+s.bank+s.hdg))
 if(mode==='land'){
   assert.equal(s.end,'降落成功')
   assert.ok(s.touch.l>0&&s.touch.l<900&&s.touch.vs>-3)
   assert.ok(strip(s.x,s.z)[0]<3660)
 }else{
   assert.equal(s.end,'')
   assert.equal(s.ground,false)
   assert.ok(Math.abs(s.h-(mode==='tour'?1150:914.4))<25)
 }
 console.log(s.model,mode,s.end||'pass',s.touch?[s.touch.l.toFixed(0),s.touch.vs.toFixed(2)]:'' )
}
