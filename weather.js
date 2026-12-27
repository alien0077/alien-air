import {clamp,D,diff,KT} from './physics.js'
import {leg,offset} from './navigation.js'
// name, sea-level temperature, pressure, east wind (knots), visibility (km), cloud base,
// overcast proportion, precipitation, braking factor
export const weather=[
 ['晴朗',26,1013,0,40,2100,.05,0,1],
 ['多雲側風',22,1016,11,22,1100,.68,0,1],
 ['低雲濃霧',16,1019,2,.85,120,.94,0,.92],
 ['大雨',21,1004,-7,4,550,.93,.85,.78],
 ['飄雪',-4,1009,6,2,330,.85,.7,.63],
 ['雷雨胞',24,998,-8,12,850,.6,.19,.84],
 ['颱風外圍',25,986,13,6,460,.85,.68,.74]
]
export function setWeather(s,id){
 const [name,temp,qnh,wind,vis,base,cover,rain,grip]=weather[id]
 s.wx={id,name,temp,qnh,wind,vis,base,cover,rain,grip,severity:0,peak:0,exposure:0,distance:Infinity}
 s.wind=wind/KT
 if(id>=5){
   const n=s.nav
   const regional=n&&!s.time&&n.total<700000
   const start=n&&!s.time?n.points[0]:s
   const bearing=n?leg(start,n.points[!s.time?1:n.next]).bearing:s.hdg
   const legLength=regional?leg(start,n.points[1]).distance:0
   const radius=regional?Math.min(legLength*.09,id===6?39000:21500):n?(id===6?85000:28000):3800
   const center=offset(start,bearing,regional?legLength*.43:n?(id===6?405000:185000):13500,id===6?'TC':'CB')
   Object.assign(s.wx,{center,seed:center,epoch:s.time,bearing,radius,regional,choice:'',warn:false})
 }
}
export function chooseDiversion(s,side){
 const w=s.wx,n=s.nav
 if(!w?.center||w.choice)return
 w.warn=false;w.choice=side
 if(!n||side==='straight'||side==='manual'){
   if(side==='manual')s.lnav=s.ap=s.app=s.at=false
   return
 }
 const a=w.bearing,b=side==='left'?-90:90
 const bypass=offset(w.center,a+b,w.regional?w.radius*2.65:w.id===6?188000:67000,side==='left'?'WX-L':'WX-R')
 const join=offset(w.center,a,w.regional?w.radius*2.8:w.id===6?205000:91000,'REJOIN')
 n.points.splice(n.next,0,bypass,join)
 for(let i=n.points.length-2;i>=0;i--)n.points[i].left=n.points[i+1].left+leg(n.points[i],n.points[i+1]).distance
 n.left=leg(s,n.points[n.next]).distance+n.points[n.next].left
 n.total=n.left+n.points.slice(0,n.next).reduce((d,p,i)=>i?d+leg(n.points[i-1],p).distance:d,0)
}
export function atmos(s,dt){
 const w=s.wx
 if(!w)return
 const t=s.time
 if(w.center){
   if(w.id===6)w.center=offset(w.seed,325,(s.time-w.epoch)*4,'TC')
   const to=leg(s,w.center)
   w.distance=to.distance;w.az=diff(to.bearing-s.hdg)
   if(!w.choice&&s.nav&&!s.ground&&(!w.regional||s.nav.next>0)&&to.distance<(w.regional?w.radius*4.25:w.id===6?298000:133000)&&s.mode==='ocean')w.warn=true
   w.severity=clamp(1.35*(1-to.distance/w.radius),0,1)
   if(w.id===6){
     const radial=to.distance/w.radius
     w.severity=clamp((1.25-radial)*1.4,0,1)*clamp(.15+radial*4,0,1)
     w.swirl=Math.sin(to.bearing*D)*17*w.severity
   }
   w.peak=Math.max(w.peak,w.severity)
   if(w.severity>.01)w.exposure+=dt
 }
 const b=w.severity
 w.layer=clamp(1-(s.h-w.base-1300)/540,0,1)
 w.wet=Math.max(w.layer*w.rain,b)
 const gust=Math.sin(t*.73)+.63*Math.sin(t*1.65)+.31*Math.sin(t*3.76)
 s.wind=w.wind/KT+(w.swirl||0)+gust*(w.wet*.7+7*b)
 s.gust=0
 if(!s.ground){
   const q=b+.027*w.wet
   s.gust=q*(gust*6+Math.sin(t*2.12)*4)
   if(s.six)return
   s.bank+=dt*q*(10*Math.sin(t*1.83)+5*Math.sin(t*.73))
   s.pitch+=dt*q*(3.7*Math.cos(t*2.3)+2*Math.cos(t*.8))
   s.v+=dt*q*(3.5*Math.cos(t*1.48)+2*Math.sin(t*.73))
 }
}
