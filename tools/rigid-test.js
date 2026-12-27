import assert from 'node:assert/strict'
import {quaternion,matrix,rotate,fly,velocityFrame,inertia} from '../rigid.js'
import {create,tick,engage,strip} from '../physics.js'
import {services,plan} from '../navigation.js'
import {briefing,setup} from '../ops.js'
import {taxiRoute} from '../taxi.js'
import places from '../places.json' with {type:'json'}
const near=(x,y,tol=1e-7)=>assert(Math.abs(x-y)<tol,x+' expected '+y)
const controls={pitch:0,roll:0,yaw:0}
for(const angles of [[0,0,90],[38,-7,181],[-25,89,330]]){
 const q=quaternion(...angles),m=matrix(q)
 near(Math.hypot(...q),1)
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)near(m[3*i]*m[3*j]+m[3*i+1]*m[3*j+1]+m[3*i+2]*m[3*j+2],+(i===j))
}
for(let k=0;k<3;k++){
 const b={attitude:[1,0,0,0],rates:[0,0,0]},I=[5,10,15],M=[0,0,0]
 M[k]=I[k]*Math.PI
 for(let n=0;n<600;n++)rotate(b,1/600,I,M)
 near(b.rates[k],Math.PI);near(b.attitude[k+1],Math.SQRT1_2);near(b.attitude[0],Math.SQRT1_2)
}
console.log('rotation axes, orthonormal basis and 90-degree constant torque PASS')
const v=create(places[0],5,'tour')
Object.assign(v,{hdg:0,bank:0,pitch:0,gamma:0,v:100})
velocityFrame(v)
fly(v,.1,{lift:v.m*9.81,drag:0,thrust:v.m*5,maxT:0,g:9.81,q:5000,rollCmd:0,pitchCmd:0,rudder:0})
near(v.rigid.vn,100.5);near(v.rigid.ve,0);near(v.rigid.vd,0)
console.log('NED force balance and acceleration PASS')
for(let i=0;i<9;i++){
 const s=create(places[0],i,'tour')
 assert(inertia(s).every(x=>x>0))
 s.bank=0
 for(let j=0;j<120;j++)tick(s,1/60,{pitch:.1,roll:.8,yaw:.25},()=>0)
 assert(s.bank>2&&s.rigid.rates.every(Number.isFinite))
 const yaw=create(places[0],i,'tour');yaw.bank=0
 for(let n=0;n<120;n++)tick(yaw,1/60,{...controls,yaw:.7},()=>0)
 assert(yaw.rigid.beta<-.001)
 near(Math.hypot(...s.rigid.attitude),1)
 const distances=[]
 for(const autoBrake of [1,2,3]){
   const t=create(places[1],i,'land')
   t.autoBrake=autoBrake;engage(t);t.app=true
   for(let j=0;j<11000&&!t.end;j++){
     if(t.touch)t.spoiler=true
     tick(t,1/60,controls,()=>t.elev)
   }
   assert.equal(t.end,'降落成功')
   distances.push(Math.round(strip(t.x,t.z,t.axis)[0]))
 }
 assert(distances[0]>distances[1]&&distances[1]>distances[2])
 console.log(s.model,'bank',s.bank.toFixed(2),'sideslip',(yaw.rigid.beta*180/Math.PI).toFixed(2),'stop m',distances)
}
for(let i=6;i<services.length;i++){
 const n=plan(i),s=create(n.from,5,'takeoff')
 const b=briefing(5,i,0,205,2000),o=setup(s,b)
 assert.equal(b.entries[1][2],n.origin.name)
 assert.equal(b.entries[2][2],n.dest.name)
 assert.equal(b.entries[3][2],n.from[3].split(' ')[1])
 assert.equal(+b.entries[4][2]*100,n.cruise)
 const outbound=o.r,ax=n.row[6]*Math.PI/180
 Object.assign(s,{x:1300*Math.sin(ax),z:-1300*Math.cos(ax),axis:n.row[6]})
 const inbound=taxiRoute(s,true)
 assert(outbound.hold>100&&inbound.total>100)
 near(strip(...outbound.point(outbound.total),n.from[6])[1],0)
 console.log(n.origin.name,n.dest.name,Math.round(n.total/1000)+' km','FL'+n.cruise/100,outbound.names.join('/'),inbound.names.join('/'),b.stand)
}
