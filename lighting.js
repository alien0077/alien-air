import * as T from 'three'
import {fieldData} from './field.js'
import {D,clamp} from './physics.js'
import {taxiRoute} from './taxi.js'
import {mesh} from './jet.js'
function lamps(group,pts,color,radius){
 const lights=new T.InstancedMesh(new T.SphereGeometry(radius,6,4),new T.MeshBasicMaterial({color,fog:true}),pts.length)
 const m=new T.Matrix4()
 pts.forEach(([x,y,z],i)=>lights.setMatrixAt(i,m.makeTranslation(x,y,z)))
 group.add(lights)
 return lights
}
export function fieldLights(group,row){
 const green=[],blue=[],white=[],yellow=[],stop=[],height=row[7]+.48
 for(const [kind,,width,,pts] of fieldData(row[0])){
   if(!kind.startsWith('taxi'))continue
   let next=0,j=0
   for(let i=1;i<pts.length;i++){
     const [x,z]=pts[i-1],[X,Z]=pts[i],len=Math.hypot(X-x,Z-z)
     if(!len)continue
     const u=(X-x)/len,v=(Z-z)/len
     for(;next<len;next+=23){
       const a=x+next*u,b=z+next*v
       green.push([a,height,b])
       if(j++%2===0)for(const sign of [-1,1]){
         const d=sign*(width||24)*.5
         blue.push([a+d*v,height+.16,b-d*u])
       }
     }
     next-=len
   }
 }
 const a=row[6]*D,L=row[8]||3660
 for(let i=0;i<L;i+=18){
   const pt=[i*Math.sin(a),height+.1,-i*Math.cos(a)]
   ;(i>L-600?yellow:white).push(pt)
 }
 const night=new T.Group();group.add(night);group.userData.lights=night
 lamps(night,blue,0x278cff,.54);lamps(night,green,0x00ff99,.39);lamps(night,white,0xfff8df,.48);lamps(night,yellow,0xffb314,.54)
 if(['tpe','fuk','kix','khh'].includes(row[0])){
   const r=taxiRoute({axis:row[6],length:68,nav:{from:row}}),t=r.hold+83,[x,z]=r.point(t),bearing=r.heading(t)*D
   for(let i=-13;i<=13;i+=2)stop.push([x+i*Math.cos(bearing),height+.42,z+i*Math.sin(bearing)])
   group.userData.stop=lamps(group,stop,0xff1611,.72)
   for(const j of [-1,1])lamps(group,[[x+15*j*Math.cos(bearing),height+1,z+15*j*Math.sin(bearing)]],0xffa00f,1)
   for(const i of [-3,-2,0,1]){
     const line=mesh(group,new T.BoxGeometry(27,.05,.48),new T.MeshBasicMaterial({color:0xfed245}),x+i*Math.sin(bearing),height-.26,z-i*Math.cos(bearing))
     line.rotation.y=-bearing
   }
 }
}
export function solar(s){
 const hour=((s.startHour??10)+s.time/3600+(s.lon-(s.clockLon??s.refLon))/15+48)%24
 const m=Math.floor(hour*60)
 const a=(hour-12)*15*D,lat=s.lat*D
 return {hour,label:String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),x:-Math.sin(a),y:Math.cos(a)*Math.cos(lat),z:Math.sin(lat)*Math.cos(a)}
}
export function illuminate(s,w,scene,light,fill){
 const sun=solar(s),wx=s.wx
 const night=clamp((.09-sun.y)*6,0,1),dusk=clamp(1-Math.abs(.075-sun.y)*5,0,1)
 const cloud=wx?Math.max(wx.cover*(wx.layer??1),wx.severity):0
 const flash=wx?.severity>.18&&s.time%5.3<.14?.53:0
 const fog=wx?Math.max((wx.layer??1)*.0016/wx.vis,.0011*wx.severity):0
 const u=w.uniforms
 const heading=(s.hdg+(wx?.az||0))*D
 const radius=wx?.center?Math.min(1,wx.radius/Math.max(wx.distance,1)):0
 u.cell.value.set(Math.sin(heading),-Math.cos(heading),radius)
 u.eye.value=wx?.id===6?1:0
 u.night.value=night;u.dusk.value=dusk;u.cloud.value=cloud;u.flash.value=flash;u.mist.value=fog
 u.sun.value.set(sun.x,sun.y,sun.z).normalize()
 light.position.set(sun.x,Math.max(.06,sun.y),sun.z)
 light.color.set(dusk>.4?0xffb477:0xfff4e6)
 light.intensity=2.5*(1-night)*(.98-cloud*.73)+flash
 fill.intensity=(1.65-cloud*.57)*(1-night*.89)+flash
 scene.fog.density=.000085+fog
 scene.fog.color.set(0xbad8ed).lerp(new T.Color(0x0b1424),night)
 const p=w.group.userData
 if(p.apron)p.apron.color.setScalar(1-night*.72-cloud*.08)
 if(p.facades)p.facades.forEach((m,i)=>m.emissiveIntensity=night*(i?.05:.52))
 if(p.lights)p.lights.visible=night>.05||cloud>.36||!!s.ops
 if(p.stop)p.stop.visible=!!s.ops&&['push','start','taxi','hold','wait','clear'].includes(s.ops.phase)
 return night
}
