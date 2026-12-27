import {thrustYaw} from './propulsion.js'
import extraRoads from './assets/arrival-roads.json' with {type:'json'}
import legacy from './assets/taxi.json' with {type:'json'}
import {clamp,strip,D,KT,diff,R} from './physics.js'
import {approach} from './controls.js'
export const roads={...legacy,...extraRoads}
export const stand=k=>roads[k].stand
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
function path(pts){
 let p=pts
 for(let i=0;i<2;i++){
   const tmp=[p[0]]
   for(let j=1;j<p.length;j++)tmp.push(lerp(p[j-1],p[j],.25),lerp(p[j-1],p[j],.75))
   tmp.push(p.at(-1));p=tmp
 }
 let total=0
 const marks=p.map((v,i)=>i?total+=dist(v,p[i-1]):0)
 function point(t){
   let a=0,b=p.length-1
   while(a+1<b){const m=(a+b)>>1;if(marks[m]<t)a=m;else b=m}
   return lerp(p[a],p[b],clamp((t-marks[a])/(marks[b]-marks[a]||1),0,1))
 }
 function heading(t){
   const [x,z]=point(t-11),[u,v]=point(t+11)
   return (Math.atan2(u-x,z-v)/D+360)%360
 }
 return {total,point,heading,pts:p,marks}
}
export function taxiRoute(s,arrival=false){
 const k=arrival?s.nav.row[0]:s.nav?.from?.[0]||'tpe'
 const gate=roads[k],{park}=gate,stop=park.slice()
 const {road,names}=(arrival===(k==='tpe')&&gate.other)||gate
 const end=stop.pop(),prev=stop.at(-1),gap=s.length*.43
 let back=gap
 let tail=end
 while(stop.length>1&&dist(stop.at(-1),tail)<back){
   back-=dist(stop.at(-1),tail);tail=stop.pop()
 }
 stop.push(lerp(tail,stop.at(-1),Math.min(1,back/dist(tail,stop.at(-1)))))
 const axis=s.axis*D
 const center=l=>[l*Math.sin(axis),-l*Math.cos(axis)]
 const main=arrival?[[s.x,s.z],center(Math.max(strip(s.x,s.z,s.axis)[0]+5,strip(...road[0],s.axis)[0]-55)),...road,...stop.slice(1)]:[...road].reverse().concat([center(k==='kix'?153:94),center(k==='kix'?200:150)])
 const r=path(main)
 return {...r,push:path(stop.reverse()),arrival,names:arrival?names:[...names].reverse(),at:0,off:0,hold:r.total-268}
}
export function syncGround(s){
 s.lat=s.refLat-s.z/R/D;s.lon=s.refLon+s.x/(R*Math.cos(s.refLat*D))/D
 s.spd=s.v*KT;s.agl=0;s.h=s.elev;s.pitch=s.bank=s.vs=0
}
export function position(s,r,t,reverse=false){
 ;[s.x,s.z]=r.point(t)
 s.hdg=(r.heading(t)+(reverse?180:0))%360
 syncGround(s)
}
export function drive(s,dt,u){
 const o=s.ops,r=o.r
 const end=o.phase==='taxi'?r.hold:r.total
 const steer=u.yaw||u.roll
 if(steer)o.assist=false
 const wet=s.wx.grip
 const remaining=Math.max(0,end-r.at)
 // Slow down progressively for the docking board. Keep manual thrust available.
 const limit=o.phase==='inbound'&&o.assist?Math.min(9,.26+remaining*.044,Math.sqrt(.54*remaining*wet)):9
 const desired=s.fuel>0?Math.min(limit,s.n1*.33):0
 const brake=s.brake?2.1*wet:.9*wet
 s.v=approach(s.v,s.brake?0:desired,dt*(s.v>desired||s.brake?brake:.62))
 if(o.assist){
   const turn=Math.abs(diff(r.heading(r.at+18)-r.heading(r.at)))
   s.v=Math.min(s.v,turn>18?3.9:9,Math.sqrt(Math.max(0,(end-r.at)*1.45*wet)))
   r.at=Math.min(end,r.at+s.v*dt)
   position(s,r,r.at)
 }else{
   s.hdg=(s.hdg+dt*(steer*Math.min(12,s.v*2.9)+thrustYaw(s,s.fuel>0?s.T*1000:0,dt))+360)%360
   s.x+=s.v*dt*Math.sin(s.hdg*D);s.z-=s.v*dt*Math.cos(s.hdg*D)
   syncGround(s)
   let best=Infinity
   const before=r.at
   for(let i=-10;i<=10;i++){
     const t=clamp(before+i*.5,0,end),d=dist(r.point(t),[s.x,s.z])
     if(d<best){best=d;r.at=t}
   }
   r.off=best
   if(best>35){s.brake=true;s.throttle=0}
 }
 if(end-r.at<(o.phase==='inbound'?.075:.65)&&r.off<6){
   s.v=s.spd=s.throttle=0;s.brake=true
   r.at=end;position(s,r,end)
   return true
 }
 return false
}
