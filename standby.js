// Independent standby presentation, driven by simulated sensors, with a
// separate barometric setting. No dependency on the primary display canvas.
const rad=Math.PI/180
function digit(c,text,x,y,px=13,color='#f6f3df'){
 c.fillStyle=color;c.textAlign='center';c.font='bold '+px+'px Menlo,monospace'
 c.fillText(text,x,y)
}
function scale(c,max,unit,value,title,read){
 c.clearRect(0,0,200,200);c.save();c.translate(100,100)
 const disc=(r,col)=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
 disc(100,'#777570');disc(95,'#17191a');disc(90,'#080b0c')
 const angle=v=>v/max*2*Math.PI
 for(let i=0;i<max;i+=unit/5){
   c.save();c.rotate(angle(i));const big=i%unit===0
   c.fillStyle='#f1ebd3';c.fillRect(-1.2,-88,2.4,big?14:7);c.restore()
   if(big)digit(c,title==='KTS'?i:i/100,61*Math.sin(angle(i)),6-61*Math.cos(angle(i)),16)
 }
 digit(c,title,0,-28,14);digit(c,read,0,37,15,'#c3f5da')
 c.rotate(angle(value));c.fillStyle='#fff9e1';c.beginPath()
 c.moveTo(-4,19);c.lineTo(-3,-57);c.lineTo(0,-82);c.lineTo(3,-57);c.lineTo(4,19);c.fill()
 disc(8,'#605f58');disc(5,'#242326');c.restore()
}
function attitude(c,s,alt){
 c.clearRect(0,0,160,150);c.save();c.translate(80,75)
 c.rotate(-s.bank*rad);c.translate(0,s.pitch*2.6)
 c.fillStyle='#1c68aa';c.fillRect(-430,-430,860,430);c.fillStyle='#895333';c.fillRect(-430,0,860,430)
 c.fillStyle='#fff';c.fillRect(-220,-1,440,2)
 for(let v=-30;v<=30;v+=5)if(v){
   const y=-v*2.6,w=v%10?10:24
   c.fillStyle='#fff';c.fillRect(-w,y-1,2*w,1.5)
   if(w>10)digit(c,Math.abs(v),-36,y+4,10)
 }
 c.restore()
 c.fillStyle='#161f29';c.fillRect(0,0,160,19);c.fillRect(0,131,160,19)
 digit(c,Math.round(s.spd)+' KT',32,14);digit(c,Math.round(alt)+' FT',117,14)
 digit(c,s.backupQnh+' hPa',80,145,13,'#78efff')
 c.fillStyle='#ffdf37'
 for(const x of [22,101])c.fillRect(x,73,37,4)
 c.fillRect(78,73,4,4)
}
export function standby(s,keys,ai){
 s.backupQnh=s.qnh
 const tip='放大備用儀表，獨立調整氣壓'
 ai.title=tip;ai.tabIndex=0;ai.setAttribute('role','button');ai.setAttribute('aria-label',tip)
 ai.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();ai.click()}}
 const box=document.getElementById('backupPanel')||document.createElement('dialog')
 if(!box.id){
   box.id='backupPanel'
   box.innerHTML='<header>STBY　備用儀表 <button aria-label="關閉">✕</button></header><div><canvas width="160" height="150"></canvas><canvas width="200" height="200"></canvas><canvas width="200" height="200"></canvas></div><nav><button>−</button><output></output><button>＋</button><button>STD</button><button>主表同步</button></nav><p>用 − 或 ＋ 校正備用高度表，對照主表。STD 設為遊戲標準氣壓。主表同步會複製主表目前的設定。</p>'
   document.body.append(box)
 }
 box.close()
 const [horizon,asi,altimeter]=box.querySelectorAll('canvas')
 const classic=s.idx===7
 const dials=classic?[80,101].map((y,i)=>{
   const el=document.createElement('canvas')
   el.width=el.height=200;el.className='auxDial';el.title=tip
   el.style.top=y/1.8+'%';el.onclick=()=>ai.click()
   keys.append(el);return el
 }):[]
 const main=ai.getContext('2d')
 let sig
 s.paintStandby=()=>{
   const alt=s.h*3.28084+(s.backupQnh-(s.wx?.qnh??1013))*27
   const stamp=[Math.round(s.spd),Math.round(alt),s.backupQnh,Math.round(s.pitch*10),Math.round(s.bank*10),box.open].join()
   if(sig===stamp)return
   sig=stamp
   attitude(main,s,alt)
   if(classic||box.open){
     scale((classic?dials[0]:asi).getContext('2d'),400,50,Math.min(399,s.spd),'KTS',Math.round(s.spd))
     scale((classic?dials[1]:altimeter).getContext('2d'),1000,100,alt,'FT',Math.round(alt))
   }
   if(box.open){
     if(classic)for(const [i,c] of [asi,altimeter].entries())c.getContext('2d').drawImage(dials[i],0,0)
     horizon.getContext('2d').drawImage(ai,0,0)
     box.querySelector('output').textContent=s.backupQnh+' hPa'
   }
 }
 ai.onclick=()=>{box.showModal();s.paintStandby()}
 box.querySelector('header button').onclick=()=>box.close()
 box.querySelectorAll('nav button').forEach((el,i)=>el.onclick=()=>{
   s.backupQnh=Math.max(900,Math.min(1100,[s.backupQnh-1,s.backupQnh+1,1013,s.qnh][i]))
   s.paintStandby()
 })
}
