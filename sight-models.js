import {landmarks,model} from './landmarks.js'
import {taipei101} from './taipei101.js'
import * as T from 'three'
import {monument} from './wonders.js'
import {batchBoxes} from './airside.js'
import {terrainHeight} from './terrain-height.js'
import {elevation} from './data.js'
import terrain from './assets/terrain.json'
import places from './places.json' with {type:'json'}

// Small independent study models. Local units are not navigation dimensions.
export function study(id){
 if(landmarks.some(m=>m.id===id))return model(id)
 const root=new T.Group(),mats=new Map()
 const material=c=>{
   if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.56,metalness:.14,side:T.DoubleSide}))
   return mats.get(c)
 }
 function add(g,c,x,y,z){
   const obj=new T.Mesh(g,material(c));obj.position.set(x,y,z);root.add(obj);return obj
 }
 const box=(c,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
 const cone=(c,x,y,z,r,t,h,n=12)=>add(new T.CylinderGeometry(t,r,h,n),c,x,y,z)
 const wood=0x714124,gold=0xf0b04b,plaster=0xfff2d5,rock=0x847969,slate=0x273441,glass=0x3e909d
 function roof(c,x,y,z,w,d,h){
   const points=[],indices=[]
   for(let side=0;side<2;side++)for(let j=0;j<=10;j++){
     const u=j/5-1,k=points.length/3
     points.push(x+w*.5*u,y+h*.19*u**4,z+(side-.5)*d,x+w*.31*u,y+h,z)
     if(j)indices.push(k-2,k,k-1,k-1,k,k+1)
   }
   points.push(x-w*.31,y+h,z,x+w*.31,y+h,z)
   indices.push(0,22,44,20,42,45)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals()
   add(g,c,0,0,0);box(c,x,y+h,z,w*.7,.27,.4)
 }
 if(id==='kumamoto'||id==='osaka'){
   const green=id==='osaka',c=green?0x397569:slate
   function keep(x,z,w,n){
     cone(rock,x,3,z,w*.92,w*.69,7,4).rotation.y=Math.PI/4
     for(let i=0;i<n;i++){
       const a=w*(1-.115*i),y=8.5+4*i
       box(green?plaster:0x393633,x,y,z,a,4.6,a*.83)
       for(const sign of [-1,1]){
         box(plaster,x,y+1.35,z+sign*a*.418,a,.49,.21)
         for(let j=-3;j<=3;j++){
           box(0x191a1c,x+j*a/8,y,z+sign*a*.424,a*.063,1.48,.15)
           box(0x191a1c,x+sign*a*.502,y,z+j*a/10,.22,1.48,a*.055)
         }
       }
       roof(c,x,y+1.5,z,a+4,a*.85+4,i===n-1?4.5:2.6)
       for(const sign of [-1,1]){
         const r=cone(plaster,x,y+2.7,z+sign*a*.43,2.8,2.8,1.7,3)
         r.rotation.x=Math.PI/2;roof(c,x,y+2.76,z+sign*a*.43,7,3.4,2.4)
         if(i===n-1)cone(gold,x+sign*a*.37,y+6.6,z,.53,.16,1.8)
       }
     }
   }
   keep(0,0,20,green?5:4)
   if(!green)keep(-17,-7,12,3)
 }else if(id==='kawagoe'){
   for(const x of [-2,2])for(const z of [-2,2])box(wood,x,8,z,.48,16,.48)
   for(const y of [4,9,14]){
     box(wood,0,y,0,5,.45,5)
     for(const d of [-1,1])for(let k=-5;k<=5;k++){
       box(wood,k*.4,y+1,d*2.2,.13,2,.14)
       box(wood,d*2.2,y+1,k*.4,.13,2,.14)
     }
     if(y<14)roof(slate,0,y+.55,0,7,7,1.7)
   }
   roof(slate,0,16.5,0,8,7,2.2);cone(0x836432,0,13.4,0,1.34,.76,2.14)
 }else if(id==='fukuoka'){
   cone(glass,0,72,0,21,21,144,3)
   for(let j=0;j<48;j++)cone(j%8?0x85c5cd:plaster,0,j*3,0,21.25,21.25,.55,3)
   for(let i=0;i<3;i++)cone(plaster,Math.sin(i*2.0944)*21,72,Math.cos(i*2.0944)*21,.58,.58,144)
   cone(slate,0,150,0,11,7,13,3)
   for(let j=0;j<6;j++)cone(j%2?plaster:0xba5043,0,163+j*13,0,4-j*.57,3.43-j*.57,13)
 }else if(id==='harbor'){
   for(const sign of [-1,1]){
     box(glass,sign*41,105,0,46,210,64)
     for(let j=0;j<40;j++)box(0x173844,sign*41,j*5,0,47,1.2,65)
     for(const d of [-1,1])box(rock,sign*57,106,d*32,5,212,3)
   }
   box(glass,0,252,0,60,170,67)
   for(let i=0;i<34;i++)box(0x1d4550,0,170+i*5,0,61,1,68)
   box(slate,0,340,0,36,12,41);cone(plaster,0,363,0,3,.5,36)
 }else if(id==='taipei'){
   return taipei101(false)
 }else{
   const row=places.find(p=>p[0]===id),raw=elevation[id]
   const h=typeof raw==='string'?()=>0:terrainHeight(row,terrain[id],new Uint16Array(raw.buffer,raw.byteOffset,raw.byteLength/2),false)
   const mountain=['fuji','alps'].includes(id)
   const span=({fuji:14000,alps:10700,inca:410,wall:1050})[id]
   if(span){
     const n=mountain?112:46,g=new T.PlaneGeometry(span,span,n,n)
     g.rotateX(-Math.PI/2)
     const p=g.attributes.position,colors=[]
     for(let i=0;i<p.count;i++){
       const x=p.getX(i),z=p.getZ(i),a=h(x,z)
       p.setY(i,a)
       const tint=new T.Color(0x305737).lerp(new T.Color(0x8e805e),Math.max(0,Math.min(1,(a-1000)/1600)))
       if(mountain)tint.lerp(new T.Color(0xe5edf3),Math.max(0,Math.min(1,(a-2550)/450)))
       colors.push(tint.r,tint.g,tint.b)
     }
     g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
     root.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
   }
   if(!mountain){
     const group=new T.Group();root.add(group)
     if(id==='rio')cone(0x506438,0,h(0,0)-4,0,17,8,7,16)
     monument(group,id,h,true)
     if(id==='petra')group.rotation.y=-1.45
     if(id==='inca')for(let j=0;j<5;j++)for(let k=0;k<4;k++){
       const x=j*26-40,z=k*24-60,y=h(x,z)
       for(const d of [-1,1]){box(rock,x+d*8,y+2,z,1.6,8,18);box(rock,x,y+2,z+d*9,17,7,1.6)}
     }
   }
 }
 batchBoxes(root)
 return root
}
