import * as T from 'three'
import {finish} from './finish.js'
// A shared maintenance-stencil sheet for each wing. UV coordinates follow
// individual chord and span sections so that markings stay with the panel.
export function wingFinish(){
 const c=document.createElement('canvas');c.width=1536;c.height=768
 const f=c.getContext('2d')
 const band=f.createLinearGradient(0,0,0,c.height)
 for(const [at,col] of [[0,'#939fa9'],[.03,'#d1d7dd'],[.16,'#c5cdd2'],[.74,'#bcc6cc'],[1,'#949eaa']])band.addColorStop(at,col)
 f.fillStyle=band;f.fillRect(0,0,c.width,c.height)
 for(let j=0;j<14;j++){
   const x=j*110
   f.fillStyle=j%3?'#31435014':'#f8fcff1a';f.fillRect(x,0,110,c.height)
   f.fillStyle='#39485591';f.fillRect(x,0,1.5,c.height)
   f.fillStyle='#3e4e5c88'
   for(let y=3;y<c.height;y+=7)for(const d of [-4,5])f.fillRect(x+d,y,1.52,1.52)
   for(const y of [136,308,556]){
     f.strokeStyle='#44526184';f.lineWidth=1.6
     f.beginPath();f.roundRect(x+29,y,52,27,10);f.stroke()
     f.fillRect(x+47,y+12,13,3)
   }
   if(j%4===0){
     f.font='bold 12px Arial';f.fillStyle='#1f2c39';f.fillText('NO STEP',x+14,718)
   }
 }
 for(const y of [14,66,219,435,627,685,742]){
   f.fillStyle='#32455560';f.fillRect(0,y,1536,1.8)
   f.fillStyle='#ffffff99';f.fillRect(0,y+2,1536,1.5)
 }
 f.strokeStyle='#273540';f.lineWidth=4;f.strokeRect(10,70,1515,557)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.flipY=false
 return finish(new T.MeshStandardMaterial({map,roughness:.39,metalness:.12,side:T.DoubleSide}),'paint')
}
