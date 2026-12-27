// Contact frame: forward, right, down. One unilateral contact per truck,
// one rotating inertia per tire. Geometry inferred from stations and load splits.
import {tyreSize} from './tyres.js'
import {inertia} from './rigid.js'
import {performanceData} from './performance.js'
const rad=Math.PI/180,clip=(x,l,h)=>Math.max(l,Math.min(h,x))
export function makeStruts(s,share,count,b){
 const {base,track}=performanceData[s.idx]
 const bodyGap=share.body?s.length*(s.idx===8?.056:.07):0
 const offset=-base*share.nose+2*share.body*bodyGap
 const gear=[]
 function add(x,y,weight,n){
   const {radius}=tyreSize(s.idx,gear.length===0)
   const tires=Array.from({length:n},()=>({omega:(s.ground?s.v:0)/radius,slip:0,energy:0,temp:b.ambient}))
   gear.push({x,y,weight,radius,tires,stroke:0,load:0,maxLoad:0,slip:0,pressure:0,release:0,speed:0,energy:0})
 }
 add(base+offset,0,share.nose,2)
 for(const sign of [-1,1])add(offset,sign*track/2,share.wing,share.body?4:count/2)
 if(share.body)for(const sign of [-1,1])add(offset-bodyGap,sign*s.width*.31,share.body,count/2-4)
 return gear
}
export function initializeContact(s,b){
 b.heave=0;b.rollRate=s.rigid?.rates[0]||0;b.pitchRate=s.rigid?.rates[1]||0
 b.yaw=s.rigid?.rates[2]||0
 const a=s.hdg*rad
 b.side=s.rigid?(s.rigid.ve+s.wind)*Math.cos(a)-s.rigid.vn*Math.sin(a):0
 let first=-Infinity
 for(const leg of b.legs){
   first=Math.max(first,leg.y*Math.sin(s.bank*rad)-leg.x*Math.sin(s.pitch*rad))
   leg.stroke=leg.maxLoad=leg.speed=leg.energy=leg.release=leg.pressure=0
   for(const t of leg.tires)t.energy=t.omega=t.slip=0
 }
 b.heave=-first
}
export function contacts(s,b,dt,g,lift,request,grip,steer,rotate=0,yawMoment=0){
 const mass=s.m,weight=mass*g,V=s.v,[ix,iy,iz]=inertia(s)
 const stroke=s.width*.037,cg=s.width*.86
 const k=weight/stroke,damp=1.36*Math.sqrt(k*mass)
 const steps=Math.max(1,Math.ceil(dt/.004)),h=dt/steps
 const mu=grip*(.54-.085*clip(V/80,0,1))
 const angle=steer*(.62/(1+(V/13)**2)+.031)
 let impulse=0,phi=s.bank*rad,theta=s.pitch*rad
 const trim=rotate*rad,pressureRate=1-Math.exp(-h/.18)
 for(let it=0;it<steps;it++){
   b.steer+=clip(angle-b.steer,-h*.42,h*.42)
   let fz=0,fx=0,fy=0,L=0,M=0,N=yawMoment
   let speed=0,heat=0,pressure=0,slip=0,count=0
   b.sliding=false
   const cp=Math.cos(phi),sp=Math.sin(phi),st=Math.sin(theta),ct=Math.cos(theta)
   for(let j=0;j<b.legs.length;j++){
     const leg=b.legs[j],{x,y,radius:r,tires}=leg
     const depth=b.heave+y*sp-x*st
     const normalV=b.rate+y*b.rollRate*cp-x*b.pitchRate*ct
     leg.stroke=clip(depth,0,stroke*2.8)
     const load=leg.load=b.loads[j]=depth<0?0:leg.weight*clip(k*depth+damp*normalV+3*k*Math.max(0,depth-1.7*stroke),0,6*weight)
     leg.maxLoad=Math.max(load,leg.maxLoad)
     b.travelPeak=Math.max(b.travelPeak,leg.stroke)
     const wheelV=Math.max(0,V-y*b.yaw)
     const lateral=b.side+x*b.yaw-cg*b.rollRate-(j===0?wheelV*Math.tan(b.steer):0)
     const side=-load*clip(5*lateral/Math.max(5,V),-mu*.82,mu*.82)
     const available=Math.sqrt(Math.max(0,(mu*load)**2-side**2))
     const braking=j>0&&load>0&&(V<3||leg.speed>V*.65||!s.touch)
     leg.release=Math.max(0,leg.release-h)
     if(braking&&request&&V>4&&leg.slip>.145)leg.release=.095
     leg.pressure+=((braking?request:0)*(leg.release?.36:1)-leg.pressure)*(leg.release?1-Math.exp(-h/.045):pressureRate)
     const demand=Math.min(load*leg.pressure*.46,load*V/(g*h))
     // Tire spin responds to the rolling constraint and the brake torque.
     // Relaxation is limited by available friction, with a static branch near stop.
     const tireMass=mass*leg.weight/tires.length*.006
     const wanted=clip(demand/Math.max(available,1)*.108,0,.45)
     let brakeForce=0,mean=0,actual=0
     for(const t of tires){
       const free=wheelV*(1-wanted)
       const old=t.omega*r
       const drag=demand/tires.length
       const force=clip((free-old)*tireMass/h+drag,-available/tires.length,available/tires.length)
       const v=Math.max(0,old+(force-drag)*h/tireMass)
       t.omega=v/r;t.slip=wheelV>3?clip(1-v/wheelV,0,1):0
       const work=drag*.5*(old+v)*h
       t.energy+=work;leg.energy+=work;b.energy+=work
       t.temp+=work/165000-(t.temp-b.ambient)*h/1150
       if(j)heat+=t.temp
       brakeForce+=force;mean+=v;actual+=t.slip
     }
     leg.speed=mean/tires.length;leg.slip=actual/tires.length
     if(j){
       count+=tires.length;speed+=mean;pressure+=leg.pressure*tires.length;slip+=actual
       if(leg.release)b.sliding=true
     }else b.nose=leg.speed
     const drag=brakeForce+load*(1-leg.pressure)*.018*Math.min(1,V/.2)
     fx+=drag;fy+=side;fz+=load
     L-=y*load+cg*side;M+=x*load-cg*drag;N+=x*side+y*drag
   }
   b.main=speed/count;b.temp=heat/count;b.pressure=pressure/count;b.slip=slip/count
   b.normal=fz;b.peak=Math.max(b.peak,fz/weight)
   const excess=weight-lift
   b.rate+=h*(excess-fz)/mass
   b.heave+=h*b.rate
   // Pitch authority grows with speed. On rollout let the nose settle onto its strut.
   const authority=clip((V-32)/27,0,1)
   if(trim>0&&authority>0)M+=authority*(iy*5*(trim-b.pitchRate)-b.legs[1].x*Math.max(0,excess))
   else if(s.touch&&theta>.004)M+=iy*3*(-.033-b.pitchRate)
   b.pitchRate+=h*(M/iy-1.55*b.pitchRate)
   b.rollRate+=h*(L/ix-2*b.rollRate)
   b.yaw+=h*(N/iz-.32*b.yaw)
   b.side+=h*(fy/mass-V*b.yaw)
   if(V<1){b.side*=Math.exp(-7*h);b.yaw*=Math.exp(-7*h)}
   phi+=h*b.rollRate;theta+=h*b.pitchRate
   impulse+=fx*h
 }
 b.travel=Math.max(0,b.heave)
 s.bank=phi/rad;s.pitch=theta/rad
 return dt?impulse/(mass*dt):0
}
