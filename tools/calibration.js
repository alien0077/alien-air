import assert from 'node:assert/strict'
import {performanceData,airData,approachSpeed} from '../performance.js'
import {fleet,create,tick,engage,strip} from '../physics.js'
import {spool,singlePower,toggleSplit,thrustYaw} from '../propulsion.js'
import places from '../places.json' with {type:'json'}
const near=(a,b,tol)=>assert(Math.abs(a-b)<tol,a+' vs '+b)
for(const [h,rho,sound] of [[0,1.225,340.294],[11000,.36392,295.07],[20000,.088035,295.07]]){
 const a=airData(h)
 near(a.rho,rho,.0001);near(a.sound,sound,.01)
 console.log('ISA',h,a.rho.toFixed(5),a.sound.toFixed(2))
}
assert(airData(500,{temp:35,qnh:995}).rho<airData(500).rho)
near(airData(11000.001).rho,airData(10999.999).rho,1e-6)
const anchors=[[236000,147],[77800,142],[236000,147],[75000,155],[66000,137],[201849,151],[266259,150],[295740,157],[395000,138]]
console.log('type basis kg target-kt threshold-kt touchdown-m sink-fpm stop-m')
for(const idx of fleet.keys()){
 const d=performanceData[idx],[mass,kt]=anchors[idx]
 assert.equal(approachSpeed(idx,mass),kt)
 assert(approachSpeed(idx,mass*.9)<kt)
 const s=create(places[1],idx,'land');s.six=process.env.RIGID!=='0'
 s.m=mass
 const dry=s.m-s.fuel
 engage(s);s.app=true
 let speed
 for(let i=0;i<60*165&&!s.end;i++){
   if(s.touch)s.brake=s.spoiler=true
   tick(s,1/60,{pitch:0,yaw:0,roll:0},()=>s.elev)
   if(strip(s.x,s.z,s.axis)[0]>=0)speed??=s.spd
 }
 near(s.m-s.fuel,dry,.00001)
 assert.equal(s.end,'降落成功')
 near(speed,kt,2)
 console.log(d.code,d.basis,mass,kt,speed.toFixed(2),s.touch.l.toFixed(),Math.round(-s.touch.vs*196.85),strip(s.x,s.z,s.axis)[0].toFixed())
 const a=create(places[0],idx,'tour')
 a.ops={phase:'flight',eng:Array(idx>6?4:2).fill(1)}
 assert(toggleSplit(a))
 singlePower(a,0,95);spool(a,.1)
 assert(a.rotors[0]>a.rotors[1]&&a.rotors[0]<95&&thrustYaw(a,a.T*1000,.1)>0)
 a.at=true;spool(a,1);assert.equal(a.levers,null)
 a.fuel=0
 const old=a.n1;spool(a,1)
 assert(a.n1<old)
}
console.log('747-400 basic variant independent comparison at 260360 kg, published 146 kt, model',approachSpeed(7,260360),'kt')
