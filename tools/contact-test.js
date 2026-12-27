import {create} from '../physics.js'
import {touchdown,runwayContact,freeRoll,taxiWheels,tires} from '../undercarriage.js'
import places from '../places.json' with {type:'json'}
import assert from 'node:assert/strict'
for(let idx=0;idx<9;idx++){
 const g=9.80665
 for(const sign of [-1,1]){
   const s=create(places[1],idx,'land')
   s.bank=sign*3;s.pitch=4;s.vs=-1.2
   touchdown(s)
   s.touch={};s.ground=true
   const b=s.wheels
   assert.equal(b.legs.flatMap(leg=>leg.tires).length,tires[idx]+2)
   for(let t=0;t<10;t++)runwayContact(s,.001,g,s.m*g*.45,0,1,0)
   const port=sign===1?1:2,starboard=3-port
   // On a pitched four-truck widebody the trailing body bogie can touch first.
   const first=idx>=7&&b.legs[starboard+2].x!==undefined&&b.loads[starboard+2]>0?starboard+2:starboard
   assert(b.loads[0]===0&&b.loads[port]===0&&b.loads[port+2]===0&&b.loads[first]>0)
   if(idx===7)assert.equal(first,starboard+2)
   assert(b.legs[first].speed>b.legs[port].speed)
   assert(b.rollRate*sign<0)
   for(let t=0;t<220;t++)runwayContact(s,1/120,g,0,.6,.8,0)
   assert(b.loads.every(v=>v>=0)&&b.energy>0)
   for(const leg of b.legs)for(const t of leg.tires)assert(Number.isFinite(t.temp+t.omega)&&t.slip>=0&&t.slip<=1)
   s.ground=false;freeRoll(s,120)
   assert(b.legs.every(l=>l.stroke===0&&l.load===0&&l.speed===0&&l.pressure===0))
   const taxi=create(places[1],idx,'takeoff')
   taxi.v=9;taxi.brake=false;taxiWheels(taxi,.01)
   for(let t=0;t<100;t++)runwayContact(taxi,.01,g,0,0,1,sign*.4)
   assert(taxi.wheels.yaw*sign>0)
   assert((taxi.wheels.legs[1].speed-taxi.wheels.legs[2].speed)*sign>0)
 }
 console.log(idx,'both sides, contact order, rotation, brake, unload, steer OK')
}
