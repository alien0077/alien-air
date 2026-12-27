import {otherSeat} from './bezel.js'
import {terrain} from './efis.js'
import {paint} from './synoptic.js'
import {getProfile,drawFMA,drawAircraftSymbol,drawFlightDirector,drawEnginePanel} from './avionics.js'
import {performanceData,approachSpeed} from './performance.js'
import {fan} from './propulsion.js'
import {flapStatus,gearStatus} from './controls.js'
import {groundSpeed,heading,diff,FT,KT,D,strip} from './physics.js'
export const $=sel=>document.querySelector(sel)
const paths={
overview:'M2 9L12 4L22 9L12 14ZM2 13L12 18L22 13M2 17L12 22L22 17',
book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
volume:'M3 9H7L12 4V20L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18',
mute:'M3 9H7L12 4V20L7 15H3ZM16 10L21 15M21 10L16 15',
settings:'M4 6H11M15 6H21M4 12H7M11 12H21M4 18H13M17 18H21M15 6A2 2 0 1 1 11 6A2 2 0 1 1 15 6M11 12A2 2 0 1 1 7 12A2 2 0 1 1 11 12M17 18A2 2 0 1 1 13 18A2 2 0 1 1 17 18',
expand:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
pause:'M6 5H9V19H6ZM15 5H18V19H15Z',play:'M6 4V20L20 12Z',
globe:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
down:'M6 9L12 15L18 9',jet:'M10.5 9V4Q12 0 13.5 4V9L22 14V16L13.5 13.5V19L16 21V22L12 21L8 22V21L10.5 19V13.5L2 16V14Z',
cap:'M2 9L12 4L22 9L12 14ZM6 12V17Q12 21 18 17V12M22 9V16',minus:'M5 12H19',close:'M5 5L19 19M5 19L19 5',
cockpit:'M2 17A10 10 0 1 1 22 17H2ZM12 17L16 10M6 12L7 13M12 7V9',
wing:'M2 18L7 11L22 5L19 12L12 18Z M7 11L12 18',
orbit:'M21 8L22 14L16 12M3 16L2 10L8 12M22 14Q20 3 9 6M2 10Q4 21 15 18M13 12A1 1 0 1 1 11 12A1 1 0 1 1 13 12',
camera:'M2 7H7L9 4H15L17 7H22V20H2ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
arrow:'M4 12H20M14 6L20 12L14 18',
throttle:'M5 15L3 21H21L19 15M12 18L16 7M11 6L20 9L21 5L12 2Z',
gear:'M12 3V14M5 3H19M6 7L12 13M16 17A4 4 0 1 1 8 17A4 4 0 1 1 16 17',
flap:'M2 10Q2 6 15 9L14 12H2ZM17 10L22 14L20 16L16 13Z',
brake:'M19 12A7 7 0 1 1 5 12A7 7 0 1 1 19 12M4 5Q-1 12 4 19M20 5Q25 12 20 19M12 9V12M12 15V15.1',
spoiler:'M2 15H22M6 14L16 6L18 8L11 15M4 18H20',
stick:'M8 20H3V16M16 20H21V16M8 4H3V8M16 4H21V8M12 9V15M9 12H15',
ap:'M3 12A9 9 0 1 1 21 12A9 9 0 1 1 3 12M8 16L12 7L16 16M10 13H14',
more:'M4 6H20M4 12H20M4 18H20'
}
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
export function icons(){
 document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
}
const mint='#6cf2d4',white='#fff',green='#62ffa7',amber='#ffd071'
function canvas(id){
 const el=$(id),c=el.getContext('2d');c.resetTransform();c.clearRect(0,0,el.width,el.height)
 c.textAlign='center';c.textBaseline='middle';c.lineWidth=2;return c
}
function txt(c,str,x,y,size=20,color=white){
 c.fillStyle=color;c.font='600 '+size+'px Arial';c.fillText(str,x,y)
}
function line(c,x,y,a,b,color=white,width=2){
 c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function ring(c,x,y,r,color=white,a=0,b=2*Math.PI,width=2){
 c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function tape(id,value,unit){
 const c=canvas('#'+id+' canvas'),left=id==='spd',x=left?0:200
 for(let i=-12;i<13;i++){
   const step=Math.round(value/unit)+i,y=183+(value/unit-step)*18
   if(step<0)continue
   c.globalAlpha=Math.min(1,(183-Math.abs(y-183))/55+.1)
   line(c,x,y,x+(left?1:-1)*(step%5===0?34:17),y,white,2)
   if(step%5===0)txt(c,step*unit,left?67:117,y,23)
 }
 $('#'+id+' b').textContent=Math.round(value).toLocaleString('en-US')
}
export function hud(s){
 const c=canvas('#compass')
 for(let i=-9;i<=9;i++){
   const v=Math.round(s.hdg/5)*5+i*5,x=440+(v-s.hdg)*10
   c.globalAlpha=Math.max(0,Math.min(1,(440-Math.abs(x-440))/145))
   line(c,x,7,x,v%15?18:27)
   if(v%15===0)txt(c,['N','E','S','W'][((v+360)%360)/90]||heading(v),x,51,23)
 }
 c.globalAlpha=1;c.fillStyle='#082339ed';c.beginPath();c.roundRect(367,0,146,72,18);c.fill()
 txt(c,heading(s.hdg)+'°',440,38,39,mint)
 tape('spd',s.spd,2);tape('alt',s.h*FT,20)
 $('#spd em').textContent='GS '+Math.round(groundSpeed(s))+' kt'
 $('#alt em').textContent=(s.vs<-.1?'↓ ':s.vs>.1?'↑ ':'')+Math.abs(Math.round(s.vs*FT*60/10)*10)+' fpm'
}
function map(c,s,w,r,mode=0){
 c.save()
 c.rotate(-s.hdg*D)
 const scale=r/(s.range*1852),im=w.texture.image
 if(mode){
   c.fillStyle='#081118';c.fillRect(-r,-r,r*2,r*2)
   if(mode===2)terrain(c,s,w,r)
 }else if(s.mode==='ocean'&&w.center&&im?.width){
   const [lat,lon]=w.center
   const px=(s.lon-lon)*111195*Math.cos(lat*D),pz=(lat-s.lat)*111195
   c.fillStyle='#163141';c.fillRect(-r,-r,2*r,2*r)
   c.drawImage(im,-(w.size*w.ox+px)*scale,-(w.size*w.oz+pz)*scale,w.size*scale,w.size*scale)
 }else if(s.mode==='ocean'&&im?.width){
   const x=(.5+s.lon/360)*im.width,y=(.5-s.lat/180)*im.height
   const m=im.width*.04
   for(const dx of [0,-im.width,im.width])c.drawImage(im,-r-(x+dx-m)*r/m,-r-(y-m)*r/m,im.width*r/m,im.height*r/m)
 }else if(im?.width)c.drawImage(im,-(w.size*w.ox+s.x)*scale,-(w.size*w.oz+s.z)*scale,w.size*scale,w.size*scale)
 c.fillStyle='#09273a63';c.fillRect(-r,-r,2*r,2*r)
 const a=s.nav?(s.nav.bearing-90)*D:Math.atan2(-s.z,-s.x),di=Math.min(.78*r,(s.nav?.dist??Math.hypot(s.x,s.z))*scale)
 const x=Math.cos(a)*di,y=Math.sin(a)*di
 c.setLineDash([9,6]);line(c,0,0,x,y,mint,3);c.setLineDash([]);ring(c,x,y,8,mint,0,Math.PI*2,5)
 for(let i=0;i<72;i++){
   line(c,0,-r+5,0,-r+(i%3?11:20),'#ffffffbb')
   if(i%18===0)txt(c,'NESW'[i/18],0,35-r,23,i===0?mint:white)
   c.rotate(5*D)
 }
 c.restore()
 ring(c,0,0,r*.52,'#ffffff66')
 c.fillStyle=white;c.beginPath();c.moveTo(0,-30);c.lineTo(19,19);c.lineTo(0,11);c.lineTo(-19,19);c.fill()
}
export function instruments(s,w,inside){
 if(!inside){
   hud(s);const c=canvas('#radar canvas');c.translate(180,180);map(c,s,w,180);return
 }
 paint(s)
 primary(s,canvas('#pfd'))
 navigation(s,w,canvas('#nd'))
 if(s.meshDeck&&Object.keys(s.rightDisplay).length){
   const right=otherSeat(s)
   primary(right,canvas('#duplicates canvas:last-child'))
   navigation(right,w,canvas('#duplicates canvas:first-child'))
 }
 const e=canvas('#eng')
 drawEnginePanel(e,s,getProfile(s.idx),performanceData[s.idx],fan,flapStatus,gearStatus,FT,txt,line,ring)
}

function primary(s,c){
 const prof=getProfile(s.idx)
 c.save();c.beginPath();c.rect(92,48,344,306);c.clip()
 c.translate(264,204);c.rotate(-s.bank*D);c.translate(0,s.pitch*5)
 c.fillStyle=prof.sky;c.fillRect(-480,-500,960,500);c.fillStyle=prof.ground;c.fillRect(-480,0,960,500)
 for(let i=-40;i<=40;i+=5){
   let d=i===0?460:i%10?22:49
   line(c,-d,i*5,d,i*5)
   if(i&&i%10===0)txt(c,Math.abs(i),-69,i*5,16)
 }
 c.restore()
 drawAircraftSymbol(c,prof,amber,line,ring)
 drawFlightDirector(c,s,prof,line)
 for(const [x,val,unit] of [[46,s.spd,10],[483,s.h*FT+(s.qnh-(s.wx?.qnh??1013))*27,100]]){
   c.fillStyle='#304255';c.fillRect(x-44,48,88,306)
   for(let i=-4;i<=4;i++){
     const v=Math.round(val/unit)+i,y=204+(val/unit-v)*35
     if(v>=0&&y>=55&&y<347)txt(c,v*unit,x,y,18)
   }
   c.fillStyle='#000';c.fillRect(x-44,184,88,40);txt(c,Math.round(val),x,204,26,green)
 }
 drawFMA(c,s,prof,txt,line)
 txt(c,s.qnh+' hPa',65,384,19,mint);txt(c,heading(s.hdg)+'°',263,386,28,green);txt(c,Math.round(s.vs*196.85)+' FPM',451,385,18)
 if(s.mode==='land'&&s.locScale!==false){
   const [along,cross]=strip(s.x,s.z,s.axis)
   const slope=(s.h-s.elev)-(300-along)*Math.tan(3*D)
   for(let i=-2;i<=2;i++){ring(c,264+i*42,324,4);ring(c,419,204+42*i,4)}
   ring(c,264-Math.max(-90,Math.min(90,cross*2)),324,8,'#ff6aff',0,Math.PI*2,5)
   ring(c,419,204+Math.max(-90,Math.min(90,slope*3)),8,'#ff6aff',0,Math.PI*2,5)
 }
 if(s.fpv&&!s.ground){
   const dir=s.rigid?Math.atan2(s.rigid.ve+s.wind,s.rigid.vn)/D:s.hdg
   const x=262+Math.max(-125,Math.min(125,diff(dir-s.hdg)*5)),y=204+Math.max(-115,Math.min(115,(s.pitch-s.gamma)*5))
   ring(c,x,y,10,green,0,2*Math.PI,3)
   line(c,x-24,y,x-10,y,green,3);line(c,x+10,y,x+24,y,green,3);line(c,x,y-22,x,y-10,green,3)
 }
 if(s.mode==='land'&&!s.ground&&s.minimum&&s.agl*FT<2500){
   const low=s.agl*FT<=s.minimum
   txt(c,low?'MINIMUM':'RA '+s.minimum,351,337,16,low?amber:mint)
 }
 if(!s.ground&&!s.noVref)txt(c,'VAPP '+approachSpeed(s.idx,s.m),150,337,16,green)
}
function navigation(s,w,n){
 n.save();n.translate(270,211);n.beginPath();n.arc(0,0,200,0,Math.PI*2);n.clip();map(n,s,w,200,s.mapMode);n.restore()
 txt(n,s.range+' NM',59,392,18,mint);txt(n,'HDG',45,31,19,mint);txt(n,heading(s.hdg),45,62);txt(n,'NM',500,31,19,mint);txt(n,((s.nav?.dist??Math.hypot(s.x,s.z))/1852).toFixed(1),500,62)
 if(s.mode==='land')txt(n,'LOC '+Math.round(strip(s.x,s.z,s.axis)[1])+' m',270,365,20,amber)
 if(s.mapMode)txt(n,s.mapMode===1?'NAV':w.center?'TERR':'NO TERR',482,390,18,amber)
}
