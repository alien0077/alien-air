import pavement from './assets/materials/worn-slab.jpg'
import {vehicles} from './street-vehicles.js'
import * as T from 'three'

// One indexed cabin strip per parked aircraft. Each pane and surround
// follows the circular fuselage section. The two wider gaps are doors.
export function cabinStrip(){
 const pos=[],rgb=[],ix=[]
 for(const side of [-1,1]){
   function point(z,h,r,c){
     pos.push(side*Math.sqrt(r*r-h*h),h,z);rgb.push(...c)
   }
   for(let j=0;j<37;j++){
     if(j===17||j===18)continue
     const z=-12.7+j*.65,base=pos.length/3
     const shade=j%9===2?[.34,.39,.4]:[.021,.048,.068]
     point(z,.26,2.041,shade)
     for(let i=0;i<10;i++){
       const a=i*Math.PI/5
       point(z+.168*Math.cos(a),.26+.238*Math.sin(a),2.041,shade)
       point(z+.205*Math.cos(a),.26+.28*Math.sin(a),2.033,[.33,.37,.39])
       const u=base+1+2*i,v=base+1+2*((i+1)%10)
       ix.push(base,u,v,u,u+1,v,v,u+1,v+1)
     }
   }
   for(const z of [-13.72,12.18]){
     for(let j=0;j<=12;j++){
       const y=j*.16-.94,i=pos.length/3
       for(const u of [-.58,-.51,.51,.58]){
         const trim=Math.abs(u)>.53||!j||j===12
         point(z+u,y,2.037,trim?[.18,.21,.25]:[.61,.64,.62])
       }
       if(j)for(let k=i;k<i+3;k++)ix.push(k-4,k,k+1,k-4,k+1,k-3)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
export function terminalRoad(part,hall){
 const paint=color=>new T.MeshLambertMaterial({color})
 const asphalt=paint(0x55595b),line=paint(0xd6d4bd),stone=paint(0x90908c)
 const silver=paint(0xbec7cd)
 const roadTexture=new T.TextureLoader().load(pavement,()=>window.dispatchEvent(new Event('alien-air-mesh')))
 roadTexture.wrapS=roadTexture.wrapT=T.RepeatWrapping
 roadTexture.repeat.set(4,24);roadTexture.anisotropy=8
 asphalt.map=roadTexture;asphalt.color.setHex(0x76797a)
 // The forecourt is a visual approximation, outside the apron and taxi route.
 part(asphalt,111,.12,0,31,.21,195)
 part(stone,90,.25,0,16,.42,196)
 part(stone,126,.24,0,2,.39,195)
 for(const edge of [98,113,125]){
   for(let i=0;i<24;i++)part(i%2?line:stone,edge,.28,-92+i*8,.32,.15,7.94)
 }
 for(let i=0;i<10;i++){
   const z=i*20-87
   part(stone,93,1.25,z,.17,2.5,.18)
   part(asphalt,93,2.83,z,.145,1.12,2.41)
   part(line,93.09,2.85,z,.04,.07,1.85)
   for(let j=-2;j<=2;j++)part(stone,96,.59,z+j*1.45,.16,.88,.16)
 }
 for(const x of [99,112,124])part(line,x,.25,0,.19,.04,193)
 for(let z=-91;z<=91;z+=9)
   for(const x of [103,107,116,120])part(line,x,.26,z,.17,.04,4.6)
 for(const z of [-58,0,58])
   for(let j=0;j<20;j++)part(line,99+j*1.31,.27,z,.65,.04,4.35)
 vehicles(hall,[-73,-28,21,81].map((z,i)=>[2350,.23,692+z,0,i]),true)
 const cars=[]
 for(let j=-8;j<=8;j++){
   const x=j%2?118:109,z=j*10.6+4
   if(Math.abs(Math.abs(z)-58)<4)continue
   cars.push([2250+x,.23,692+z,j%2?0:Math.PI,j%3===0?5:8+j])
 }
 vehicles(hall,cars)
 for(let z=-88;z<=88;z+=22){
   part(stone,126,5.3,z,.22,10.3,.22)
   part(silver,124.8,10.4,z,2.7,.19,.38)
   part(line,123.8,10.22,z,.94,.16,.42)
 }
}

// ABS has an apron polygon but no mapped parking positions. Place a row
// parallel to its long west edge for scenery only. Never change the taxi route.
export function remoteStands(key,data){
 if(key!=='abs'||data.some(([kind])=>kind==='parking_position'))return []
 const apron=data.find(([kind,,,,p])=>kind==='apron'&&p.length===10)?.[4]
 if(!apron)return []
 const [x,z]=apron[0],[endX,endZ]=apron.at(-2)
 const length=Math.hypot(endX-x,endZ-z)
 if(length<500||length>540)return []
 const dx=(endX-x)/length,dz=(endZ-z)/length
 const at=(along,offset)=>[x+dx*along+dz*offset,z+dz*along-dx*offset]
 const stands=[202,261,320,379,438].map((u,i)=>['parking_position','SIM-'+(i+2),0,0,[at(u,127),at(u,46)]])
 // Painted lead-ins join the ends of the mapped B and F taxiways.
 const guide=(points)=>['apron_guide','SIM',0,0,points]
 return [guide([[774,2053],at(112,127),at(438,127)]),guide([[863,2208],at(289,127)]),...stands]
}

// Tapered vertical stabilizer of a static narrowbody, with a separate rudder
// and contrasting sweep. A single instanced draw covers all stands.
export function parkedFin(){
 const pos=[],rgb=[],color=new T.Color()
 for(const s of [-1,1]){
   const p=(y,z)=>[s*(.193-.016*y),y,z]
   const panel=(c,a,b,d,e)=>{
     color.setHex(c)
     for(const q of [a,b,d,a,d,e]){
       pos.push(...q);rgb.push(color.r,color.g,color.b)
     }
   }
   panel(0x174455,p(0,10.6),p(7.27,16.82),p(7.27,18.64),p(0,16.84))
   panel(0x347580,p(0,16.94),p(7.27,18.71),p(7.27,19.43),p(0,18.43))
   const t=(y,z)=>[p(y,z)[0]+s*.014,y,z]
   panel(0x62bfbe,t(2.38,13),t(5.8,17.57),t(5.22,17.49),t(1.98,13.45))
   panel(0xf1f2eb,t(3.34,13.78),t(6.39,17.94),t(5.94,17.81),t(3.08,14.05))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 return g
}
