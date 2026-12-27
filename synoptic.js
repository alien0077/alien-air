import {tyrePage} from './tyres.js'
import {wheelPage,gearPage} from './wheel-page.js'
import {envelope,performanceData} from './performance.js'
import {groundSpeed,FT} from './physics.js'
import {fan} from './propulsion.js'
const pages=['ENG','FUEL','F/CTL','ELEC','AIR','PERF','WHEEL','GEAR','TYRE']
const pageNames=['引擎','燃油','飛控','電力','空氣資料','性能','起落架與煞車','支柱明細','逐輪檢查']
const green='#64ffa8',white='#edf3fb',aqua='#68dcff',amber='#ffbd51'
const by=id=>document.getElementById(id)
let active
export function initSynoptic(s){
 active=s;s.page=0
 if(!by('systemScreen')){
   by('panel').insertAdjacentHTML('afterend','<section id="systemScreen" hidden><header><span></span><button aria-label="關閉系統顯示">✕</button></header><canvas width="800" height="550"></canvas><nav></nav><footer></footer></section><button id="sysOpen"></button>')
   const box=by('systemScreen')
   by('sysOpen').onclick=()=>{box.hidden=!box.hidden;if(!box.hidden)paint(active)}
   box.querySelector('header button').onclick=()=>box.hidden=true
   box.querySelector('canvas').onclick=e=>{
     if(active.page!==8)return
     const bounds=e.target.getBoundingClientRect()
     const x=(e.clientX-bounds.left)*800/bounds.width,y=(e.clientY-bounds.top)*550/bounds.height
     const half=active.idx<7?1:2,i=Math.round((x-400)/147)+half
     if(i<0||i>half*2||y<79||y>127||Math.abs(x-400-(i-half)*147)>67)return
     active.inspectedLeg=i;paint(active)
   }
   pages.forEach((k,i)=>{
     const btn=document.createElement('button')
     btn.dataset.page=k;btn.textContent=k;btn.title=pageNames[i]
     btn.onclick=()=>{active.page=i;paint(active)}
     box.querySelector('nav').append(btn)
   })
 }
 by('systemScreen').hidden=true
 by('sysOpen').textContent=(s.idx<3||s.idx===8?'ECAM':'EICAS')+'　系統頁　›'
 by('systemScreen').querySelector('header span').textContent=s.model+'　/　'+performanceData[s.idx].engine
}
export function paint(s){
 const box=by('systemScreen')
 if(!box||box.hidden||s!==active)return
 const screen=box.querySelector('canvas'),c=screen.getContext('2d')
 const d=performanceData[s.idx],index=s.page,e=envelope(s)
 const bus=s.idx<=2||s.idx===8,off=s.ops&&!s.ops.sw.bat&&!s.ops.sw.gpu
 const sw=s.ops?.sw
 const label=(str,x,y,size=22,color=white,align='center')=>{
   c.font='600 '+size+'px ui-monospace,Menlo,monospace';c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y)
 }
 const path=(pts,color=white,w=2)=>{
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
 }
 const outline=(x,y,w,h,col=white)=>{c.strokeStyle=col;c.lineWidth=2;c.strokeRect(x,y,w,h)}
 const read=(key,val,x,y,color=green)=>{label(key,x,y,19,aqua);label(val,x,y+39,29,color)}
 const mark=(name,x,y,on)=>{outline(x-70,y-24,140,47,on?green:'#617177');label(name,x,y+7,20,on?green:amber)}
 c.fillStyle='#02070b';c.fillRect(0,0,800,550)
 label(d.code,25,39,19,aqua,'left');label(pages[index],400,40,28)
 label(bus?'ECAM':'EICAS',775,39,19,aqua,'right')
 path([[25,56],[775,56]],'#486377')
 const count=s.idx>=7?4:2
 let hint=''
 if(off){label('NO ELECTRICAL POWER',400,260,28,amber);hint='到頂板接通 BAT 和 EXT PWR。'}
 else if(index===0){
   for(let j=0;j<count;j++){
     const v=fan(s,j),x=400+(j-(count-1)/2)*(count===4?181:310),y=214
     label('ENG '+(j+1),x,95,19,aqua)
     for(let k=0;k<=10;k++){
       const a=(.78+1.43*k/10)*Math.PI
       path([[x+71*Math.cos(a),y+71*Math.sin(a)],[x+82*Math.cos(a),y+82*Math.sin(a)]],k===10?amber:white)
     }
     const a=(.78+1.43*v/100)*Math.PI
     c.beginPath();c.arc(x,y,67,.78*Math.PI,a);c.strokeStyle=green;c.lineWidth=5;c.stroke()
     path([[x,y],[x+65*Math.cos(a),y+65*Math.sin(a)]],white,3)
     label(v.toFixed(1),x,y+47,27,green)
     read('THR %',Math.round(s.levers?.[j]??s.throttle),x,335)
     read('N1 %',v.toFixed(1),x,426)
   }
   hint='THR 是指令，N1 是模擬風扇轉速。可在中央台按 SYNC 後分別推動。'
 }else if(index===1){
   const flow=(s.flow??0)*3600
   read('FOB',Math.round(s.fuel)+' KG',400,112)
   path([[400,174],[400,210]],green,4)
   path([[400,210],[400,255]],green,4)
   outline(270,255,260,68,green);label('FF '+Math.round(flow)+' KG/H',400,298,23,green)
   read('BLOCK KG',s.ops?.b.fuel??'—',155,385)
   read('ENDURANCE',flow>1?(s.fuel/flow).toFixed(2)+' H':'—',400,385)
   read('PUMPS',!sw||sw.pump?'ON':'OFF',645,385)
   label(s.idx===2?'RCT   +20 000 L   /   ULR':'TOTAL FUEL',400,504,18,aqua)
   hint='FOB 是目前燃油量。續航時間按瞬間耗油率估計，未計備降及預備油。'
 }else if(index===2){
   path([[400,98],[369,151],[362,214],[87,322],[87,344],[360,282],[375,388],[282,449],[386,422],[400,457],[414,422],[518,449],[425,388],[440,282],[713,344],[713,322],[438,214],[431,151],[400,98]],'#9bb7c9',3)
   for(const j of [-1,1]){
     const x=400+j*225
     path([[x,122],[x,247]]);path([[x-12,184],[x+12,184]])
     const h=184+j*s.stick.roll*58
     path([[x+j*22,h-9],[x,h],[x+j*22,h+9]],green,4)
     label('AIL',x,103,18,aqua)
     for(let k=0;k<4;k++){
       const u=400+j*(62+k*42),v=262+k*14
       path([[u-13,v],[u+13,v]],green,3)
       if(s.spoilPos>.01)path([[u,v],[u,v-s.spoilPos*36]],green,5)
     }
     read(j<0?'FLAP':'GEAR',j<0?s.flapPos.toFixed(2):Math.round(s.gearPos*100)+'%',400+j*267,409)
   }
   path([[366,386],[434,386]],green,5)
   path([[400,387],[400+s.stick.yaw*48,436]],green,5)
   label('TRIM  '+s.trim.toFixed(1)+'°   /   SPLR  '+Math.round(s.spoilPos*100)+'%',400,512,21)
   hint='觀察襟翼、起落架和擾流板的實際行程，副翼與方向舵顯示操縱輸入。'
 }else if(index===3){
   const grid=[['BAT',!sw||sw.bat],['EXT PWR',!!sw?.gpu],['APU',sw?.apu&&!s.ops.timers.apu],['GEN',!sw||sw.gen]]
   let power=false
   grid.forEach(([name,on],j)=>{
     const x=118+j*188;power||=!!on
     mark(name,x,150,on)
     path([[x,176],[x,on?244:218]],on?green:'#617177',3)
   })
   path([[118,244],[682,244]],power?green:amber,4);label('SUPPLY',400,283,20)
   for(const [j,name] of ['IRS','HYD','WXR'].entries()){
     const x=212+j*188
     path([[x,244],[x,364]],power?green:amber)
     mark(name,x,390,power&&(!sw||sw[name.toLowerCase()]))
   }
   hint='電源與設備狀態取自遊戲頂板。綠色表示啟用，未模擬真機各匯流排。'
 }else if(index===4){
   ;[['MACH',e.mach.toFixed(3)],['TAS KT',Math.round(e.tas)],['GS KT',Math.round(groundSpeed(s))],['SAT °C',e.sat.toFixed(1)],['QNH hPa',s.qnh],['WIND E KT',Math.round(s.wind*1.94384)],['ALT FT',Math.round(s.h*FT)],['RA FT',Math.round(s.agl*FT)],['V/S FPM',Math.round(s.vs*196.85)]].forEach(([k,v],i)=>read(k,v,150+250*(i%3),135+132*Math.floor(i/3)))
   hint='TAS 是真空速，GS 是地速，RA 是離地高度。氣壓與溫度會影響空氣密度。'
 }else if(index===6){
   hint=wheelPage(s,{label,path,outline,read,mark})
 }else if(index===7){
   hint=gearPage(s,{label,path,read})
 }else if(index===8){
   hint=tyrePage(s,{label,path,outline})
 }else{
   ;[['GW KG',Math.round(s.m)],['MTOW KG',d.mtow],['MARGIN KG',Math.round(d.mtow-s.m)],['VR KT',s.vr],['APP KT',e.vapp],['CRZ MACH',d.mach.toFixed(3)],['SPAN M',s.span],['LENGTH M',s.length],['ENGINES',count]].forEach(([k,v],i)=>read(k,v,150+250*(i%3),135+132*Math.floor(i/3),i===2&&v<0?amber:green))
   hint='APP 是目前重量的遊戲進場估速。參考類別為「'+d.basis+'」，不可用於實機。'
 }
 box.querySelectorAll('[data-page]').forEach((el,i)=>{if(el.getAttribute('aria-pressed')!==String(i===index))el.setAttribute('aria-pressed',i===index)})
 if(box.querySelector('footer').textContent!==hint)box.querySelector('footer').textContent=hint
}
