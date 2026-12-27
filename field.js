import {paintStand} from './stand-paint.js'
import {kansaiRoof,kansaiBridges} from './regional.js'
import {facade,skin,standBoard} from './terminal.js'
import {batchBoxes,slab,rooftop,parkingWing} from './airside.js'
import {roads as routes} from './taxi.js'
import * as T from 'three'
import {mesh,box} from './jet.js'
import fields from './assets/fields.json'
export function fieldData(key){return fields[key]}
export function facilities(group,row){
 let data=fields[row[0]]
 if(row[0]==='kix')data=data.concat(kansaiBridges(data))
 if(!data)return
 const stand=routes[row[0]]
 if(stand?.simulated){
   const lead=stand.park
   const link=stand.names.includes('SIM')?[['taxiway','SIM',28,0,stand.road]]:[]
   data=data.concat(link,[['parking_position',stand.stand,0,0,lead]])
 }
 const elev=row[7],path=document.createElement('canvas')
 path.width=path.height=4096
 const ends=data.filter(f=>f[0]==='runway').flatMap(f=>f[4])
 const limits=[0,1].map(i=>ends.map(p=>p[i]))
 const [x0,z0]=limits.map(a=>(Math.min(...a)+Math.max(...a))/2)
 const span=Math.max(...limits.map(a=>Math.max(...a)-Math.min(...a)))
 group.userData.airfield={center:new T.Vector3(x0,elev,z0),span}
 const c=path.getContext('2d'),scale=4096/11500
 c.scale(scale,scale);c.translate(5750-x0,5750-z0);c.lineJoin=c.lineCap='round'
 const glass=new T.MeshPhongMaterial({color:0x405868,shininess:50}),wall=new T.MeshLambertMaterial({color:0xa9b4bc}),roof=new T.MeshLambertMaterial({color:0xb2b4b2})
 const trim=new T.MeshLambertMaterial({color:0x4a5359}),beam=new T.MeshLambertMaterial({color:0xd8d6cc})
 const cladding=document.createElement('canvas')
 cladding.width=128;cladding.height=64
 const f=cladding.getContext('2d')
 f.fillStyle='#344f64';f.fillRect(0,0,128,64)
 for(let i=0;i<16;i++){
   f.fillStyle=i%5===1?'#86a9b5':'#527384';f.fillRect(8*i,3,7,58)
 }
 for(let j=0;j<64;j+=16){f.fillStyle='#1f3443';f.fillRect(0,j,128,2)}
 glass.map=new T.CanvasTexture(cladding);glass.map.wrapS=glass.map.wrapT=T.RepeatWrapping
 glass.map.repeat.set(.018,.08);glass.color.set(0xe2e9ec)
 const lobby=facade(group,false),doors=facade(group,true)
 if(routes[row[0]])standBoard(group,routes[row[0]],elev,box,trim)
 const surface=(points,color,width=0)=>{
   c.beginPath()
   points.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z))
   if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
   else{c.fillStyle=color;c.fill()}
 }
 function build(points,h,y,mat){
   const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
   const obj=mesh(group,new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}),mat,0,elev+y,0)
   if(mat===lobby||mat===doors)skin(obj.geometry,h)
   obj.rotation.x=-Math.PI/2
 }
 for(const [kind,ref,width,h,p] of data){
   if(kind==='apron'){
     surface(p,'#7f8383')
     c.save();c.clip()
     const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
     const xmax=Math.max(...xs),zmax=Math.max(...zs)
     for(let x=Math.floor(Math.min(...xs)/72)*72;x<xmax;x+=72)
       for(let z=Math.floor(Math.min(...zs)/54)*54;z<zmax;z+=54){
         c.fillStyle=Math.sin(x*77+z*83)>0?'#d2cfc51a':'#352c2112'
         c.fillRect(x,z,72,54)
       }
     c.restore()
   }
   if(kind==='control_tower'){
     const ring=p.slice(0,-1)
     const x=ring.reduce((v,q)=>v+q[0],0)/ring.length,z=ring.reduce((v,q)=>v+q[1],0)/ring.length,y=h||55
     mesh(group,new T.CylinderGeometry(5,7,y,10),wall,x,elev+y/2,z)
     mesh(group,new T.CylinderGeometry(12,6,7,10),roof,x,elev+y-9,z)
     mesh(group,new T.CylinderGeometry(13,11,6,10),glass,x,elev+y-3,z)
     mesh(group,new T.CylinderGeometry(13,13,1,10),roof,x,elev+y,z)
     group.userData.tower=new T.Vector3(x,elev+y+2,z)
   }
   if(['terminal','hangar'].includes(kind)&&p.length>3){
     const a=h||(kind==='hangar'?17:kind==='control_tower'?48:23)
     c.save();c.translate(a*.46,-a*.63);surface(p,'#14203255');c.restore()
     if(row[0]==='kix'&&p.length>200)kansaiRoof(group,row,p,elev+a)
     else rooftop(group,beam,trim,box,p,elev+a+.7)
     build(p,a,-.4,kind==='hangar'?doors:lobby);build(p,1.1,a-.4,roof)
   }
   if(kind==='jet_bridge'||kind==='aerobridge'){
     for(let i=1;i<p.length;i++){
       const [x,z]=p[i-1],[X,Z]=p[i],d=Math.hypot(X-x,Z-z)
       const bridge=box(group,wall,(x+X)/2,elev+5,(z+Z)/2,4,3.5,d)
       bridge.rotation.y=Math.atan2(X-x,Z-z)
       const ang=bridge.rotation.y
       box(group,trim,x,elev+2,z,.8,4,.8)
       box(group,trim,(x+X)/2,elev+3.3,(z+Z)/2,4.25,.38,d).rotation.y=ang
       for(const j of [-1,1])box(group,glass,(x+X)/2+2*j*Math.cos(ang),elev+5.37,(z+Z)/2-2*j*Math.sin(ang),.06,1.43,d).rotation.y=ang
       for(let t=1;t<d;t+=2.8)box(group,beam,x+t*Math.sin(ang),elev+5,z+t*Math.cos(ang),4.14,3.58,.105).rotation.y=ang
       box(group,trim,X,elev+5,Z,4.28,3.75,1.12).rotation.y=ang
       box(group,beam,X,elev+2.5,Z,.65,4.8,.65)
       box(group,trim,X,elev+.57,Z,2.8,.96,.68).rotation.y=ang
     }
   }
 }
 // Parked traffic uses apron stands. Positions are static and fictional.
 const used=[],spots=[],reserved=routes[row[0]]?.park.at(-1)
 for(const [kind,ref,width,h,p] of data){
   if(kind!=='parking_position'||spots.length>=38)continue
   const [x,z]=p[0],[x1,z1]=p.at(-1),d=Math.hypot(x1-x,z1-z)
   if(reserved&&Math.hypot(x1-reserved[0],z1-reserved[1])<85)continue
   if(d<53||d>166||used.some(([a,b])=>Math.hypot(x1-a,z1-b)<105))continue
   used.push([x1,z1]);spots.push([x1+(x-x1)*25/d,z1+(z-z1)*25/d,Math.atan2(x-x1,z-z1)])
 }
 if(spots.length){
   const piece=(g,m,local,scale,rot=0)=>{
     const planes=new T.InstancedMesh(g,m,spots.length),o=new T.Object3D()
     spots.forEach(([x,z,b],i)=>{
       o.position.set(x,elev,z);o.rotation.set(0,b,0)
       o.translateX(local[0]);o.translateY(local[1]);o.translateZ(local[2])
       o.rotateY(rot);o.scale.set(...scale);o.updateMatrix();planes.setMatrixAt(i,o.matrix)
     })
     group.add(planes)
   }
   const shell=new T.LatheGeometry([[0,-20],[1.44,-18],[1.94,-16],[2,-13],[2,11],[1.32,16],[.31,20],[0,20.1]].map(v=>new T.Vector2(...v)),16)
   shell.rotateX(Math.PI/2)
   piece(shell,beam,[0,4,0],[1,1,1])
   piece(new T.SphereGeometry(1,10,6),trim,[0,4.67,-18.5],[1.27,.61,.86])
   piece(new T.BoxGeometry(),trim,[0,1,-13],[.47,2,.47])
   piece(new T.BoxGeometry().rotateX(.47),trim,[0,7.4,16],[.36,7,4])
   for(const side of [-1,1]){
     piece(parkingWing(side),beam,[0,3.4,0],[1,1,1])
     piece(parkingWing(side,true),beam,[0,4,0],[1,1,1])
     piece(new T.BoxGeometry(),trim,[side*2.8,1.1,2],[1.02,2.1,1.15])
     piece(new T.CircleGeometry(.95,14).rotateY(Math.PI),trim,[side*6,2,-3.02],[1,1,1])
     piece(new T.SphereGeometry(1,10,6),wall,[6*side,2,-1],[1.2,1.2,2.7])
   }
 }
 for(const [kind,ref,width,h,p] of data)if(kind.startsWith('taxi')){
   surface(p,'#444648',(width||24)+6)
   surface(p,'#c5b689',(width||24)+1.6)
   surface(p,'#646769',width||24)
   surface(p,'#515356',(width||24)*.48)
 }
 for(const [kind,ref,width,h,p] of data){
   if(kind==='parking_position'&&stand&&Math.hypot(p.at(-1)[0]-stand.park.at(-1)[0],p.at(-1)[1]-stand.park.at(-1)[1])<2)continue
   if(kind.startsWith('taxi')||kind==='parking_position'){
     surface(p,'#635940',2.2);surface(p,'#ffe284',1.22)
     if(kind==='parking_position'){
       const [x,z]=p.at(-1),[X,Z]=p[0]
       c.save();c.translate(x,z);c.rotate(-Math.atan2(X-x,Z-z));c.setLineDash([4,2])
       surface([[-25,38],[-25,-6],[25,-6],[25,38]],'#ddd8ca',1.1)
       c.setLineDash([]);surface([[-5,2],[5,2]],'#efe8cd',1.2);c.restore()
     }
   }
   if(kind==='runway'&&!ref.includes(row[3].split(' ').at(-1))){
     surface(p,'#474c52',width||50);c.setLineDash([32,32]);surface(p,'#fff',2);c.setLineDash([])
   }
 }
 if(stand)paintStand(group,stand,elev)
 const map=new T.CanvasTexture(path);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
 const apron=new T.MeshBasicMaterial({map,alphaTest:.23});group.userData.apron=apron;slab(group,apron);batchBoxes(group)
 mesh(group,new T.PlaneGeometry(11500,11500),apron,x0,elev+.055,z0).rotation.x=-Math.PI/2
}
