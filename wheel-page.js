import {supports,tires} from './undercarriage.js'
export function wheelPage(s,{label,outline,path,mark,read}){
 const b=s.six?s.wheels:null
 const {nose,wing,body}=supports(s.idx)
 const loads=b?.loads??(s.ground?[nose,wing,wing,body,body].map(f=>f*s.m*9.80665):[0,0,0,0,0])
 const green='#64ffa8',aqua='#68dcff',amber='#ffbd51'
 const fraction=i=>Math.round(100*loads[i]/(s.m*9.80665))
 const tyre=(x,y,w,h,on)=>{
   const col=on?green:s.gearPos>0&&s.gearPos<1?amber:'#687c87'
   outline(x-w/2,y-h/2,w,h,col)
   path([[x,y-h/2+3],[x,y+h/2-3]],col)
 }
 function leg(x,y,i,axles){
   for(let j=0;j<axles;j++){
     const v=y+(j-(axles-1)/2)*36
     for(const d of [-1,1])tyre(x+d*13,v,16,29,loads[i]>100)
   }
   label(fraction(i)+'%',x,y+axles*18+21,20)
 }
 const wingRows=s.idx>=7?2:tires[s.idx]/4
 path([[398,93],[398,304]],'#698498',3)
 path([[244,246],[400,194],[556,246]],'#698498',3)
 leg(400,100,0,1)
 for(const d of [-1,1]){
   leg(400+d*165,233,d<0?1:2,wingRows)
   if(body)leg(400+d*72,272,d<0?3:4,s.idx===8?3:2)
 }
 mark('GEAR DN',106,108,s.gearPos===1)
 mark('BRAKE',695,108,s.brake||b?.pressure>.02)
 read('BRAKE °C',Math.round(b?.temp??s.wx?.temp??15),105,209)
 read('SLIP',Math.round(100*(b?.slip??0))+'%',693,209)
 read('BRAKE MJ',((b?.energy??0)/1e6).toFixed(1),110,398)
 read('MAX STRUT',Math.round(1000*(b?.travelPeak??0))+' mm',307,398)
 read('PEAK F/W',(b?.peak??0).toFixed(2),505,398)
 read('MAIN KT',Math.round((b?.main??0)*1.94384),697,398)
 label(!s.six?'SIMPLIFIED':b?.sliding?'ANTI-SKID RELEASE':s.ground?'WEIGHT ON WHEELS':'AIR',400,512,21,b?.sliding?amber:aqua)
 return !s.six?'切換至六自由度模式可查看動態輪載。':'輪旁數值為支柱荷重占機重的比例。下排顯示煞車耗能、最大壓縮量、峰值支撐力比與主輪輪速。'
}
export function gearPage(s,{label,path,read}){
 const b=s.six?s.wheels:null
 const green='#67ffae',aqua='#66d8ff',amber='#ffc05e'
 const tags=['NOSE','L WING','R WING','L BODY','R BODY']
 const x=[89,217,326,427,532,638,727]
 ;['LEG','LOAD kN','mm','KT','SLIP','BRK','°C'].forEach((v,i)=>label(v,x[i],103,19,aqua))
 if(!b){
   label(s.six?'NO CONTACT DATA':'SIMPLIFIED',400,255,25,amber)
   return s.six?'起降時開始記錄支柱受力。':'切換至六自由度模式再試一次。'
 }
 b.legs.forEach((leg,j)=>{
   const y=153+j*52
   const temp=Math.max(...leg.tires.map(t=>t.temp))
   const values=[j&&s.idx<7?(j===1?'L MAIN':'R MAIN'):tags[j],(leg.load/1000).toFixed(1),Math.round(leg.stroke*1000),Math.round(leg.speed*1.94384),Math.round(leg.slip*100)+'%',j?Math.round(100*leg.pressure)+'%':'—',j?Math.round(temp):'—']
   values.forEach((v,i)=>label(v,x[i],y,23,i===0?aqua:i>=4&&leg.release?amber:green))
   path([[36,y+14],[764,y+14]],'#233b49')
 })
 read('STEER °',(b.steer*180/Math.PI).toFixed(1),137,420)
 read('LATERAL KT',(b.side*1.94384).toFixed(1),400,420)
 read('YAW °/S',(b.yaw*180/Math.PI).toFixed(1),659,420)
 label(b.sliding?'ANTI-SKID RELEASE':s.ground?'GROUND':'AIR',400,518,21,b.sliding?amber:aqua)
 return '逐列看輪載、支柱壓縮量、輪速、滑移率、煞車指令比例與最高煞車溫度。橘色表示防滑系統正在減壓。'
}
