import {roadPaint} from './reflected-light.js'
import * as T from 'three'

// Two instanced draws per type: painted sheet metal, then glazing and trim.
function model(bus){
 const body=[],trim=[],colors=[],tint=new T.Color()
 function face(c,a,b,d,e){
   const target=c===null?body:trim
   target.push(...a,...b,...d,...d,...e,...a)
   if(c!==null){
     tint.setHex(c)
     for(let i=0;i<6;i++)colors.push(tint.r,tint.g,tint.b)
   }
 }
 function section(c,rows){
   const rings=rows.map(([z,w,y,h,b])=>[
     [-w*.84,y,z],[-w,y+.09,z],[-w,h-.09,z],[-b,h,z],[b,h,z],
     [w,h-.09,z],[w,y+.09,z],[w*.84,y,z]])
   for(let j=1;j<rings.length;j++)for(let i=0;i<8;i++){
     const k=(i+1)%8
     face(c,rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i])
   }
   for(const ring of [rings[0],rings.at(-1)].map((r,i)=>i?r:[...r].reverse()))for(let i=0;i<3;i++)
     face(c,ring[i],ring[i+1],ring[6-i],ring[7-i])
 }
 const glass=0x233844,tyre=0x202229
 if(bus){
   section(null,[[-5.91,1.13,.4,1.68,1.02],[-5.66,1.29,.32,1.68,1.2],[5.64,1.29,.32,1.68,1.2],[5.85,1.14,.4,1.68,1.08]])
   section(glass,[[-5.85,1.11,1.4,2.91,1],[-5.6,1.26,1.4,2.93,1.14],[5.6,1.26,1.4,2.93,1.14],[5.8,1.11,1.4,2.91,1]])
   section(0xd8ded9,[[-5.8,1.11,2.86,3.14,.9],[-5.52,1.27,2.86,3.25,1.1],[5.6,1.27,2.86,3.25,1.1],[5.8,1.13,2.86,3.14,.9]])
   for(let i=-5;i<=5;i++)section(0x151d21,[[i-.04,1.27,1.42,2.9,1.22],[i+.04,1.27,1.42,2.9,1.22]])
 }else{
   section(null,[[-2.26,.77,.37,.79,.63],[-2.04,.898,.27,.96,.77],[-1.25,.925,.24,1.01,.84],[1.33,.925,.24,1.07,.82],[2.1,.88,.31,1.02,.74],[2.24,.78,.41,.9,.64]])
   section(glass,[[-1.38,.85,.94,1.07,.73],[-.57,.8,.94,1.51,.672],[.69,.81,.94,1.5,.694],[1.57,.84,.94,1.08,.71]])
   section(null,[[-.62,.69,1.41,1.55,.57],[.67,.694,1.41,1.54,.57]])
   section(0x182428,[[.01,.824,1,1.48,.68],[.116,.826,1,1.48,.68]])
 }
 const w=bus?1.32:.946,r=bus?.49:.321,z=bus?3.7:1.39
 for(const side of [-1,1]){
   for(const center of [-z,z]){
     const point=(i,rad,x)=>[side*x,r+.03+rad*Math.sin(i*Math.PI/5),center+rad*Math.cos(i*Math.PI/5)]
     for(let i=0;i<10;i++){
       face(tyre,point(i,r,w),point(i+1,r,w),point(i+1,r,w-.23),point(i,r,w-.23))
       face(tyre,point(i,r,w),point(i+1,r,w),point(i+1,r*.58,w),point(i,r*.58,w))
       face(0x9ca3a5,point(i,r*.58,w),point(i+1,r*.58,w),point(i,0,w),point(i,0,w))
     }
   }
   for(const end of [-1,1]){
     const z=end*(bus?5.94:2.267),x=side*w*.73,a=bus?.215:.158,h=bus?.85:.65
     face(end===1?0xb52d21:0xf0eddc,[x-a,h,z],[x+a,h,z],[x+a,h+.14,z],[x-a,h+.14,z])
   }
 }
 // Separate mirror housings, rain gutters, door shut lines and handles.
 for(const s of [-1,1]){
   const x=(bus?1.30:.93)*s
   const mirror=bus?-5.48:-.88,y=bus?2.39:1.09
   face(0x19242c,[x,y,mirror],[x+s*.21,y,mirror],[x+s*.21,y+.14,mirror],[x,y+.14,mirror])
   for(const z of (bus?[-5,-4,.2,1.2]:[-1.24,.08,1.31])){
     face(0x394148,[x,.42,z],[x,.42,z+.019],[x,.96,z+.019],[x,.96,z])
     face(0xacb3b3,[x,.84,z-.19],[x,.84,z-.03],[x,.872,z-.03],[x,.872,z-.19])
   }
 }
 const d=bus?5.85:2.2
 face(0x292e34,[-w,.06,-d],[w,.06,-d],[w,.06,d],[-w,.06,d])
 return [body,trim].map((vertices,i)=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   if(i)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeVertexNormals()
   return g
 })
}
export function vehicles(group,points,bus=false){
 if(!points.length)return
 const palette=bus?[0x508391,0x426287,0xb8c0bd]:[0x7b898d,0xdfdfd7,0x59748d,0x3a454b,0x914240,0xe0af42,0xd4d5d4]
 const o=new T.Object3D(),col=new T.Color()
 model(bus).forEach((geo,i)=>{
   const m=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:!!i,shininess:28})
   roadPaint(m,i)
   const instances=new T.InstancedMesh(geo,m,points.length)
   points.forEach(([x,y,z,a,seed],j)=>{
     o.position.set(x,y,z);o.rotation.y=a;o.updateMatrix()
     instances.setMatrixAt(j,o.matrix)
     if(!i)instances.setColorAt(j,col.setHex(palette[seed%palette.length]))
   })
   group.add(instances)
 })
}
