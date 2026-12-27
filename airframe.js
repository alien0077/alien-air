import {paintFin} from './brand.js'
import {finish} from './finish.js'
import * as T from 'three'
import {clamp,D} from './physics.js'
const material=(color,roughness=.45,metalness=.21)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
const mesh=(parent,g,m,x=0,y=0,z=0)=>{
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
}
const vec=(...p)=>new T.Vector3(...p)
function patch(parent,mat,fn,cols,rows){
 const points=[],faces=[]
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const v=fn(j/cols,i/rows)
   points.push(v)
   const q=points.length-1
   if(i&&j)faces.push(q-cols-2,q-1,q,q-cols-2,q,q-cols-1)
 }
 const g=new T.BufferGeometry().setFromPoints(points)
 g.setIndex(faces);g.computeVertexNormals()
 return mesh(parent,g,mat)
}
export function flightWindows(jet,s,rings){
 const edge=finish(material(0x555e66,.28,.72),'steel'),glass=finish(material(0x06101b,.07,.55),'glass')
 const l=s.length,r=s.width/2,wide=s.idx===7,high=s.idx===8,bus=s.idx<=2||high
 const contours=wide?[[.049,.069,0],[.061,.075,.47],[.081,.091,.69],[.107,.109,.81]]:
   high?[[.012,.028,0],[.027,.037,.74],[.044,.053,1.01],[.067,.068,1.15]]:
   [[.02,.047,0],[.035,.056,.66],[.051,.068,.96],[.08,.083,1.12]]
 const gasket=material(bus?0x101c28:0x5a6369,.48,.31)
 for(const side of [-1,1]){
   for(let j=0;j<3;j++){
     function pane(u,v,h){
       const left=contours[j],right=contours[j+1]
       const lerp=(a,b,f)=>a+(b-a)*f
       const section=left.map((a,i)=>lerp(a,right[i],u))
       const t=100*lerp(section[0],section[1],v),i=Math.floor(t)
       const [,w,y,stretch]=rings[i].map((a,k)=>lerp(a,rings[i+1][k],t-i))
       const a=section[2]*(1.08-v*.16)
       return vec(side*(w+h)*Math.sin(a),y+(w+h)*Math.cos(a)*stretch,(t*.01-.5)*l-h*.42)
     }
     patch(jet,gasket,(u,v)=>pane(u,v,.015),8,5)
     patch(jet,glass,(u,v)=>pane(.045+u*.91,.052+v*.896,.034),8,5)
   }
   // Signature Airbus A350-1000 / ULR curved black "raccoon mask" wrap-around cockpit brow (zero z-fighting)
   if(s.idx===0||s.idx===2){
     const mask=material(0x0b121b,.28,.35)
     mask.polygonOffset=true;mask.polygonOffsetFactor=-2;mask.polygonOffsetUnits=-2
     patch(jet,mask,(u,v)=>{
       const lerp=(a,b,f)=>a+(b-a)*f
       const t=100*lerp(.018,.071,v),i=Math.min(rings.length-2,Math.floor(t))
       const [,w,y,stretch]=rings[i].map((a,k)=>lerp(a,rings[i+1][k],t-i))
       const a=lerp(0,1.16,u)*(1.05-v*.10)
       return vec(side*(w+.020)*Math.sin(a),y+(w+.020)*Math.cos(a)*stretch,(t*.01-.5)*l-.015)
     },10,4)
   }
   const probe=mesh(jet,new T.CylinderGeometry(.012,.032,.35,9),edge,side*r*.927,-.14*r,-.412*l)
   probe.rotation.x=-Math.PI/2;probe.rotation.z=side*.24
 }
 const dome=mesh(jet,new T.SphereGeometry(1,18,10),material(0xebeff0),0,r*(high?1.51:1)-.045,l*.106)
 dome.scale.set(r*.196,r*.077,l*.024)
 for(const [z,y] of [[-.185,1],[.187,1],[-.214,-1]]){
   const base=r*(y===1?(high?1.51:wide&&z<0?1.49:1):-1)
   const f=mesh(jet,new T.BoxGeometry(.055,r*.192,.32),edge,0,base+y*r*.05,z*l)
   f.rotation.x=y*.43
 }
}
export function pylon(eng,e,mat){
 const stations=[[-1.04,.02,.98,1.04],[-.58,.091,.8,1.23],[.24,.138,.72,1.48],[1.02,.113,.37,1.59],[1.74,.046,.55,1.35],[2.12,.006,.94,1.11]]
 for(const side of [-1,1]){
   patch(eng,mat,(u,v)=>{
     const [z,b,lo,hi]=stations[Math.round(u*5)]
     return vec(e*side*b*(.7+.3*Math.sin(v*Math.PI)),(lo+v*(hi-lo))*e,z*e)
   },5,4)
 }
 for(const i of [2,3])patch(eng,mat,(u,v)=>{
   const row=stations[Math.round(u*5)];return vec((v-.5)*row[1]*1.4*e,row[i]*e,row[0]*e)
 },5,1)
}
// Each movable surface is skinned about its own hinge axis, in aircraft coordinates.
export function tailplane(jet,s,{navy,white,panel,aqua},moving){
 const l=s.length,r=s.width/2,B=s.span*.5,H=l*(s.idx===8?.242:r<2.4?.213:.192)
 const pivot=vec(0,.56*r,.405*l),tip=vec(0,H,.451*l),axis=tip.clone().sub(pivot).normalize()
 const rudder=new T.Group();rudder.position.copy(pivot);jet.add(rudder)
 moving.push({a:rudder,type:'rudder',pivot,axis})
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 paintFin(canvas.getContext('2d'))
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const finPaint=finish(new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.34,metalness:.13}),'paint')
 const uv=[]
 for(let j=0;j<=16;j++)for(let i=0;i<=20;i++)uv.push(i/20,j/16)
 for(const side of [-1,1]){
   function fin(u,v){
     const front=.238+.181*v,back=.405+.046*v
     return vec(side*(.034+r*(1-.76*v)*.087*Math.sin(Math.PI*u)**.65),.57*r+(H-.57*r)*v,(front+u*(back-front))*l)
   }
   const tail=patch(jet,finPaint,fin,20,16)
   tail.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   patch(rudder,navy,(u,v)=>vec(side*(.014+.036*(1-u)),.57*r+(H-.57*r)*v,l*(.405+.046*v+u*(.053-.039*v))).sub(pivot),3,6)
   const at=(x,z)=>vec(side*B*(.022+.298*x),r*(.22+.60*x),l*z)
   const p=at(0,.398),q=at(1,.476),dir=q.clone().sub(p).normalize().multiplyScalar(side)
   const elevator=new T.Group();jet.add(elevator);elevator.position.copy(p)
   moving.push({a:elevator,pivot:p,axis:dir,type:'elevator'})
   for(const up of [-1,1]){
     patch(jet,white,(u,v)=>at(u,.298+.151*u+v*(.099-.073*u)).add(vec(0,up*(.034+.15*Math.sin(Math.PI*v))*(1-u*.68),0)),4,10)
     patch(elevator,panel,(u,v)=>at(u,.398+.078*u+v*(.034-.02*u)).sub(p).add(vec(0,up*(.036-v*.029),0)),4,2)
   }
 }
}
export function gearMotion(part,s,dt){
 const {tyres,side,radius,strut}=part
 const speed=s.six&&s.wheels?s.wheels.legs[part.legIndex].speed:s.ground?s.v:Math.max(0,(part.spin||0)-dt*18)
 part.spin=speed
 part.rotation=((part.rotation||0)-dt*speed/radius*(s.ops?.phase==='push'?-1:1))%(Math.PI*2)
 for(const tyre of tyres)tyre.rotation.x=part.rotation
 if(!side){
   const d=part.hdg===undefined?0:((s.hdg-part.hdg+540)%360-180)*D
   part.hdg=s.hdg
   if(dt>0){
     const turn=s.ground&&s.v>.5?clamp(-Math.atan2(d*s.length*.42,s.v*dt),-1.05,1.05):0
     strut.rotation.y+=(turn-strut.rotation.y)*(1-Math.exp(-dt*5))
   }
 }
}
