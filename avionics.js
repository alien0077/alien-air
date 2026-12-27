// Per-aircraft avionics suite profiles for all 9 fleet types.
// Game display approximations styled after each manufacturer's flight deck philosophy.
export const avionicsProfiles=[
 {id:0,maker:'airbus',code:'A35K',family:'A350',metric:'N1',engines:2,fdStyle:'cross',fdColor:'#6dff8a',sky:'#1d76c4',ground:'#7f4f2b',accent:'#5fe8ff',unitLabel:'FOB',extra:'LR TANK'},
 {id:1,maker:'airbus',code:'A21N',family:'A320',metric:'N1',engines:2,fdStyle:'cross',fdColor:'#6dff8a',sky:'#1e79c6',ground:'#82512c',accent:'#5fe8ff',unitLabel:'FOB',extra:'ACT TANK'},
 {id:2,maker:'airbus',code:'A35K ULR',family:'A350',metric:'N1',engines:2,fdStyle:'cross',fdColor:'#6dff8a',sky:'#1c74c2',ground:'#7d4d29',accent:'#5fe8ff',unitLabel:'FOB',extra:'ULR BAL'},
 {id:3,maker:'boeing',code:'B3XM',family:'737',metric:'N1',engines:2,fdStyle:'vbar',fdColor:'#ff5eff',sky:'#1874c9',ground:'#8a5832',accent:'#58f0e2',unitLabel:'FUEL',extra:'CDS MAX'},
 {id:4,maker:'boeing',code:'B37M',family:'737',metric:'N1',engines:2,fdStyle:'vbar',fdColor:'#ff5eff',sky:'#1874c9',ground:'#8a5832',accent:'#58f0e2',unitLabel:'FUEL',extra:'CDS MAX'},
 {id:5,maker:'boeing',code:'B78X',family:'787',metric:'N1',engines:2,fdStyle:'vbar',fdColor:'#ff63ff',sky:'#1b7bd1',ground:'#865430',accent:'#63f2df',unitLabel:'FUEL',extra:'GEnx TRIM'},
 {id:6,maker:'boeing',code:'B779',family:'777X',metric:'N1',engines:2,fdStyle:'cross',fdColor:'#ff63ff',sky:'#1a78ce',ground:'#84532f',accent:'#63f2df',unitLabel:'FUEL',extra:'WTIP LOCK'},
 {id:7,maker:'boeing',code:'B744',family:'747',metric:'N1',engines:4,fdStyle:'cross',fdColor:'#ff5eff',sky:'#1f6fb8',ground:'#8c5830',accent:'#6cf2d4',unitLabel:'TOTAL FUEL',extra:'STAB TRIM'},
 {id:8,maker:'airbus',code:'A388',family:'A380',metric:'THR %',engines:4,fdStyle:'cross',fdColor:'#6dff8a',sky:'#1d76c4',ground:'#7f4f2b',accent:'#5fe8ff',unitLabel:'FOB',extra:'HYD NORM'}
]

export function getProfile(idx){
 return avionicsProfiles[idx]||avionicsProfiles[0]
}

export function drawFMA(c,s,prof,txt,line){
 const airbus=prof.maker==='airbus'
 c.fillStyle=airbus?'#05090f':'#04080d'
 c.fillRect(0,0,540,46)
 if(airbus){
   // Authentic Airbus 5-column boxed FMA with vertical column dividers
   const cols=[0,108,216,324,432,540]
   for(let i=1;i<5;i++)line(c,cols[i],4,cols[i],42,'#7c94a8',1.5)
   const thr=s.at?'SPEED':s.throttle>88?'MAN TOGA':'THR IDLE'
   const vert=s.ap?(s.app?'G/S':s.lnav?'CLB':'ALT'):' '
   const lat=s.ap?(s.app?'LOC':s.lnav?'NAV':'HDG'):' '
   const app=s.app?'CAT 3':' '
   const ap=s.ap?'AP 1':s.fd?'1 FD 2':' '
   txt(c,thr,54,23,11,s.at?'#62ffa7':'#fff')
   txt(c,vert,162,23,13,'#62ffa7')
   txt(c,lat,270,23,13,'#62ffa7')
   txt(c,app,378,23,12,'#5fe8ff')
   txt(c,ap,486,16,12,'#fff')
   if(s.at)txt(c,'A/THR',486,33,11,'#5fe8ff')
 }else{
   // Authentic Boeing 3-column unboxed FMA with active green / armed white modes
   line(c,178,6,178,40,'#4f6678',1.2)
   line(c,362,6,362,40,'#4f6678',1.2)
   txt(c,s.at?'SPD':'MAN',89,23,17,s.at?'#62ffa7':'#cbd5df')
   txt(c,s.ap?(s.app?'LOC':s.lnav?'LNAV':'HDG SEL'):' ',270,18,16,'#62ffa7')
   txt(c,s.ap?(s.app?'G/S':s.lnav?'VNAV PTH':'ALT'):'MANUAL',270,35,12,s.ap?'#fff':'#cbd5df')
   txt(c,s.ap?'CMD':s.fd?'FD':' ',451,23,18,'#62ffa7')
 }
}

export function drawAircraftSymbol(c,prof,amber,line,ring){
 if(prof.maker==='airbus'){
   // Airbus black-filled, yellow-bordered fixed square & open wing bars
   c.fillStyle='#090d14';c.strokeStyle='#ffd633';c.lineWidth=2.5
   c.fillRect(256,198,12,12);c.strokeRect(256,198,12,12)
   for(const k of [-1,1]){
     c.fillRect(k<0?152:310,200,62,8)
     c.strokeRect(k<0?152:310,200,62,8)
     c.fillRect(k<0?206:310,200,8,20)
     c.strokeRect(k<0?206:310,200,8,20)
   }
 }else{
   // Classic Boeing amber wing bars with center pip
   for(const k of [-1,1]){
     line(c,262+k*110,204,262+k*50,204,amber,7)
     line(c,262+k*50,204,262+k*50,221,amber,7)
   }
   ring(c,262,204,5,amber)
 }
}

export function drawFlightDirector(c,s,prof,line){
 if(!s.fd||s.ground)return
 const x=262+Math.max(-108,Math.min(108,(s.fdBank||0)*3))
 const y=204-Math.max(-96,Math.min(96,(s.fdPitch||0)*5))
 if(prof.fdStyle==='vbar'){
   // Boeing 737 MAX / 787 magenta chevron V-bar
   line(c,x-54,y+18,x,y,prof.fdColor,5)
   line(c,x+54,y+18,x,y,prof.fdColor,5)
 }else{
   // Crossbar flight director (Airbus green / Boeing 747 & 777X magenta)
   line(c,x,122,x,286,prof.fdColor,4.5)
   line(c,174,y,350,y,prof.fdColor,4.5)
 }
}

export function drawEnginePanel(e,s,prof,type,fan,flapStatus,gearStatus,FT,txt,line,ring){
 const green='#62ffa7',amber='#ffd071',white='#fff',cyan=prof.accent
 const fam=prof.family
 e.fillStyle=prof.maker==='airbus'?'#050a11':'#04080e'
 e.fillRect(0,0,540,420)

 // Family-specific proportional layouts matching real display geometry:
 // 1. Boeing 737 MAX — narrow tall split-screen EICAS (stacked vertical gauges)
 if(fam==='737'){
   txt(e,type.code+' EICAS',270,28,22,cyan)
   line(e,24,46,516,46,'#5a5248',2)
   for(let i=0;i<2;i++){
     const achieved=fan(s,i)
     const cmd=Math.max(0,Math.min(100,s.throttle||0))
     const cx=270,cy=114+i*104,r=42
     const end=(.8+1.4*achieved/100)*Math.PI
     const cmdAng=(.8+1.4*cmd/100)*Math.PI
     ring(e,cx,cy,r,'#394b5d',.8*Math.PI,2.2*Math.PI,7)
     ring(e,cx,cy,r,achieved>96?amber:green,.8*Math.PI,end,6)
     line(e,cx+(r-4)*Math.cos(cmdAng),cy+(r-4)*Math.sin(cmdAng),cx+(r+7)*Math.cos(cmdAng),cy+(r+7)*Math.sin(cmdAng),white,2.5)
     line(e,cx,cy,cx+r*Math.cos(end),cy+r*Math.sin(end),white,3)
     txt(e,'ENG '+(i+1)+' N1',116,cy-8,18,cyan)
     txt(e,achieved.toFixed(1)+'%',434,cy-8,22,achieved>96?amber:green)
     const egt=Math.round(380+achieved*5.15)
     txt(e,'EGT '+egt+'°C',434,cy+22,16,egt>885?amber:green)
   }
   line(e,24,264,516,264,'#5a5248',1.5)
   const rows=[['FUEL',Math.round(s.fuel)+' KG'],['FLAPS',flapStatus(s)],['GEAR',gearStatus(s)],['TRIM',s.trim.toFixed(1)+'°']]
   rows.forEach(([k,v],i)=>{
     const y=296+i*30
     txt(e,k,140,y,19,cyan);txt(e,v,380,y,21,green)
   })
   return
 }

 // 2. Boeing 787 — wide low-profile lower center EICAS/MFD (engines left, systems right)
 if(fam==='787'){
   e.fillStyle='#05080c'
   e.fillRect(0,0,540,420)
   txt(e,type.code+'  ·  '+type.engine,170,32,20,cyan)
   txt(e,'GEnx EICAS',445,32,16,'#63f2df')
   line(e,18,52,522,52,'#2f4150',2)
   line(e,278,64,278,402,'#293845',2)
   for(let i=0;i<2;i++){
     const achieved=fan(s,i)
     const cmd=Math.max(0,Math.min(100,s.throttle||0))
     const x=80+i*126,y=185,r=52
     const end=(.8+1.4*achieved/100)*Math.PI
     const cmdAng=(.8+1.4*cmd/100)*Math.PI
     ring(e,x,y,r,'#394b5d',.8*Math.PI,2.2*Math.PI,9)
     ring(e,x,y,r,achieved>96?amber:green,.8*Math.PI,end,8)
     line(e,x+(r-4)*Math.cos(cmdAng),y+(r-4)*Math.sin(cmdAng),x+(r+8)*Math.cos(cmdAng),y+(r+8)*Math.sin(cmdAng),white,2.5)
     line(e,x,y,x+r*Math.cos(end),y+r*Math.sin(end),white,3.5)
     txt(e,achieved.toFixed(1),x,y+16,24,achieved>96?amber:green)
     txt(e,'N1 #'+(i+1),x,y-76,17,cyan)
     const egt=Math.round(380+achieved*5.15)
     txt(e,'EGT '+egt,x,y+86,16,egt>885?amber:green)
   }
   const rows=[
     ['FUEL',Math.round(s.fuel)+' KG'],
     ['FLAPS',flapStatus(s)],
     ['GEAR',gearStatus(s)],
     ['RAD ALT',Math.round(s.agl*FT)+' FT'],
     ['TRIM',s.trim.toFixed(1)+'°'],
     [prof.extra,'NORM']
   ]
   rows.forEach(([k,v],i)=>{
     const y=96+i*52
     txt(e,k,352,y,19,cyan)
     txt(e,v,474,y,21,green)
   })
   return
 }

 // 3. Boeing 747-400 — authentic 4-column vertical tape/bar EICAS (EPR/N1/EGT)
 if(fam==='747'){
   e.fillStyle='#050406'
   e.fillRect(0,0,540,420)
   txt(e,'B744 EICAS  ·  CF6-80C2',190,26,16,amber)
   txt(e,'TAT +18°C',455,26,14,white)
   line(e,18,42,522,42,'#4a3b2e',1.5)
   // Vertical bar columns for Engines 1..4 (matching real 747-400 photo!)
   for(let i=0;i<4;i++){
     const achieved=fan(s,i)
     const x=82+i*124
     txt(e,'E'+(i+1),x,64,15,cyan)
     // N1 vertical bar
     const h=Math.round(145*achieved/100)
     e.fillStyle='#141820';e.fillRect(x-20,82,40,145)
     e.fillStyle=achieved>96?amber:'#64d8ff';e.fillRect(x-16,82+145-h,32,h)
     e.strokeStyle='#a8b8c8';e.lineWidth=1.5;e.strokeRect(x-20,82,40,145)
     txt(e,achieved.toFixed(1),x,246,18,achieved>96?amber:green)
     const egt=Math.round(380+achieved*5.15)
     txt(e,'EGT '+egt,x,272,13,egt>885?amber:green)
   }
   line(e,18,292,522,292,'#4a3b2e',1.5)
   const rows=[['TOTAL FUEL',Math.round(s.fuel)+' KG'],['FLAPS',flapStatus(s)],['GEAR',gearStatus(s)],['STAB TRIM',s.trim.toFixed(1)+'°']]
   rows.forEach(([k,v],i)=>{
     const col=i<2?0:1,row=i%2
     txt(e,k,col?340:108,330+row*46,16,cyan)
     txt(e,v,col?465:228,330+row*46,18,green)
   })
   return
 }

 // Header bar distinguishing manufacturer & type
 txt(e,type.code+'  ·  '+prof.family,106,30,15,white)
 txt(e,type.engine,412,30,14,cyan)
 line(e,18,46,522,46,prof.maker==='airbus'?'#2d4a62':'#33485b',1.2)

 // Engine dials: 4-engine stacked layout for B744 / A388, 2-engine wide dials for twin-jets
 const xs=prof.engines===4?[76,205,335,464]:[150,390]
 const dialR=prof.engines===4?54:72
 const dialY=prof.engines===4?122:130
 let engine=0
 for(const x of xs){
   const achieved=fan(s,engine++)
   const cmd=Math.max(0,Math.min(100,s.throttle||0))
   const end=(.8+1.4*achieved/100)*Math.PI
   const cmdAng=(.8+1.4*cmd/100)*Math.PI
   const redAng=(.8+1.4*.98)*Math.PI
   ring(e,x,dialY,dialR,'#394b5d',.8*Math.PI,2.2*Math.PI,prof.engines===4?7:9)
   ring(e,x,dialY,dialR,achieved>96?amber:green,.8*Math.PI,end,prof.engines===4?6:8)
   const bx=x+(dialR+8)*Math.cos(cmdAng),by=dialY+(dialR+8)*Math.sin(cmdAng)
   line(e,x+(dialR-4)*Math.cos(cmdAng),dialY+(dialR-4)*Math.sin(cmdAng),bx,by,prof.maker==='airbus'?cyan:white,2.5)
   line(e,x+(dialR-7)*Math.cos(redAng),dialY+(dialR-7)*Math.sin(redAng),x+(dialR+7)*Math.cos(redAng),dialY+(dialR+7)*Math.sin(redAng),'#ff4f3a',3)
   line(e,x,dialY,x+(dialR+2)*Math.cos(end),dialY+(dialR+2)*Math.sin(end),white,prof.engines===4?3:4)
   e.fillStyle='#09131d';e.strokeStyle=achieved>96?amber:'#4c6579';e.lineWidth=1.2
   e.fillRect(x-(prof.engines===4?32:42),dialY+(prof.engines===4?12:18),prof.engines===4?64:84,prof.engines===4?24:30)
   e.strokeRect(x-(prof.engines===4?32:42),dialY+(prof.engines===4?12:18),prof.engines===4?64:84,prof.engines===4?24:30)
   txt(e,achieved.toFixed(1),x,dialY+(prof.engines===4?24:33),prof.engines===4?17:24,achieved>96?amber:green)
   const egt=Math.round(380+achieved*5.15)
   txt(e,'EGT '+egt,x,dialY+(prof.engines===4?64:86),prof.engines===4?12:15,egt>885?amber:green)
 }
 txt(e,prof.metric,270,prof.engines===4?54:62,16,cyan)

 // Divider above systems summary — Airbus A350/A320 get a clear horizontal E/WD | SD split line
 line(e,18,224,522,224,fam==='A350'||fam==='A320'?'#5fe8ff':'#2b3e52',fam==='A350'||fam==='A320'?2.5:1.2)
 if(fam==='A350'||fam==='A320')txt(e,'ECAM SD',270,242,13,cyan)
 const rows=[
   [prof.unitLabel,Math.round(s.fuel)+' KG'],
   ['FLAPS',flapStatus(s)],
   ['GEAR',gearStatus(s)],
   ['RAD ALT',Math.round(s.agl*FT)+' FT'],
   ['TRIM',s.trim.toFixed(1)+'°'],
   [prof.extra,s.ground&&s.idx===6?'FOLDED':'NORM']
 ]
 rows.forEach(([label,val],i)=>{
   const col=i<3?0:1,row=i%3
   const lx=col?340:98,vx=col?458:215,y=(fam==='A350'||fam==='A320'?276:266)+row*48
   txt(e,label,lx,y,15,prof.maker==='airbus'?'#d2e4f0':cyan)
   txt(e,val,vx,y,17,green)
 })
}
