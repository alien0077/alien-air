import * as T from 'three'
import {D,clamp,strip,diff,FT} from './physics.js'
import {solar} from './lighting.js'
const v=new T.Vector3()
function project(cam,x,y,z){
 v.set(x,y,z).project(cam)
 if(v.z<0||v.z>1||!isFinite(v.x+v.y))return
 return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
}
function ribbon(s,c,cam,view){
 const ahead=view===1?0:s.length*.58
 const o=s.ops,r=o?.r,n=s.nav,path=[]
 const route=o&&o.phase!=='flight'
 if(route){
   const back=['gate','boarding','ready','push'].includes(o.phase)
   const road=back?r.push:r,end=o.phase==='taxi'||o.phase==='hold'||o.phase==='wait'||o.phase==='clear'?r.hold:road.total
   if(['park','roll'].includes(o.phase))return
   for(let t=r.at+Math.min(ahead,Math.max(0,end-r.at-5));t<=end;t+=Math.max(2,(t-r.at)/65)){
     const [x,z]=road.point(t)
     path.push([x,s.elev+.65,z])
   }
 }else if(s.mode==='land'||(s.ground&&s.mode==='takeoff')){
   const [at]=strip(s.x,s.z,s.axis)
   for(let l=Math.max(-12000,at+ahead);l<s.runLength;l+=35){
     path.push([l*Math.sin(s.axis*D),s.elev+.8+(s.mode==='land'?Math.max(0,300-l)*.0524:Math.max(0,l-2300)*.075),-l*Math.cos(s.axis*D)])
   }
 }else if(n){
   const a=n.bearing*D
   for(let d=45;d<Math.min(26000,n.dist);d*=1.085){
     const h=s.h+clamp(s.alt/FT-s.h,-d*.052,d*.063)
     path.push([s.x+Math.sin(a)*d,h-12,s.z-Math.cos(a)*d])
   }
 }else return
 c.save();c.lineCap='round';c.lineJoin='round'
 c.beginPath()
 let prev=false
 for(const q of path){
   const a=project(cam,...q)
   if(!a){prev=false;continue}
   if(prev)c.lineTo(...a);else c.moveTo(...a)
   prev=true
 }
 c.strokeStyle='#063345aa';c.lineWidth=8;c.stroke()
 c.strokeStyle='#38fadddd';c.lineWidth=4;c.stroke()
 c.strokeStyle='#fff';c.lineWidth=2;c.setLineDash([9,29]);c.lineDashOffset=-s.time*18;c.stroke();c.restore()
}
function precipitation(c,s,inside){
 const w=s.wx,h=innerHeight,width=innerWidth,t=s.time
 const wet=w.wet??w.rain
 if(wet<.02)return
 const snow=w.id===4
 c.save()
 c.strokeStyle=snow?'#fcffffd0':'#cfedf993';c.lineWidth=snow?2:1;c.lineCap='round'
 const wind=s.wind*4
 c.beginPath()
 for(let i=0;i<wet*670;i++){
   const z=1+(i%19)/13,x=((i*617+(wind+(snow?18:0))*t*z+width*500)%width+width)%width
   const y=(i*287+t*(snow?70:570)*z)%h
   c.moveTo(x,y);c.lineTo(x+wind*.035,y+(snow?1:9)*z)
 }
 c.stroke()
 if(inside&&!snow){
   c.strokeStyle='#dbeefe77'
   for(let i=0;i<wet*240;i++){
     const x=i*547%width,y=(i*271+t*6)%h
     if(s.ops?.sw.wiper&&Math.abs(x-width*.5)<width*.4&&y<h*.5)continue
     c.beginPath();c.arc(x,y,i%4+1,.2,2.8);c.stroke()
   }
   if(s.ops?.sw.wiper){
     c.lineWidth=7;c.strokeStyle='#0a141f'
     for(const f of [.27,.73]){
       const a=Math.sin(t*3)*.84
       c.beginPath();c.moveTo(width*f,h*.49);c.lineTo(width*f+h*.4*Math.sin(a),h*(.49-.4*Math.cos(a)));c.stroke()
     }
   }
 }
 c.restore()
}
export function drawWorld(s,cam,view,lines){
 const canvas=document.getElementById('hudfx'),c=canvas.getContext('2d')
 if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
 c.clearRect(0,0,canvas.width,canvas.height)
 if(lines)ribbon(s,c,cam,view)
 if(s.wx)precipitation(c,s,view===1)
}
export function radar(s,canvas){
 const w=s.wx,c=canvas.getContext('2d'),r=canvas.width/2
 c.clearRect(0,0,2*r,2*r);c.save();c.translate(r,r)
 const range=w.radius*(s.nav?5:4),scale=(r-5)/range
 c.beginPath();c.arc(0,0,r-3,0,7);c.clip()
 c.fillStyle='#061f28';c.fillRect(-r,-r,r*2,r*2)
 c.strokeStyle='#88dacc66';c.lineWidth=1.8
 for(let j=1;j<=4;j++){c.beginPath();c.arc(0,0,r*j/4-3,0,7);c.stroke()}
 c.save();c.rotate((w.az||0)*D)
 const y=-Math.min(r*1.25,w.distance*scale),size=w.radius*scale
 if(isFinite(y)){
   for(const [q,a] of [[1.25,'#248447'],[1,'#f2b032'],[.74,'#de473c'],[.46,'#bc214b']]){
     c.fillStyle=a;c.beginPath()
     for(let i=0;i<82;i++){
       const b=i/80*Math.PI*2,l=q*size*(1+.09*Math.sin(7*b+s.time*.07)+.055*Math.cos(11*b))
       c.lineTo(l*Math.cos(b),y+l*Math.sin(b))
     }
     c.fill()
   }
   if(w.id===6){c.fillStyle='#213f40';c.beginPath();c.arc(0,y,size*.21,0,7);c.fill()}
 }
 c.restore()
 const a=diff((s.nav?.bearing??s.hdg)-s.hdg)*D
 c.lineWidth=3;c.strokeStyle='#67ffec';c.setLineDash([9,6]);c.beginPath();c.moveTo(0,0);c.lineTo(Math.sin(a)*r,-Math.cos(a)*r);c.stroke()
 c.fillStyle='white';c.font='bold 26px Arial';c.textAlign='center';c.fillText('▲',0,8);c.restore()
}
