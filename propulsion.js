import {performanceData} from './performance.js'
const mean=a=>a.reduce((v,x)=>v+x,0)/a.length
export function splitAllowed(s){
 const o=s.ops
 return !!o&&!o.com&&!o.pin&&!s.touch&&!s.lnav&&!s.at&&o.eng.every(e=>e===1)&&
   (o.phase==='taxi'||o.phase==='line'||o.phase==='flight'&&!s.ground)
}
export function link(s){
 s.levers=null
}
export function toggleSplit(s){
 if(s.levers){link(s);return true}
 if(!splitAllowed(s))return false
 s.levers=s.ops.eng.map(()=>s.throttle)
 return true
}
export function singlePower(s,i,value){
 if(!s.levers||!splitAllowed(s)||!Number.isInteger(i)||i<0||i>=s.levers.length)return
 s.levers[i]=Math.max(0,Math.min(100,value))
 s.throttle=mean(s.levers)
}
export function spool(s,dt){
 const p=performanceData[s.idx],count=s.idx>=7?4:2
 if(s.levers&&(!splitAllowed(s)||Math.abs(mean(s.levers)-s.throttle)>.00001))link(s)
 const a=s.rotors??=Array(count).fill(s.n1)
 let moment=0
 for(let i=0;i<count;i++){
   const target=s.fuel>0?(s.levers?.[i]??s.throttle):0
   a[i]+=(target-a[i])*(1-Math.exp(-dt/(p.spool*(target<a[i]?.74:1))))
   const arm=count===2?p.station:(i===1||i===2?p.station:.635)
   moment+=(i<count/2?1:-1)*arm*a[i]/100/count
 }
 s.n1=mean(a)
 s.asymmetry=moment
}
export function fan(s,i){
 return (20+.8*(s.rotors?.[i]??s.n1))*(s.ops?.eng[i]??1)
}
export function thrustYaw(s,maxT,dt){
 // Approximate yaw inertia and damping. Positive heading change is clockwise.
 const torque=(s.asymmetry||0)*s.span*.5*maxT
 const inertia=s.m*(s.length*s.length+s.span*s.span)/12
 const accel=torque/inertia*180/Math.PI
 const damping=s.ground?5:1.6+Math.min(2,s.v/100)
 s.yawRate=(s.yawRate||0)*Math.exp(-damping*dt)+accel*(1-Math.exp(-damping*dt))/damping
 return s.yawRate*(s.ground?Math.min(1,s.v/12):1)
}
