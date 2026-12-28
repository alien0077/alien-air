import {concourse} from './reflected-light.js'
import {displayBoard} from './docking.js'
import * as T from 'three'
function sheet(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;draw(c.getContext('2d'))
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
 return tex
}
// Metric repeats on the perimeter of each mapped terminal or hangar.
export function facade(group,hangar){
 const map=sheet(1024,512,c=>{
   c.fillStyle='#586469';c.fillRect(0,0,1024,512)
   for(let x=0;x<1024;x+=64){
     for(let y=0;y<512;y+=32){
       c.fillStyle=(y/32+x/64)%7?'#b3b9b9':'#aeb4b6'
       c.fillRect(x+1,y,63,31);c.fillStyle='#dde0dc';c.fillRect(x+1,y,63,1)
     }
     for(let j=0;j<64;j+=8){
       c.fillStyle='#66727640';c.fillRect(x+j,0,2,512)
     }
   }
   if(hangar){
     c.fillStyle='#4d585c';c.fillRect(26,86,972,426)
     for(let x=32;x<990;x+=120){
       c.fillStyle='#9fa8ac';c.fillRect(x,91,118,418)
       for(let y=91;y<512;y+=11){c.fillStyle='#707b7e';c.fillRect(x,y,118,1)}
       c.fillStyle='#253847';c.fillRect(x,256,118,48)
     }
   }else{
     for(const y of [6,181,360]){
       const sky=c.createLinearGradient(0,y,0,y+143)
       for(const [at,color] of [[0,'#1a2a34'],[.13,'#608095'],[.55,'#496474'],[.63,'#334855'],[1,'#263940']])sky.addColorStop(at,color)
       c.fillStyle=sky;c.fillRect(0,y,1024,143)
       for(let j=0;j<32;j++){
         const x=j*32
         c.fillStyle='rgba(207,230,231,'+(.07+.075*Math.sin(j*632+y))+')';c.fillRect(x,y,30,141)
         c.fillStyle='#16252a';c.fillRect(x,y,2,143);c.fillRect(x,y+41,32,3)
         c.fillStyle='#adbac0';c.fillRect(x+2,y,1,143)
         c.fillStyle='#ede6be';c.fillRect(x+8,y+18,17,2)
       }
       c.fillStyle='#1f2f36';c.fillRect(0,y+140,1024,8)
       c.fillStyle='#e3e4de';c.fillRect(0,y+148,1024,4)
     }
   }
   for(let x=0;x<1024;x+=256){
     c.fillStyle='#253237';c.fillRect(x,0,15,512)
     c.fillStyle='#a7afb2';c.fillRect(x,0,10,512)
     c.fillStyle='#e7e6da';c.fillRect(x,0,3,512)
   }
 })
 const mat=new T.MeshPhongMaterial({map,shininess:hangar?6:42,emissiveMap:map,emissive:0xffdb96,emissiveIntensity:0})
 if(!hangar)concourse(mat)
 ;(group.userData.facades??=[]).push(mat)
 return mat
}
export function skin(g,height){
 // Extrusion caps have normals along local Z. Each lateral quad spans six vertices.
 const {position:p,uv,normal:n}=g.attributes
 let dist=0
 for(let i=0;i<p.count;){
   if(Math.abs(n.getZ(i))>.9){i+=3;continue}
   if(i+5>=p.count)break
   const x=p.getX(i),y=p.getY(i)
   let width=0
   for(let j=i;j<i+6;j++){
     const dx=Math.hypot(p.getX(j)-x,p.getY(j)-y)
     width=Math.max(width,dx)
     uv.setXY(j,(dist+dx)/46,p.getZ(j)/height)
   }
   dist+=width;i+=6
 }
}
export function standBoard(parent,{park,stand},elev,box,trim){
 const [x,z]=park.at(-1),[a,b]=park.at(-2)
 const pivot=new T.Group()
 pivot.position.set(x,elev,z);pivot.rotation.y=Math.atan2(a-x,b-z)
 parent.add(pivot)
 const board=sheet(512,192,()=>{})
 displayBoard(parent,board,stand)
 box(pivot,trim,0,2.8,-12,.34,5.6,.34)
 box(pivot,trim,0,6.4,-12,4.3,1.66,.24)
 const sign=new T.Mesh(new T.PlaneGeometry(4.2,1.58),new T.MeshBasicMaterial({map:board}))
 sign.position.set(0,6.4,-11.87);pivot.add(sign)
}
