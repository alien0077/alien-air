import {create,tick,strip} from '../physics.js'
import {airports,begin,guide,pilot,services,suitable} from '../navigation.js'
import places from '../places.json' with {type:'json'}
const zero={roll:0,pitch:0,yaw:0}
for(const i of services.keys()){
 for(const j of (process.argv[2]==='all'?[0,1,2,3,4,5,6,7,8]:[8])){
 if(!suitable(i,j))continue
 let s=create(services[i].from,j,'takeoff');s.six=process.env.RIGID!=='0'
 begin(s,i)
 let last='',mark=0
 while(!s.end&&s.time<70000){
   const n=s.nav
   guide(s)
   if(process.argv[2]==='debug'&&i===0&&(last!==n.phase||s.time>mark)){
     console.log(n.phase,...[s.time,n.left/1000,s.h,s.spd,s.hdg,s.vs,s.pitch,s.fuel].map(x=>x.toFixed(1)))
     last=n.phase;mark=s.time+(n.left>500000?5000:n.left<15000?15:90)
   }
   tick(s,s.mode==='ocean'?.2:1/60,pilot(s,zero),()=>s.mode==='ocean'?0:s.elev)
 }
 console.log(i,j,s.end,Math.round(s.time),Math.round(s.fuel),Math.round(s.nav.left),strip(s.x,s.z,s.axis).map(Math.round),s.touch?.vs)
 if(s.end!=='降落成功')process.exitCode=1
 }
}
