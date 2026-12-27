import {freeRoll,runwayContact,touchdown} from './undercarriage.js'
import {velocityFrame,fly} from './rigid.js'
import {spool,thrustYaw} from './propulsion.js'
import {performanceData,approachSpeed,airData} from './performance.js'
import {steer,actuate} from './controls.js'
// SI units. Position is measured east and south of the launch landmark.
export const fleet=[
 // model, length, span, diameter, reference mass tonne, area, thrust kN, fuel t
 ['Airbus A350-1000',73.78,64.75,5.94,232,443,864,46],
 ['Airbus A321XLR',44.51,35.8,3.95,80,122.6,294,15],
 ['Airbus A350-1000ULR',73.78,64.75,5.94,250,443,864,64],
 ['Boeing 737-10',43.8,35.9,3.76,73,127,260,13],
 ['Boeing 737-7',35.6,35.9,3.76,62,127,250,12],
 ['Boeing 787-10',68.3,60.12,5.77,213,377,662,38],
 ['Boeing 777-9',76.7,71.8,6.2,288,516,978,58],
 ['Boeing 747-400',70.67,64.44,6.5,318,541,1120,79],
 ['Airbus A380-800',72.73,79.75,7.14,447,845,1280,106]
]
export const D=Math.PI/180,FT=3.28084,KT=1.94384,R=6371000
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
export const diff=a=>((a%360+540)%360)-180
export const density=h=>1.225*Math.pow(1-.0065*Math.min(11000,h)/288.15,4.25588)*Math.exp(-Math.max(h-11000,0)/6341)
export const heading=a=>String(Math.round(a+360)%360).padStart(3,'0')
export const runway=49.3
export function strip(x,z,axis=runway){
 const a=axis*D
 return [x*Math.sin(a)-z*Math.cos(a),x*Math.cos(a)+z*Math.sin(a)]
}
export function create(row,idx,mode){
 const [model,length,span,width,mass,S,T,fuel]=fleet[idx],hdg=row[6],land=mode==='land',ground=mode==='takeoff'
 const modelData=performanceData[idx]
 const dist=ground?-80:land?6100:row[0]==='tpe'?9500:row[0]==='rio'?5600:4300
 const h=ground?row[7]:land?row[7]+6400*Math.tan(3*D):row[0]==='tpe'?1100:row[7]
 const w=mass*9806.65/S,vr=Math.ceil(Math.sqrt(w*2/1.225/1.46)*KT)
 const spd=ground?0:land?approachSpeed(idx,mass*1000):215
 const v=spd/KT/Math.sqrt(density(h)/1.225),flap=land?3:0,gamma=land?-3:0
 const cl=w/(.6125*(spd/KT)**2),pitch=ground?0:gamma+(cl-.26-flap*modelData.flap)/modelData.slope
 const throttle=ground?0:clamp((w*((modelData.cd0+modelData.k*cl**2+flap*.014+(land?.018:0))/cl+gamma*D))*S/(T*1000*(density(h)/1.225)**.72)*100,10,95)
 return {idx,mode,model,six:true,length,span,width,S,T,m:mass*1000,fuel:fuel*1000,vr,x:-dist*Math.sin(hdg*D),z:dist*Math.cos(hdg*D),h,v,spd,pitch,bank:mode==='tour'?-9:0,hdg,gamma,vs:v*Math.sin(gamma*D),flap,gear:ground||land,brake:ground,spoiler:false,throttle,n1:throttle,ground,
   ap:false,at:false,app:false,alt:ground?Math.max(3000,Math.ceil(row[7]*FT/100)*100+2500):Math.round(h*FT/100)*100,course:Math.round(hdg),speed:ground?190:spd,
   flapPos:flap,gearPos:+(ground||land),spoilPos:0,sensitivity:.78,stick:{roll:0,pitch:0,yaw:0},axis:land||ground?row[6]:runway,elev:land||ground?row[7]:22,runLength:row[8]||3660,halfWidth:(row[9]||60)/2,fieldName:row[1],designation:row[3].split(" ").at(-1),qnh:1013,range:5,dim:100,time:0,wind:0,trim:0,stall:false,end:'',touch:null,score:0,agl:h-(ground||land?row[7]:0),lat:row[4],lon:row[5],refLat:row[4],refLon:row[5]}
}
export function engage(s){
 s.ap=!s.ap;s.at=s.ap
 if(!s.ap)s.app=s.lnav=false
}
export function tick(s,dt,u,height){
 if(s.end)return
 const k=dt, ground=s.ground
 if(!ground)freeRoll(s,k)
 if(!s.six||ground)s.rigid=null
 const body=s.six&&!ground?velocityFrame(s):null
 let pitchCmd=0,rollCmd=0
 s.time+=dt
 actuate(s,dt)
 const input=steer(s,u,dt)
 const flap=s.flapPos,gear=s.gearPos,spoiler=s.spoilPos
 const polar=performanceData[s.idx],air=airData(s.h,s.wx)
 const {rho}=air,sigma=rho/1.225,g=9.80665*(R/(R+s.h))**2
 const wind=s.wind*Math.sin(s.hdg*D)
 const tas=ground?Math.max(0,s.v-wind):s.v
 const [along,cross]=strip(s.x,s.z,s.axis)
 const q=.5*rho*tas*tas,weight=s.m*g
 if(s.ap&&(u.roll||u.pitch||u.yaw)){s.ap=s.app=s.lnav=false}
 let target=s.alt/FT
 if(s.app&&!ground){
   target=s.elev+Math.max(0,300-along)*Math.tan(3*D)
   s.course=s.axis-clamp(cross*.06,-10,10)
   s.speed=approachSpeed(s.idx,s.m)
 }
 const alpha=body?body.alpha/D:s.pitch-s.gamma
 const base=.26+flap*polar.flap,cl0=base+polar.slope*alpha
 const peak=15-.6*flap
 const cl=clamp(cl0,-.92,base+polar.slope*peak)*Math.max(.38,1-Math.max(0,alpha-peak)*.075)
 const agl=Math.max(0,s.agl)+s.width*.8
 const proximity=(16*agl/s.span)**2
 const wave=Math.max(0,tas/air.sound-polar.mach+.02)
 const cd=polar.cd0+polar.k*cl*cl*proximity/(1+proximity)+.24*wave**2+.014*flap+.018*gear+.07*spoiler+.018*Math.max(0,alpha-peak)
 const lift=q*s.S*cl*(1-.52*spoiler),drag=q*s.S*cd
 const maxT=s.T*1000*sigma**.72
 const available=s.fuel>0
 const crab=s.ap&&(s.app||s.lnav)?Math.asin(clamp(-s.wind*Math.cos(s.course*D)/Math.max(s.v,45),-.2,.2))/D:0
 const turn=s.ap?clamp(diff(s.course+crab-s.hdg)*1.5,-26,26):0
 if(!ground){
   rollCmd=input.roll||clamp((turn-s.bank)*(s.ap?1.25:.54),-12,12)
   if(!body)s.bank=clamp(s.bank+k*rollCmd,-75,75)
   const trimAlpha=clamp((weight/(Math.max(1,q)*s.S*Math.cos(s.bank*D))-base)/polar.slope,-3,14)
   const flare=s.app&&s.h-s.elev<15
   const path=s.app?(flare?-.62:-3+clamp((target-s.h)*.24,-2,2)):clamp((target-s.h)*.036,-6,s.nav?clamp(4.3-(s.h-3000)*.0004+(s.spd-s.speed)*.13,.4,6):8)
   if(s.fd||s.rightDisplay?.fd){
     s.fdPitch=trimAlpha+path-s.pitch
     s.fdBank=clamp(diff(s.course+crab-s.hdg)*1.5,-26,26)-s.bank
   }
   const aim=s.ap?trimAlpha+path:trimAlpha+s.trim
   pitchCmd=input.pitch||clamp((aim-s.pitch)*(s.ap?1.25:.65),-5,5)
   if(!body)s.pitch=clamp(s.pitch+k*pitchCmd,-21,28)
 }else if(!s.six){
   s.bank*=Math.exp(-k*4)
   s.pitch=clamp(s.pitch+k*(input.pitch>0&&s.spd>90?Math.min(3.2,input.pitch*1.3):-3),0,12)
 }
 if(s.at&&!ground){
   const ff=(drag+weight*Math.sin(s.gamma*D))/maxT*100
   s.throttle=clamp(ff+3.5*(s.speed-s.spd),0,100)
   if(s.app&&s.h<s.elev+11)s.throttle=0
 }
 spool(s,k)
 const thrust=available?maxT*s.n1*.01:0
 const burn=available?Math.min(s.fuel,k*((s.idx>=7?.105:.065)+polar.sfc*thrust/1000)):0
 s.flow=k>0?burn/k:0
 s.fuel=Math.max(0,s.fuel-burn);s.m-=burn
 const normal=lift+thrust*Math.sin(alpha*D)
 const net=(thrust*Math.cos(alpha*D)-drag)/s.m-g*Math.sin(s.gamma*D)
 if(ground){
   const load=Math.max(0,(weight-normal)/s.m)
   const auto=s.touch&&s.autoBrake&&s.throttle<5?s.autoBrake:0
   const friction=s.six?runwayContact(s,k,g,normal,s.brake?1:[0,.49,.68,.89][auto],s.wx?.grip??1,input.yaw||s.stick.roll*.6,s.spd>90&&!s.touch?Math.min(3.2,input.pitch*1.3):0,(s.asymmetry||0)*s.span*.5*maxT):load*(s.brake?.43*(s.wx?.grip??1):auto?[0,.21,.29,.38][auto]*(s.wx?.grip??1):.018)
   s.v=Math.max(0,s.v+(net-friction)*k)
   if(normal>weight&&s.pitch>3&&!s.spoiler){s.ground=false;s.v=Math.max(1,s.v-wind);s.gamma=.3}
 }else if(body){
   fly(s,k,{lift,drag,thrust,maxT:available?maxT:0,g,q,rollCmd,pitchCmd,rudder:input.yaw})
 }else{
   s.v=Math.max(22,s.v+net*k)
   s.gamma=clamp(s.gamma+k*(normal*Math.cos(s.bank*D)/s.m-g*Math.cos(s.gamma*D))/s.v/D,-75,40)
 }
 s.stall=!s.ground&&(alpha>peak||q*s.S*(base+polar.slope*peak)*Math.cos(s.bank*D)<weight*.94)
 s.spd=(s.ground?Math.max(0,s.v-wind):s.v)*Math.sqrt(sigma)*KT
 if(!body)s.hdg=(s.hdg+k*((ground&&s.six?0:thrustYaw(s,available?maxT:0,dt))+(ground?0:g*Math.tan(s.bank*D)/s.v/D)+(ground?s.six?s.wheels.yaw/D:clamp(s.v*.65,0,9)*(input.yaw||s.stick.roll*.6):input.yaw*2))+360)%360
 if(s.touch&&s.lnav&&s.ground)s.hdg+=clamp(diff(s.axis-s.hdg)-cross*.12,-5,5)*dt*2
 s.vs=s.ground?0:s.v*Math.sin(s.gamma*D)+(s.gust||0)
 const dist=k*(ground&&!s.ground?s.v+wind:s.v)*Math.cos(s.gamma*D)
 const lateral=ground&&s.six?s.wheels.side*k:0
 const east=lateral*Math.cos(s.hdg*D)+(body?body.ve*k:dist*Math.sin(s.hdg*D))+(ground?0:s.wind*k)
 const north=body?body.vn*k:dist*Math.cos(s.hdg*D)-lateral*Math.sin(s.hdg*D)
 s.x+=east;s.z-=north
 if(s.mode==='ocean'){
   s.lat+=north/R/D
   s.lon=diff(s.lon+east/(R*Math.cos(s.lat*D))/D)
   s.x=0;s.z=0
 }else{
   s.lat=s.refLat-s.z/R/D;s.lon=s.refLon+s.x/(R*Math.cos(s.refLat*D))/D
 }
 s.h+=s.vs*k
 const floor=height(s.x,s.z)
 s.agl=s.h-floor
 const [l,c]=strip(s.x,s.z,s.axis),onStrip=s.mode!=='tour'&&s.mode!=='ocean'&&Math.abs(c)<=s.halfWidth&&l>=0&&l<=s.runLength
 if(s.ground&&!onStrip)s.end='偏離跑道'
 if(!s.ground&&s.agl<=0){
   if(!onStrip||s.gearPos<1||s.vs< -4||Math.abs(s.bank)>8||Math.abs(diff(s.hdg-s.axis))>12||s.pitch>13||s.pitch< -3){
     s.end=!onStrip?'碰觸地形':s.gearPos<1?'起落架未鎖定':'落地姿態或下降率超限'
   }else{
     if(body)touchdown(s)
     s.touch={vs:s.vs,c,l};s.v=body?Math.hypot(body.vn,body.ve+s.wind):Math.max(0,s.v*Math.cos(s.gamma*D)+wind);s.rigid=null;s.ground=true;s.gamma=0;s.vs=0
     s.ap=s.at=s.app=false;s.throttle=0
     s.score=Math.max(0,Math.round(100-Math.abs(s.touch.vs)*8-Math.abs(c)-Math.abs(l-350)/40))
   }
   s.h=floor
 }
 if(!s.ops&&s.ground&&s.touch&&s.v<.5)s.end='降落成功'
 if(s.spd>395||s.v>310)s.end='超速，結構超限'
 if(s.h>13500)s.end='超出模擬升限'
}

// Match the horizontal displacement used by tick(). Wind only advects airborne aircraft.
export function groundSpeed(s){
 if(s.ground)return Math.abs(s.v)*KT
 if(s.six&&s.rigid)return Math.hypot(s.rigid.vn,s.rigid.ve+s.wind)*KT
 const horizontal=s.v*Math.cos(s.gamma*D)
 return Math.hypot(horizontal*Math.sin(s.hdg*D)+s.wind,horizontal*Math.cos(s.hdg*D))*KT
}
