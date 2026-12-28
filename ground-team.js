import {workCloth,staffPass} from './workwear.js'
import {uniform} from './ramp-uniform.js'
import * as T from 'three'
import {asset} from './models.js'
import {mesh,box} from './jet.js'
import {batchBoxes} from './airside.js'
import {clamp} from './physics.js'
const cloth=c=>new T.MeshLambertMaterial({color:c})
const navy=workCloth(0x243746),dark=cloth(0x18242e),web=cloth(0xd3ddd9),lime=cloth(0xd2ef34)
const glove=cloth(0x4e5964),orange=workCloth(0xf59029),skin=cloth(0xc28f72),red=workCloth(0xc43d2a)
function joint(parent,x,y,z){
 const j=new T.Group()
 parent.add(j);j.position.set(x,y,z)
 return j
}
function segment(parent,mat,y,h,a,b){
 return mesh(parent,new T.CylinderGeometry(a,b,h,12),mat,0,y,0)
}
function oval(p,m,x,y,z,a,b,c){
 const obj=mesh(p,new T.SphereGeometry(1,12,8),m,x,y,z)
 obj.scale.set(a,b,c)
 return obj
}
function sleeve(body,side,color){
 const shoulder=joint(body,side*.214,.435,0)
 // A continuous shoulder cap, curved sleeve and turned cuff. The
 // reflective band shares the same vertices and follows every fold.
 const shape=[[.061,-.252],[.074,-.246],[.073,-.239],[.071,-.233],[.078,-.214],[.074,-.193],[.075,-.161],[.083,-.15],[.078,-.135],[.083,-.104],[.085,-.057],[.089,-.029],[.087,.001],[.079,.026],[.063,.046],[.039,.062],[.001,.069]]
 const g=new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),28)
 const xyz=g.attributes.position
 for(let i=0;i<xyz.count;i++){
   const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i)
   const a=Math.atan2(x,z)
   const k=1+.034*Math.sin(a*7+y*32)+.021*Math.cos(a*11-y*15)
   xyz.setXYZ(i,x*k,y+.004*Math.sin(a*3+y*18),z*k*1.055)
 }
 g.computeVertexNormals()
 mesh(shoulder,g,color)

 segment(shoulder,skin,-.271,.096,.057,.053)
 const elbow=joint(shoulder,0,-.312,0);elbow.name='Elbow'
 oval(elbow,skin,0,0,0,.056,.059,.059)
 const profile=[[.036,-.262],[.037,-.215],[.041,-.168],[.054,-.105],[.059,-.059],[.055,0]]
 mesh(elbow,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),16),skin)

 segment(elbow,glove,-.25,.072,.049,.047)
 const hand=joint(elbow,0,-.304,0);hand.name='Wrist'
 asset(hand,'glove',0,0,0,1.1,72).scale.x=-side*1.1
 return {shoulder,elbow,hand,side}
}
function outfit(g,role,head){
 box(g,navy,0,.49,.077,.087,.075,.019)
 box(g,web,.057,.327,.134,.072,.093,.008)
 staffPass(g,role)
 box(g,dark,.057,.384,.142,.019,.027,.01)
 for(let i=0;i<6;i++)box(g,navy,-.108,.314-i*.009,.154,.049,.004,.005)
 for(const x of [-.128,-.108,-.088])box(g,web,x,.252,.155,.011,.008,.004)
 box(g,dark,-.167,.072,0,.059,.117,.09)
 oval(head,dark,-.041,.632,.127,.019,.011,.01)
 const boom=mesh(head,new T.CylinderGeometry(.003,.004,.137,6),dark,-.077,.652,.07)
 boom.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.06,-.04,.12).normalize())
 batchBoxes(g)
}

// World-space feet remain independent of the service vehicle. In particular
// the compact tanker must never shrink its operator or slide them sideways.
export function groundWorker(parent,role,x,z,heading,arrival=0){
 const person=joint(parent,x,0,z),body=joint(person,0,.91,0)
 person.name='Ground crew '+role
 person.rotation.y=heading
 const signal=role==='signal'
 const {head,pivot}=uniform(body,role)
 outfit(body,role,head)
 const arms=[],legs=[]
 for(const side of [-1,1]){
   const thigh=joint(person,side*.103,.91,side*.047)
   asset(thigh,'trouser')
   const knee=joint(thigh,0,-.425,0)
   asset(knee,'calf')
   segment(knee,web,-.232,.039,.077,.077).scale.z=1.17
   segment(knee,lime,-.264,.026,.078,.078).scale.z=1.16
   box(thigh,navy,side*.074,-.189,0,.063,.156,.132)
   box(thigh,dark,side*.077,-.139,0,.069,.032,.144)
   legs.push({thigh,knee,side})
   arms.push(sleeve(body,side,role==='bags'?red:role==='fuel'?navy:orange))
 }
 let flag
 if(signal){
   const hand=arms[0].hand
   segment(hand,glove,-.045,.29,.019,.019).rotation.z=Math.PI/2
   mesh(hand,new T.TorusGeometry(.055,.012,8,18),web,.172,-.04,0)
   flag=joint(hand,.213,-.04,0)
   box(flag,red,0,-.26,0,.118,.53,.023)
   for(let i=0;i<4;i++)box(flag,web,0,-.12-.084*i,0,.119,.031,.026)
 }
 return (time,a)=>{
   pivot.rotation.y=.17*Math.sin(time*1.89)+(role==='bags'?.54:0)
   if(signal){
     body.rotation.y=.084*Math.sin(time*1.8)
     arms[0].shoulder.rotation.z=-2.71
     arms[0].elbow.rotation.x=-.46
     arms[0].hand.rotation.z=2.71
     flag.rotation.z=.19*Math.sin(time*4)
     arms[1].shoulder.rotation.z=2.54+.32*Math.sin(time*4.45)
     arms[1].elbow.rotation.x=-.61-.25*Math.cos(time*4.45)
     return
   }
   pivot.rotation.x=.085+.055*Math.sin(time*2.46)
   const approach=Math.max(0,arrival-a.time)
   const exit=a.lower*.44+a.clear
   const dist=Math.max(approach,exit)
   const walking=dist>0
   person.visible=dist<6.8
   if(!person.visible)return
   person.position.z=z+dist*1.17
   person.rotation.y=heading+Math.atan2(Math.sin((approach?Math.PI:0)-heading),Math.cos((approach?Math.PI:0)-heading))*clamp(dist*1.8,0,1)
   const gait=(approach?-1:1)*dist*5.65
   const reach=walking?0:role==='bags'?Math.pow(.5+.5*Math.cos((time-.125)*Math.PI*1.6),2):.36+.19*Math.sin(time*2.3)
   const bend=walking?0:.042+(role==='bags'?.083:.24)*reach
   body.rotation.x=bend;body.rotation.y=walking?-.1*Math.sin(gait):role==='bags'?.022*Math.sin(time*1.7):.095*Math.sin(time*1.7)
   body.position.y=.91-(walking?.036*Math.abs(Math.sin(gait)):.028*reach)
   for(const {thigh,knee,side} of legs){
     const swing=side*Math.sin(gait)
     const flex=walking?Math.max(0,side*Math.cos(gait))*.68:.08+.28*reach
     thigh.position.y=body.position.y
     thigh.rotation.x=walking?swing*.405-flex*.48:-flex*.5-side*.066
     knee.rotation.x=flex
   }
   for(const {shoulder,elbow,hand,side} of arms){
     if(role==='bags'&&!walking){
       // The wrist rises on the worker's side of the belt before reaching
       // forward. Solve the elbow and shoulder in the sagittal plane.
       const f=clamp(reach/.55,0,1),up=-.074+.325*f*f*(3-2*f)
       const forward=.125+.423*reach*reach
       const a=.312,b=.304
       const flex=Math.acos(clamp((forward*forward+up*up-a*a-b*b)/(2*a*b),-1,1))
       shoulder.rotation.z=side*.026
       shoulder.rotation.x=-Math.atan2(forward,-up)+Math.atan2(b*Math.sin(flex),a+b*Math.cos(flex))-bend
       elbow.rotation.x=-flex
       hand.rotation.x=flex-shoulder.rotation.x-bend-1.58
       continue
     }
     hand.rotation.x=0
     const active=side>0
     const act=active?reach:0
     shoulder.rotation.z=side*(.12-.17*act)
     shoulder.rotation.x=walking?-.34*side*Math.sin(gait):-.21-.84*act-.08*Math.sin(time*2+side)
     elbow.rotation.x=walking?-.28:active?-1.19+act*.59:-.33
   }
 }
}
