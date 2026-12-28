import {robe,torchFlame} from './robe.js'
import * as T from 'three'
export function harbor(id,{near,add,box,beam,oval,shaft},skipHead=false){
 if(id==='liberty'){
   const mint=0x699f8e,patina=0x528b7b,edge=0x88b6a0,granite=0xb39b82,gold=0xe8b63a
   // Authentic 11-point star-shaped Fort Wood fortification (granite perimeter wall + recessed lawn courtyard)
   const starPts=[]
   for(let i=0;i<22;i++){
     const a=i*Math.PI/11,rad=i%2?20.5:30.5
     starPts.push(new T.Vector2(Math.sin(a)*rad,Math.cos(a)*rad))
   }
   const fortShape=new T.Shape(starPts)
   const fortGeo=new T.ExtrudeGeometry(fortShape,{depth:6.4,bevelEnabled:true,bevelThickness:.4,bevelSize:.35,bevelSegments:2})
   fortGeo.rotateX(-Math.PI/2)
   add(fortGeo,granite,0,.2,0)
   const lawnPts=starPts.map(p=>p.clone().multiplyScalar(.78))
   const lawnGeo=new T.ExtrudeGeometry(new T.Shape(lawnPts),{depth:.5,bevelEnabled:false})
   lawnGeo.rotateX(-Math.PI/2)
   add(lawnGeo,0x55734a,0,6.65,0)
   for(const [y,r,t,h] of [[10,20,17,7],[16,17,16,5.5],[21,15,15,5],[30,13,10,14],[38,13,13,3],[42,10,9,6],[46,11,11,2]]){
     shaft(granite,0,y,0,r,t,h,4).rotation.y=Math.PI/4
   }
   for(let i=0;i<4;i++)for(let k=-3;k<=3;k++){
     const a=i*Math.PI/2
     box(0x4f433c,8.48*Math.sin(a)+k*1.91*Math.cos(a),34,8.48*Math.cos(a)-k*1.91*Math.sin(a),1,3.7,.45).rotation.y=a
   }
   if(near)robe({add,box,oval,beam,shaft})
   else{
   shaft(patina,0,57,0,8.78,5.2,21,22).scale.z=.8
   shaft(mint,0,69,0,5.3,6.9,8).scale.z=.7
   for(let i=0;i<(near?25:11);i++){
     const a=i*2*Math.PI/(near?25:11),x=Math.sin(a),z=Math.cos(a)
     beam(i%3?mint:edge,[x*8,47,z*6.4],[x*4.6,67,z*3.4],.77,.42)
   }
   for(let i=0;i<6;i++)beam(mint,[-5.6,73-i*.81,2.1],[4.5,65-i*.9,3.4],.81,.43)
   }
   if(!skipHead){
   // Refined classical neoclassical head, wavy chignon hair, 25-window crown band, and 7 slender rays
   shaft(patina,0,73.1,0,1.72,1.55,2.6,18)
   oval(mint,0,76.3,.1,2.18,3.25,2.45)
   // Sculpted nose bridge & subtle hairline
   beam(edge,[0,77.1,2.42],[0,75.8,2.62],.24,.18,6)
   oval(patina,0,76.9,-.95,2.32,2.55,1.95) // classical swept hair mass
   oval(patina,0,75.3,-2.55,1.15,1.05,1.0) // rear chignon bun
   shaft(patina,0,78.35,.15,2.55,2.42,1.15,24)
   // Dark crown observation window strip (25 windows)
   for(let j=-4;j<=4;j++){
     const a=j*.33
     box(0x16262e,2.56*Math.sin(a),78.42,.15+2.52*Math.cos(a),.34,.42,.16).rotation.y=a
   }
   // 7 slender radiating crown spikes
   for(let j=-3;j<=3;j++){
     const a=j*.47
     beam(mint,[2.4*Math.sin(a),78.55,.15+2.35*Math.cos(a)],[6.2*Math.sin(a),81.05,.15+5.4*Math.cos(a)],.36,.03,8)
   }
   }
   if(!near)beam(patina,[-4.5,71,0],[-7.5,77,0],3.0,1.9)
   else beam(0x699986,[-4.65,70,0],[-7.5,77,0],2.05,1.24,24)
   beam(near?0x79aa92:edge,[-7.36,76.1,-.16],[-8.8,85,1.5],1.48,.88,near?24:8)
   oval(mint,-8.8,85,1.5,1.12,1.5,1.08)
   // Detailed torch handle, balcony collar, railing, and 24K gold sculpted multi-tongue flame (replaces egg)
   shaft(patina,-8.8,86.1,1.5,.74,.96,5.8,14)
   if(!near)shaft(patina,-8.8,88.1,1.5,.94,1.85,2.6,18)
   shaft(mint,-8.8,89.7,1.5,1.61,1.52,.32,24)
   if(near)torchFlame(add,gold)
   else beam(gold,[-8.8,89.77,1.5],[-8.2,93.3,1.55],1.29,.06,12)
   beam(patina,[4.5,72,0],[7,65,1],2.5,1.85)
   box(mint,5.8,69.1,3.25,4.2,7.4,.95).rotation.z=-.32
   if(near){
     for(const [u,v,w,h] of [[0,3.49,3.96,.11],[0,-3.49,3.96,.11],[-1.92,0,.11,7],[1.92,0,.11,7]]){
       box(0x79aa92,5.8+.949*u+.315*v,69.1-.315*u+.949*v,3.74,w,h,.09).rotation.z=-.32
     }
   }
   beam(edge,[7,65,1],[4.9,68,4],1.5,.95)
 }else if(id==='bridge'){
   const steel=0x43525b
   box(steel,0,51,0,48,6,1055);box(0x736e62,0,54.2,0,45,.5,1055)
   const arch=(d,z,j)=>[d*19,(j?134:106)-(j?65:93)*(z/252)**2,z]
   for(const d of [-1,1]){
     for(let i=-12;i<12;i++){
       const z=21*i
       for(let j=0;j<2;j++)beam(steel,arch(d,z,j),arch(d,z+21,j),3)
       beam(steel,arch(d,z,0),arch(d,z,1),1.24)
       beam(steel,arch(d,z,+(i%2===0)),arch(d,z+21,+(i%2!==0)),1.28)
       if(near)beam(steel,arch(d,z,1),arch(-d,z,1),1.1)
       if(Math.abs(i)<9)beam(steel,arch(d,z,0),[d*19,52,z],.87)
     }
     for(const sign of [-1,1]){
       const x=d*26,z=sign*280
       box(0xa29077,x,41,z,18,84,27)
       box(0xc1b196,x,84,z,20,6,28)
       for(let j=1;j<=3;j++)box(steel,d*19,25,sign*(280+j*63),7,51,10)
     }
   }
 }else{
   const ivory=0xf7f1df
   // Stepped waterfront, projecting promenades, glazing, and stepped south forecourt.
   box(0x786858,0,.75,5,117,2.4,187)
   box(0xb59f89,0,2.1,5,116,.51,186)
   box(0x826755,0,5.3,-6,103,6,145)
   box(0x33464b,0,9.5,-8,98,5.6,141)
   box(0xcbb79e,0,12.41,-6,103,1.08,146)
   for(const side of [-1,1]){
     for(let j=0;j<3;j++)box(0xa18f7c,side*52,3+j*1.54,-5,2.4,1.47,143)
     for(let j=-23;j<=21;j++)box(0xc4b095,side*50.5,9.64,j*3.1-4,.48,4.68,.38)
     box(0xddd1ba,side*50.4,8.19,-7,2.64,.5,143)
     if(near)for(let j=-22;j<24;j++){
       box(0x52493f,side*57.4,2.86,j*3.8,.09,1.15,.1)
       box(0xb4aca4,side*57.4,3.43,j*3.8,.14,.12,3.8)
     }
   }
   for(let i=0;i<32;i++)box(i%2?0xbfa58e:0xb19986,0,12.77-i*.33,65+i,91,.38,1.2)
   for(let j=-14;j<=14;j++){
     box(0x193745,j*3.35,7.3,-78.1,3.22,8.8,.44)
     box(0xbaa997,j*3.35,7.7,-78.38,.24,8.8,.5)
   }
   for(const side of [-1,1]){
     box(0x25414d,side*51,10,0,1,4,147)
     for(let j=-25;j<=25;j++)box(0xcab397,side*51.6,9.5,j*2.9,.45,5,.45)
   }

   // Curved ribbed shells on the two principal halls and the smaller foyer.
   function sail(x,z,w,len,h,dir){
     const u=near?26:10,v=near?24:8
     const surface=(t,b)=>{
       const arc=Math.sin(t*1.24)/Math.sin(1.24),a=b*1.5
       const span=w*(.06+.94*arc)*Math.sin(a)
       return [x+span,13+h*arc*(.032+.968*Math.cos(a)),z+dir*(len*(.18*t+.82*t*t)-len*.55*arc*b*b)]
     }
     const pts=[],ix=[]
     for(let i=0;i<=u;i++)for(let j=0;j<=v;j++){
       pts.push(...surface(i/u,2*j/v-1))
       const k=i*(v+1)+j
       if(i&&j)ix.push(k,k-v-1,k-1,k-1,k-v-1,k-v-2)
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
     add(g,ivory,0,0,0)
     for(let j=0;j<=v;j++){
       const b=2*j/v-1,[X,Y,Z]=surface(1,b)
       const low=(x1,z1)=>[x1,13,z1+dir*(5-4*b*b)]
       if(j<v){
         const [X2,Y2,Z2]=surface(1,2*(j+1)/v-1)
         const window=new T.BufferGeometry()
         window.setAttribute('position',new T.Float32BufferAttribute([...low(X,Z),...low(X2,Z2),X2,Y2,Z2,X,Y,Z],3))
         window.setIndex([0,1,2,0,2,3]);window.computeVertexNormals()
         add(window,j%4?0x274351:0x355563,0,0,0)
       }
       beam(0x95795a,low(X,Z),[X,Y,Z],near?.155:.23,near?.105:.16,5)
       if(near&&j%2===0)beam(0xe1ded0,[X,13,Z-4*dir],[X,Y,Z],.27,.15,5)
       if(near)for(let i=0;i<8;i++)beam(0xdfdace,surface(i/8,b),surface((i+1)/8,b),.087,.087,4)
     }
     for(let j=0;j<v;j++)beam(ivory,surface(1,2*j/v-1),surface(1,2*(j+1)/v-1),.81)
   }
   for(const [x,k,z] of [[-22,1,-6],[21,.84,7]]){
     for(const [a,l,h,d] of [[-18,49,32,-1],[7,47,51,-1],[20,35,43,-1],[18,28,34,1],[34,22,25,1]])sail(x,z+a*k,20*k,l*k,h*k,d)
   }
   sail(34,57,10,16,16,-1)
 }
}
