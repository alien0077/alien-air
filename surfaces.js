import {tyreSize} from './tyres.js'
import {gearStations} from './performance.js'
import {fan} from './propulsion.js'
import {gearMotion} from './airframe.js'
import {meshUrl} from './stream.js'
import {asset,tyre as aircraftWheel} from './models.js'
import * as T from 'three'
import {D,clamp} from './physics.js'
function add(parent,g,m,x=0,y=0,z=0){
 const a=new T.Mesh(g,m);parent.add(a);a.position.set(x,y,z);return a
}
// Closed aerofoil sections swept around their own hinge lines.
export function wingSet(jet,s,side,paints,moving){
 const {white,navy,panel,steel,dark}=paints,L=s.length,B=s.span/2,r=s.width/2
 const max=s.idx===3||s.idx===4,tip=s.idx===8?.79:s.idx===6?1.68:s.idx===5?.98:1.52
 const sections=[[.05,-.33,-.16,.115],[.405,-.1,.01,.166],[.77,.31,.155,.225],[.944,.71,.224,.274],[.982,.83,.24,.277],[1,tip,.274,.302]]
 if(s.idx===7||s.idx===1||max)sections[5]=[.99,1.78,.265,.293]
 const point=(j,t,dh=0)=>{
   const [x,y,a,b]=sections[j],thick=(b-a)*L*.065
   return new T.Vector3(x*B*side,r*y+thick*(.22*Math.sin(Math.PI*t)+dh),L*(a+(b-a)*t))
 }
 const part=(j,u,v,mat,type='',end=v)=>{
   const pts=[],faces=[],uv=[],m=10
   for(let i=0;i<2;i++)for(let k=0;k<m;k++){
     const t=[0,.07,.29,.67,1,1,.67,.29,.07,0][k]
     uv.push(side>0?i:1-i,t)
     const thickness=(v-u)*[.03,.29,.49,.39,.045,-.045,-.31,-.43,-.23,-.03][k]
     pts.push(...point(i+j,u+((i?end:v)-u)*t,thickness+(type==='spoiler'?.48:0)).toArray())
     const a=k,b=(k+1)%m
     if(!i)faces.push(a,b,a+m,b,b+m,a+m)
     if(!i&&k>1)faces.push(0,k-1,k,m,m+k,m+k-1)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(faces);g.computeVertexNormals()
   if(mat===paints.wing)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   const a=add(jet,g,mat)
   if(type){
     const pivot=point(j,u),axis=point(j+1,u).sub(pivot).normalize().multiplyScalar(side)
     g.translate(-pivot.x,-pivot.y,-pivot.z);a.position.copy(pivot)
     moving.push({a,pivot,axis,type,side,j})
   }
 }
 for(let j=0;j<5;j++){
   if(j===4){part(j,0,1,navy);continue}
   part(j,0,.135,steel,'slat')
   part(j,.137,.707,paints.wing)
   part(j,.71,.721,dark)
   if(j<2){
     part(j,.724,.998,panel,'flap')
     // Aft sliding carriages carry the panels beneath the fixed wing.
     for(const k of (j===0?[.34,.81]:[.37,.82])){
       const mount=point(j,.69).lerp(point(j+1,.69),k)
       mount.y-=.038*r
       const carriage=new T.Group()
       carriage.position.copy(mount)
       jet.add(carriage)
       const track=add(carriage,new T.BoxGeometry(.046*r,.053*r,.048*L),steel,0,-.034*r,.012*L)
       track.rotation.x=.095
       const housing=add(carriage,new T.SphereGeometry(1,16,10),white,0,-.071*r,.018*L)
       housing.scale.set(r*.073,r*.087,L*.036)
       moving.push({type:'rail',a:carriage,pivot:mount,j})
     }
     part(j,.51,.704,panel,'spoiler')
   }else part(j,.724,1,white,'aileron')
   for(const t of [.15,.26,.49,.7]){
     const line=new T.BufferGeometry().setFromPoints([point(j,t,.32),point(j+1,t,.32)])
     jet.add(new T.Line(line,new T.LineBasicMaterial({color:0x84919c,transparent:true,opacity:.45})))
   }
 }
 if(max||s.idx===8){
   const tip=add(jet,new T.BoxGeometry(.085,r*.96,L*.026),navy,...point(4,.55).toArray())
   tip.rotation.x=-.55;tip.rotation.z=side*.45
 }
 return point(4,.04)
}
export function bogies(jet,s,{steel,tyre,dark,white},moving){
 const r=s.width/2,L=s.length
 const {track,main,nose}=gearStations(s)
 const layout=[[0,nose,1]]
 for(const sign of [-1,1]){
   layout.push([sign*track/(2*r),main,r<2.4?1:[5,7,8].includes(s.idx)?2:3])
   if(s.idx>=7)layout.push([sign*.62,.102,s.idx===8?3:2])
 }
 for(const [l,z,count] of layout){
   const strut=new T.Group(),side=Math.sign(l)
   jet.add(strut);strut.position.set(l*r,-.41*r,z*L)
   const {radius,width}=tyreSize(s.idx,!side),h=1.57*r-radius
   add(strut,new T.CylinderGeometry(.125,.145,h,14),steel,0,-h/2)
   add(strut,new T.CylinderGeometry(.18,.18,h*.38,12),white,0,-h*.24)
   const brace=add(strut,new T.CylinderGeometry(.075,.075,h*.88,10),steel,0,-h*.4,.42)
   brace.rotation.x=-.36
   add(strut,new T.BoxGeometry(.19,.18,Math.max(.42,(count-1)*radius*2.53)),steel,0,-h,0)
   if(meshUrl('torqueLink')&&s.mode!=='tour')asset(strut,'torqueLink',0,-h,0,side?r/2.95:r/3.8,54)
   const tyres=[]
   for(let i=0;i<count;i++)for(const dx of [-1,1]){
     const pos=(i-(count-1)*.5)*radius*2.5
     const x=dx*radius*.69
     const wheel=aircraftWheel(strut,x,-h,pos,radius)
     wheel.scale.x=width/.74;tyres.push(wheel)
     if(dx>0)add(strut,new T.CylinderGeometry(radius*.18,radius*.18,radius*1.45,12),steel,0,-h,pos).rotation.z=Math.PI/2
   }
   const door=new T.Group();jet.add(door);door.position.copy(strut.position);door.position.y-=.36*r
   add(door,new T.BoxGeometry(.07,.57*r,count*radius*2.6),white,0,-.28*r)
   moving.push({legIndex:side===0?0:(z===.102?3:1)+(side>0?1:0),strut,side,door,tyres,radius,type:'gear'})
 }
}
export function animateJet(jet,s){
 const dt=Math.max(0,s.time-(jet.userData.lastTime??s.time));jet.userData.lastTime=s.time
 const fraction=s.flapPos/3
 if(jet.userData.glbGear){
   const show=s.gearPos>.15
   for(const g of jet.userData.glbGear)g.visible=show
 }
 for(const part of jet.userData.moving){
   const {a,type,side,axis,pivot,strut,door,j}=part
   if(type==='gear'){
     strut.position.y=-.205*s.width+(s.ground&&s.six?(s.wheels?.legs[part.legIndex]?.stroke??0):0)
     gearMotion(part,s,dt)
     const t=s.gearPos,x=clamp((t-(side?.17:.1))/.78,0,1)
     strut.visible=x>.03
     const f=1-x*x*(3-2*x)
     if(side)strut.rotation.z=-side*f*1.48
     else strut.rotation.x=-f*1.52
     door.visible=t>.01;door.rotation.z=(side||1)*1.5*(1-clamp(t*5,0,1))
     continue
   }
   let angle=0
   a.position.copy(pivot)
   if(type==='rail'){
     a.rotation.x=.20*fraction;a.position.z+=s.length*.003*fraction
     continue
   }
   if(type==='flap'){
     angle=fraction*(j?30:36)
     a.position.z+=s.length*(j?.004:.007)*fraction
     a.position.y-=s.width*.028*fraction
   }else if(type==='slat'){
     const d=Math.min(1,fraction*2)
     angle=-d*17;a.position.z-=s.length*.006*d;a.position.y-=s.width*.053*d
   }else if(type==='spoiler')angle=-s.spoilPos*49
   else if(type==='elevator')angle=-s.stick.pitch*19-clamp(s.pitch*.45,-6,6)
   else if(type==='rudder')angle=-s.stick.yaw*26
   else angle=-s.stick.roll*side*17
   a.quaternion.setFromAxisAngle(axis,angle*D)
 }
 jet.userData.fans.forEach((f,i)=>{
   const rpm=fan(s,s.idx<7?i:[1,0,2,3][i])
   f.rotation.z=(f.rotation.z+dt*rpm*.31)%(2*Math.PI)
 })
}
