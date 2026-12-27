import {performanceData,approachSpeed,airData} from './performance.js'
import {D,R,FT,KT,diff,clamp,strip,fleet} from './physics.js'
import airports from './airports.json' with {type:'json'}
export {airports}
const taoyuan=['tpe','桃園','台灣','RCTP 05L',25.0729,121.216,49.3,22,3660,60]
export const hubs=[taoyuan,...airports.filter(r=>['fuk','kix','khh'].includes(r[0]))]
export const services=airports.map(row=>({from:taoyuan,row}))
for(const from of hubs.slice(1))for(const row of hubs)if(row!==from)services.push({from,row})
export const sceneId=row=>row[0]==='tpe'?1:100+airports.indexOf(row)
export const origin={lat:25.0729,lon:121.216,name:'RCTP'}
const NM=1852
export function leg(a,b){
 const p=a.lat*D,q=b.lat*D,x=diff(b.lon-a.lon)*D
 const h=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(x/2)**2
 return {distance:2*R*Math.asin(Math.min(1,Math.sqrt(h))),bearing:(Math.atan2(Math.sin(x)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(x))/D+360)%360}
}
export function offset(a,bearing,distance,name){
 const p=a.lat*D,d=distance/R,b=bearing*D
 const q=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(b))
 return {lat:q/D,lon:diff(a.lon+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(q))/D),name}
}
export function plan(i,pair=services[i]){
 const {row,from}=pair,origin={lat:from[4],lon:from[5],name:from[3].split(' ')[0]},axis=row[6],dest={lat:row[4],lon:row[5],name:row[3].split(' ')[0]}
 const entry=offset(dest,axis+180,51000,'INTC')
 const base=offset(entry,axis+(diff(leg(entry,origin).bearing-axis)>0?90:-90),42000,'BASE')
 const dep=offset(origin,from[6],19000,'DEP')
 const arc=leg(dep,base),n=Math.ceil(arc.distance/840000)
 const points=[dep]
 for(let k=1;k<n;k++)points.push(offset(dep,arc.bearing,arc.distance*k/n,'WP'+String(k).padStart(2,'0')))
 points.push(base,entry,dest)
 let remaining=0
 for(let k=points.length-1;k>=0;k--){
   points[k].left=remaining
   remaining+=leg(points[k-1]||origin,points[k]).distance
 }
 const cruise=remaining<420000?19000:remaining<700000?27000:35000
 return {row,from,origin,cruise,i,dest,points,total:remaining,next:0,left:remaining,phase:'起飛',bearing:from[6],dist:19000}
}
export function suitable(i,idx,n=plan(i)){return n.total/NM<[8100,4600,9700,3050,3650,6250,7100,7150,8200][idx]}
export function begin(s,i,n=plan(i)){
 s.nav=n
 s.lnav=true;s.flap=s.flapPos=1;s.throttle=100;s.brake=false
 s.speed=205;s.alt=s.nav.cruise
 // Scale fuel to the selected trip, keeping the reference game takeoff mass.
 s.fuel=Math.max(s.fuel,Math.min(s.m*.395, s.nav.total/1000*s.m*.000034+5500))
}
export function guide(s){
 const n=s.nav
 if(!n)return
 const {points,row}=n,last=points.length-1
 let fix=points[n.next],to=leg(s,fix)
 if(n.next<last&&to.distance<(n.next===0?1200:3300)){
   fix=points[++n.next];to=leg(s,fix)
 }
 n.dist=to.distance;n.left=to.distance+fix.left;n.bearing=to.bearing
 if(s.touch){n.phase='滑跑';if(s.lnav){s.spoiler=true;s.brake=!s.autoBrake}return}
 if(s.ground){n.phase='起飛';return}
 if(s.mode==='takeoff'&&leg(n.origin,s).distance>9000){
   s.mode='ocean';s.x=s.z=0;s.tower=null
 }
 if(s.mode==='ocean'&&leg(s,n.dest).distance<11300&&n.next===last){
   s.mode='land';s.axis=row[6];s.elev=row[7];s.runLength=row[8];s.halfWidth=row[9]/2
   s.refLat=row[4];s.refLon=row[5];s.tower=null
   s.x=diff(s.lon-s.refLon)*D*R*Math.cos(s.refLat*D);s.z=(s.refLat-s.lat)*D*R
 }
 n.phase=s.mode==='land'?'最後進場':n.next===last?'進場':n.left<310000*n.cruise/35000?'下降':s.h*FT<n.cruise-550?'爬升':'巡航'
 if(!s.lnav)return
 s.ap=s.at=true
 s.course=to.bearing
 if(s.agl>15)s.gear=false
 if(n.left>310000*n.cruise/35000){
   if(s.spd>174)s.flap=0
   s.alt=s.nav.cruise
   const air=airData(s.h,s.wx)
   s.speed=s.h<3000?238:Math.min(290,Math.round(performanceData[s.idx].mach*air.sound*KT*Math.sqrt(air.rho/1.225)))
   if(s.h<1900)s.speed=207
   return
 }
 const d=n.left
 s.alt=Math.max(0,Math.min(n.cruise,Math.round((row[7]+(d>51000?2260+(d-51000)*.031:(d+300)*.0524))*FT)))
 const approach=approachSpeed(s.idx,s.m)
 s.speed=Math.round(clamp(approach+(d-24500)*.00145,approach,245))
 s.flap=d>60500?0:d>45500?1:d>33000?2:3
 s.gear=d<28000
 if(s.mode==='land')s.app=true
}
export function effectiveRate(s,rate,u){
 if(s.ops?.com)return 1
 if(s.ops&&s.ops.phase!=='flight')return Math.min(rate,8)
 if(s.wx?.severity>0)return Math.min(rate,2)
 if(s.wx?.center&&s.wx.distance<41000)return Math.min(rate,16)
 if(!s.nav)return rate
 if(!s.lnav||u.pitch||u.roll||u.yaw)return 1
 const n=s.nav
 if(s.touch||s.mode==='land')return Math.min(rate,4)
 if(s.mode==='takeoff'||n.left<80000)return Math.min(rate,16)
 if(n.left<340000||s.h*FT<n.cruise-800)return Math.min(rate,96)
 return rate
}
export function pilot(s,u){
 if(!s.nav||!s.lnav)return u
 if(u.pitch||u.roll||u.yaw){s.lnav=s.app=s.ap=s.at=false;return u}
 return {...u,pitch:+(s.ground&&!s.touch&&s.spd>=s.vr)}
}
