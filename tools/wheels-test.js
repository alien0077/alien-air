import {create,tick,engage,strip} from '../physics.js'
import {supports,runwayContact} from '../undercarriage.js'
import places from '../places.json' with {type:'json'}
import assert from 'node:assert/strict'
const u={pitch:0,roll:0,yaw:0}
for(const [idx,m,wing,body] of [[1,101400,.474,0],[3,89992,.4722,0],[4,80512,.4669,0],[5,261042,.4665,0],[6,352442,.4715,0],[7,397800,.2333,.2333],[8,562000,.19,.285]]){
 const s=create(places[1],idx,'takeoff')
 s.m=m
 for(let n=0;n<240;n++)runwayContact(s,1/60,9.80665,0,0,1,0)
 const weights=s.wheels.loads.map(l=>l/9.80665)
 assert(Math.abs(weights[1]-m*wing)<.1)
 assert(Math.abs(weights[3]-m*body)<.1)
 assert(Math.abs(weights.reduce((a,b)=>a+b,0)-m)<.1)
 console.log('static',s.model,m,'kg',weights.map(a=>a.toFixed(1)).join(' '))
}
for(let i=0;i<9;i++){
 const test=grip=>{
   const s=create(places[1],i,'land')
   engage(s);s.app=true
   let maxSlip=0,release=false
   for(let n=0;n<13000&&!s.end;n++){
     if(s.touch){s.brake=s.spoiler=true;s.wx={grip,temp:15,qnh:1013.25,wet:0,severity:0}}
     tick(s,1/60,u,()=>s.elev)
     if(!s.wheels)continue
     const b=s.wheels
     assert(b.loads.every(v=>v>=0)&&Math.abs(b.loads.reduce((a,b)=>a+b,0)-b.normal)<.001)
     maxSlip=Math.max(maxSlip,b.slip)
     release||=!!b.sliding
   }
   assert.equal(s.end,'降落成功')
   const b=s.wheels
   assert(b.travelPeak>0&&b.peak>0&&b.pressure>.4&&b.temp>15&&maxSlip>.1&&b.energy>0)
   const station=strip(s.x,s.z,s.axis)[0]
   return {station,release,temp:b.temp,travel:b.travelPeak,peak:b.peak}
 }
 const dry=test(1),snow=test(.63)
 assert(snow.station>dry.station&&snow.release)
 console.log(i,'station dry/snow m',Math.round(dry.station),Math.round(snow.station),'brake C',dry.temp.toFixed(),'strut mm',Math.round(dry.travel*1000),'peak F/W',dry.peak.toFixed(2))
}
