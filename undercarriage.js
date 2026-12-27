// SI. Load shares are per strut. Static pavement planning cases only.
// A321neo-XLR WV100 AC §7-10 and A380-800 WV000 AC §7-9.
// Other load splits, damping, thermal constants and friction are game estimates.
import {contacts,initializeContact,makeStruts} from './gear-contact.js'
// Boeing ACAP §7 ACN tables, selected variants and weights in tools/wheels-test.js.
export const tires=[12,4,12,4,4,8,12,16,20]
const noseShare=[.095,.052,.095,.0556,.0662,.067,.057,.0668,.05]
export function supports(idx){
 const nose=noseShare[idx],body=idx===8?.285:idx===7?.2333:0
 return {nose,wing:(1-nose)/2-body,body}
}
export function wheels(s){
 if(s.wheels)return s.wheels
 const temp=s.wx?.temp??15
 const b=s.wheels={heave:s.ground?s.width*.037:0,side:0,rollRate:0,pitchRate:0,ambient:temp,temp,pressure:0,travel:0,rate:0,slip:0,main:s.ground?s.v:0,nose:s.ground?s.v:0,
   loads:[0,0,0,0,0],energy:0,peak:0,steer:0,yaw:0,sliding:false,travelPeak:0,normal:0}
 b.legs=makeStruts(s,supports(s.idx),tires[s.idx],b)
 return b
}
export function freeRoll(s,dt){
 const b=s.wheels
 if(!b)return
 const cool=1-Math.exp(-dt/(s.gearPos>.5?390:1700))
 b.temp+=(b.ambient-b.temp)*cool
 b.pressure=b.slip=b.normal=b.yaw=b.steer=0;b.loads.fill(0)
 b.main=Math.max(0,b.main-dt*(s.gear?1:18));b.nose=Math.max(0,b.nose-dt*2)
 b.travel*=Math.exp(-dt*8);b.rate=b.heave=b.side=b.rollRate=b.pitchRate=0;b.sliding=false
 for(const [j,leg] of b.legs.entries()){
   leg.stroke=leg.load=leg.slip=leg.release=leg.pressure=0
   leg.speed=j?b.main:b.nose
   for(const t of leg.tires){t.slip=0;t.temp+=(b.ambient-t.temp)*cool;t.omega=leg.speed/leg.radius}
 }
}
export function runwayContact(s,dt,g,normal,request,grip,steer,rotate=0,moment=0){
 return contacts(s,wheels(s),dt,g,normal,request,grip,steer,rotate,moment)
}
export function touchdown(s){
 const b=wheels(s)
 initializeContact(s,b)
 b.travel=0;b.rate=Math.max(0,-s.vs);b.peak=b.travelPeak=0
 b.main=b.nose=b.pressure=b.slip=b.energy=0
}
export function taxiWheels(s,dt){
 const b=wheels(s)
 const {nose,wing,body}=supports(s.idx)
 b.normal=s.m*9.80665
 b.loads=[nose,wing,wing,body,body].map(k=>k*b.normal)
 b.heave=s.width*.037;b.side=b.rollRate=b.pitchRate=b.yaw=b.steer=0
 for(const leg of b.legs){
   leg.load=b.normal*leg.weight;leg.stroke=b.heave;leg.speed=s.v;leg.release=leg.slip=0;leg.pressure=s.brake&&leg.y!==0?1:0
   for(const t of leg.tires){t.slip=0;t.omega=s.v/leg.radius;t.temp+=(b.ambient-t.temp)*(1-Math.exp(-dt/1150))}
 }
 b.travel=s.width*.037;b.rate=0;b.main=b.nose=s.v
 b.sliding=false;b.slip=0;b.pressure=s.brake?1:0
 b.temp+=(b.ambient-b.temp)*(1-Math.exp(-dt/1150))
}
