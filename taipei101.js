import * as T from 'three'
import {batchBoxes} from './airside.js'
import {finish} from './finish.js'
// A 508 m envelope. Repeating curtain-wall bays, stepped cap and mast.
// Cross-sections approximate the silhouette, not an architectural survey.
export function taipei101(detail=true){
 const tower=new T.Group()
 const wall=finish(new T.MeshStandardMaterial({color:0x307380,roughness:.24,metalness:.26}),'glass')
 const rim=finish(new T.MeshStandardMaterial({color:0x183f4c,roughness:.38,metalness:.22}),'steel')
 const trim=finish(new T.MeshStandardMaterial({color:0x92b2ac,roughness:.36,metalness:.42}),'steel')
 const accent=finish(new T.MeshStandardMaterial({color:0xc3a96e,roughness:.32,metalness:.55}),'steel')
 const windows=new T.MeshLambertMaterial({color:0x427588,emissive:0xffd997,emissiveIntensity:0})
 const beacon=new T.MeshBasicMaterial({color:0xff4f35})
 function mesh(geometry,material,x,y,z){
   const o=new T.Mesh(geometry,material)
   o.position.set(x,y,z);tower.add(o);return o
 }
 function square(y,low,high,h,material){
   mesh(new T.CylinderGeometry(high*Math.SQRT2,low*Math.SQRT2,h,4),material,0,y,0).rotation.y=Math.PI/4
 }
 function panel(x,y,z,w,h,d,mat,a=0){
   const b=mesh(new T.BoxGeometry(w,h,d),mat,x,y,z)
   b.rotation.y=a;return b
 }
 function section(base,lo,hi,h,n){
   square(base+h/2,lo,hi,h,wall)
   const slope=(hi-lo)/h
   for(let i=1;i<=n;i++){
     const r=lo+(hi-lo)*i/n
     square(base+h*i/n-.34,r+.52,r+.52,.8,rim)
     if(detail){
       for(let j=0;j<4;j++){
         const a=j*Math.PI*.5
         for(let k=-5;k<=5;k++){
           if((i*31+k*23+j*11+base*7)%13>3)continue
           const u=r*k/6,v=r-slope*2.2+.16
           const b=panel(v*Math.sin(a)+u*Math.cos(a),base+h*i/n-2.2,v*Math.cos(a)-u*Math.sin(a),r*.141,2.45,.11,windows,a)
           b.rotation.order='YXZ';b.rotation.x=Math.atan(slope)
         }
       }
     }
   }
   for(const sign of [-1,1])for(const axis of [-1,1]){
     const r=(lo+hi)/2
     const beam=panel(r*sign,base+h/2,r*axis,2.6,h*Math.sqrt(1+2*slope*slope),2.6,trim)
     beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(slope*sign,1,slope*axis).normalize())
   }
   if(detail)for(let i=0;i<4;i++)for(let j=-5;j<=5;j++){
     const a=i*Math.PI*.5,r=(lo+hi)*.5+.1,u=j*r/6
     const b=panel(r*Math.sin(a)+u*Math.cos(a),base+h/2,r*Math.cos(a)-u*Math.sin(a),.38,h,.42,trim,a)
     b.rotation.order='YXZ';b.rotation.x=Math.atan(slope);b.rotation.z=-Math.atan(slope*j/6)
   }
 }
 section(0,34,22,102,23)
 for(let i=0;i<8;i++){
   const y=102+i*40.5
   section(y,21,27,39,8)
   square(y+39,28,28,1,rim);square(y+40,24,24,1,trim)
   for(const j of [-1,1])for(const k of [-1,1]){
     const fin=panel(j*27,y+32,k*27,2.1,17,2.1,trim)
     fin.rotation.x=k*.32;fin.rotation.z=-j*.32
   }
 }
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   const disk=mesh(new T.CylinderGeometry(8,8,1.3,32),accent,Math.sin(a)*24,94,Math.cos(a)*24)
   disk.rotation.order='YXZ';disk.rotation.y=a;disk.rotation.x=Math.PI/2
 }
 section(426,15,13,21,5);section(447,10,8,13,3)
 for(let j=0;j<4;j++){
   mesh(new T.CylinderGeometry(3.7-j,4.7-j,12,12),trim,0,466+j*12,0)
   mesh(new T.CylinderGeometry(4.8-j,4.8-j,1,12),rim,0,470+j*12,0)
 }
 mesh(new T.SphereGeometry(.7,8,6),beacon,0,507.3,0)
 batchBoxes(tower)
 tower.userData.lights=(night,t)=>{windows.emissiveIntensity=night*1.16;beacon.color.set(t%1.6<.32?0xff5838:0x833632)}
 return tower
}

// The offline tile origin is at the complex, not at the centre of its spire.
// The two tower footprints on the OSM tile centre on (+31.25,+37.0) metres.
export function towerAnchor(row){
 if(row[0]==='taipei')return [31.25,37]
 if(row[0]!=='online')return
 const x=(121.56481-row[5])*111195*Math.cos(row[4]*Math.PI/180)
 const z=(row[4]-25.033667)*111195
 if(Math.hypot(x,z)<7800)return [x,z]
}
export function installTower(group,row,height){
 const at=towerAnchor(row)
 if(!at)return
 const [x,z]=at,y=height(x,z)
 const full=taipei101(),far=taipei101(false)
 const lod=new T.LOD()
 lod.position.set(x,y,z);lod.rotation.y=-.021
 lod.addLevel(full,0);lod.addLevel(far,4300,.12)
 group.add(lod)
 group.userData.tower101={at,lod,update:(n,t)=>{full.userData.lights(n,t);far.userData.lights(n,t)}}
 return y+508
}
