import {groundStep,briefing,capacity} from './ops.js'
import {setWeather} from './weather.js'
// Transfer control to the existing ground, radio and shutdown systems only
// after a successful charter landing. Keep fuel, score, weather and tyre heat.
export function charterArrival(s){
 const n=s.nav
 if(s.ops||n?.i!==-1||n.tour||s.end!=='降落成功'||!s.touch||!s.ground||s.v>=.5)return false
 if(!s.wx)setWeather(s,0)
 const pax=Math.round(capacity[s.idx]*.72)
 const b=briefing(s.idx,-1,s.wx.id,pax,0,n)
 b.entries[0][2]='AE900'
 s.end='';s.throttle=0;s.autoBrake=0
 s.ops={phase:'flight',panel:'front',b,arrivalOnly:true,announced:true,exec:true,read:true,checked:true,
   eng:Array(s.idx>=7?4:2).fill(1),service:{time:0,cargo:0,meals:0,lower:0,clear:12},
   sw:{bat:true,gen:true,hyd:true,pump:true,irs:true,bleed:true,belts:true,beacon:true,nav:true,taxi:true},
   timers:{},values:b.entries.map(t=>t[2]),page:0,selected:0,board:pax,elapsed:0,assist:true}
 groundStep(s,0,{pitch:0,roll:0,yaw:0})
 return true
}
