import {taxiWheels} from './undercarriage.js'
import {spool,link} from './propulsion.js'
import {plan} from './navigation.js'
import {weather,setWeather} from './weather.js'
import {actuate,approach} from './controls.js'
import {D,KT,clamp,fleet,diff} from './physics.js'
import {drive,stand,taxiRoute,position} from './taxi.js'
export const stages={gate:'停機坪準備',boarding:'旅客登機',ready:'關艙準備',push:'後推中',start:'啟動發動機',taxi:'滑行至等待點',hold:'跑道外等待',wait:'等待塔台回覆',clear:'已許可起飛',line:'進入跑道',roll:'跑道對正',flight:'航程中',inbound:'落地滑行',park:'抵達停機位'}
export const capacity=[350,185,245,190,146,304,389,367,510]
export function briefing(idx,i,wx,pax,freight,n=plan(i)){
 const mass=fleet[idx][4]*1000
 const load=pax*90+freight
 const empty=Math.round(mass*.615)
 const fuel=Math.ceil((n.total/1000*mass*.000035+mass*.057+1800)/100)*100
 const zfw=empty+load,weight=zfw+fuel
 const vr=Math.ceil(Math.sqrt(weight*9.80665/fleet[idx][5]*2/1.225/1.46)*KT)
 const dest=n.dest.name
 return {n,idx,i,wx,pax,freight,load,empty,fuel,zfw,weight,vr,stand:stand(n.row[0]),
   entries:[['FLT NO','航班號','AE'+(801+i*2)],['ORIGIN','出發機場',n.origin.name],['DEST','目的機場',dest],['RWY','離場跑道',n.from[3].split(' ')[1]],['CRZ FL','巡航高度層',String(n.cruise/100)],['PAX','旅客人數',String(pax)],['CARGO','貨物 kg',String(freight)],['BLOCK','燃油 kg',String(fuel)],['QNH','氣壓 hPa',String(weather[wx][2])],['VR','抬輪空速 kt',String(vr)]]}
}
export function setup(s,b){
 s.nav=b.n
 const o=s.ops={b,phase:'gate',panel:'brief',checkIndex:0,checked:false,service:{time:0,cargo:0,meals:0,lower:0,clear:0},sw:{},values:[],selected:0,eng:Array(s.idx>=7?4:2).fill(0),timers:{},elapsed:0,board:0,assist:true,r:taxiRoute(s),page:0}
 s.nav.phase=stages.gate;s.fuel=0;s.m=b.empty
 setWeather(s,b.wx)
 position(s,o.r.push,0,true);s.range=1
 return o
}
function phase(s,p){
 const o=s.ops
 link(s)
 o.phase=p;o.elapsed=0;s.nav.phase=stages[p]
 if(p!=='flight'){s.lnav=s.ap=s.at=s.app=false}
}
export function instruction(s){
 const o=s.ops,f=o.sw,b=o.b
 const step=(p,k,t)=>[p,k,t]
 const overhead=(k,t)=>step('roof',k,t)
 const center=(k,t)=>step('console',k,t)
 const move=()=>o.r.off>6?center('assist','偏離引導線，開啟輔助轉向可回到路線。'):s.brake?center('brake','解除停車煞車，準備低速滑行。'):s.throttle<4?center('taxiPower','將油門推至滑行位置，W / S 可微調。'):step('front','','跟隨青色路線。A / D 手動轉向，B 煞車。接近終點請減速。')
 if(o.com)return step('front','','PM 正在與管制員通話及覆誦。保持煞車，等待通話完成。')
 switch(o.phase){
 case 'gate':
   if(!o.read)return step('brief','read','核對派遣單上的航線、天氣與載重，確認接收。')
   if(!f.bat)return overhead('bat','接通 BAT 電瓶，供應基本電力。')
   if(!f.gpu)return overhead('gpu','接通 EXT PWR 地面電源，讓儀表與飛控電腦通電。')
   if(!f.irs)return overhead('irs','開啟 IRS，等待慣性導航對準。')
   if(!f.nav)return overhead('nav','開啟 NAV 航行燈。')
   if(s.wx.center&&!f.wxr)return overhead('wxr','前方可能有強對流，開啟 WXR 氣象雷達。')
   if(!o.exec){
     const j=b.entries.findIndex((e,i)=>e[2]!==o.values[i])
     return j<0?step('fmc','exec','按 EXEC 執行計畫，載入航點、重量和高度。'):step('fmc','entry'+j,'選 '+b.entries[j][0]+'，輸入 '+b.entries[j][2]+'，按 ENT 確認。')
   }
   if(!f.pump)return overhead('pump','打開燃油泵，預備供油。')
   if(!f.apu)return overhead('apu','啟動 APU 輔助動力裝置。')
   if(o.timers.apu)return overhead('','等待 APU 達到可用轉速。')
   if(!f.bleed)return overhead('bleed','接通 APU 引氣，供應起動氣源。')
   if(!f.door)return center('door','開啟客艙門，準備登機。')
   return center('board','開始登機與裝載行李。')
 case 'boarding':return center('','旅客與貨物正在上機，觀察人數與重量。')
 case 'ready':
   if(!f.nav)return overhead('nav','請重新開啟航行燈。')
   if(f.door)return center('door','已全員登機，關閉艙門。')
   if(!f.belts)return overhead('belts','開啟繫好安全帶指示。')
   if(!f.beacon)return overhead('beacon','開啟防撞燈，提醒地勤準備移動。')
   if(f.gpu)return overhead('gpu','APU 已供電，斷開外接電源。')
   if(o.timers.irs)return overhead('','等待 IRS 完成對準。')
   if(o.service.clear<9)return step('brief','',o.service.lower?'正在收回升降台、撤離車輛，等待地勤完成。':'等待貨物、餐點與加油全部完成。')
   if(!o.pushOK)return center('','PM 將請求後推。')
   if(s.brake)return center('brake','拖車已接妥，鬆開停車煞車。')
   return center('push','指示拖車開始後推。')
 case 'push':return step('front','','後推中，保持油門慢車，等待拖車脫離。')
 case 'start':{
   const j=o.eng.findLastIndex(x=>!x)
   if(j>=0)return center('eng'+j,'按 ENG '+(j+1)+'，啟動發動機並觀察 N1。')
   if(o.eng.some(x=>x<1))return center('','等待發動機穩定。')
   if(!f.gen)return overhead('gen','接通發動機發電機。')
   if(!f.hyd)return overhead('hyd','開啟液壓泵，供應舵面與煞車。')
   if(f.bleed)return overhead('bleed','關閉 APU 引氣。')
   if(f.apu)return overhead('apu','發電機已接手，停止 APU。')
   if(s.wx.id===4&&!f.ice)return overhead('ice','下雪中，開啟防冰。')
   if(!f.taxi)return overhead('taxi','打開滑行燈。')
   if(s.flap!==1)return center('flap1','把襟翼手柄放在 1。')
   if(s.flapPos!==1)return center('','等待襟翼到位。')
   return center('','PM 將請求滑行。')
 }
 case 'taxi':case 'line':case 'inbound':return move()
 case 'hold':
   if(!f.landing)return overhead('landing','開啟落地燈。')
   if(!f.strobe)return overhead('strobe','開啟頻閃燈。')
   return center('','PM 將請求起飛許可。')
 case 'wait':return center('','保持煞車，等待塔台放行。')
 case 'clear':return center('','PM 正在覆誦。')
 case 'roll':return center('toga','跑道已對正。按 TO/GA 推至起飛推力，系統會依輸入的 VR 輔助抬頭。')
 case 'flight':
   if(s.touch){
     if(!s.spoiler)return step('front','','接地。按 X 展開擾流板，降低升力。')
     if(s.throttle>=5)return step('front','','按住 S 把油門收至慢車。')
     if(!s.brake&&!s.autoBrake)return step('front','','按 B 啟用輪煞車，注意跑道剩餘距離。')
     return step('front','','減速中。按「系統頁 → WHEEL」查看煞車溫度與輪速，停穩後等候地面管制。')
   }
   if(s.mode==='land'&&s.lnav)return step('front','','確認起落架三綠燈、襟翼與速度。按 LS 或 ILS 檢查下滑道，BRK 可選擇自動煞車等級。')
   if(!s.lnav)return center('lnav','手動飛行。按 LNAV 恢復航線與垂直導引。')
   return step('front','',s.ground?'加速至 VR '+s.vr+' kt，觀察自動抬頭。':'航線自動駕駛中。方向鍵可接手，N 查看航圖。')
 case 'park':
   if(o.eng.some(Boolean))return center('cut','確認停機煞車，將發動機燃油切斷。')
   if(f.beacon)return overhead('beacon','關閉防撞燈，讓地勤靠近。')
   if(f.belts)return overhead('belts','關閉安全帶指示。')
   return center('door','開艙讓旅客下機，完成航班。')
 }
}
const toggle=['bat','gpu','irs','nav','pump','apu','bleed','belts','beacon','gen','hyd','ice','taxi','landing','strobe','wiper','light','wxr']
export function operate(s,k){
 const o=s.ops,f=o.sw,b=o.b
 const [panel,next,msg]=instruction(s)
 if(o.pin||o.read&&!o.checked)return '請先完成機外檢查'
 const optional=['wiper','light','wxr','ice','assist']
 if(f.bat&&['gate','boarding','ready'].includes(o.phase))optional.push('nav','belts','beacon')
 if(['taxi','line','flight','inbound','park'].includes(o.phase))optional.push('taxi','landing','strobe','nav')
 if(o.phase==='flight'&&!s.ground)optional.push('belts')
 if(o.com&&!optional.includes(k))return msg
 if(k!==next&&!optional.includes(k)&&!(o.phase==='flight'&&k==='lnav')&&!(o.phase==='start'&&next.startsWith('eng')&&k.startsWith('eng'))){
   return msg
 }
 if(toggle.includes(k)){
   if(!f.bat&&k!=='bat')return '請先接通電瓶。'
   f[k]=!f[k]
   if(f[k]&&(k==='irs'||k==='apu'))o.timers[k]=k==='irs'?24:8
 }else if(k==='read'){o.read=true;o.panel='front'}
 else if(k==='exec'){
   const v=o.values
   o.exec=true;s.qnh=+v[8];s.vr=+v[9];s.alt=+v[4]*100
 }else if(k==='door'){
   f.door=!f.door
   if(o.phase==='park')s.end='航班完成'
 }else if(k==='board')phase(s,'boarding')
else if(k==='brake')s.brake=!s.brake
 else if(k==='push'){phase(s,'push');o.panel='front'}
 else if(k.startsWith('eng'))o.eng[Number(k.slice(3))]=.001
 else if(k==='flap1')s.flap=1
 else if(k==='taxiPower'){s.throttle=21;o.panel='front'}
 else if(k==='assist'){
   o.assist=!o.assist
   if(o.assist&&['taxi','line','inbound'].includes(o.phase)){position(s,o.r,o.r.at);o.r.off=0}
 }
 else if(k==='toga'){
   phase(s,'flight');o.panel='front';s.lnav=true;s.brake=false;s.throttle=100;s.speed=205
   s.nav.phase='起飛';s.range=40
 }else if(k==='lnav'&&!s.touch){
   s.lnav=!s.lnav;s.ap=s.at=s.lnav;s.app=false;o.panel='front'
 }else if(k==='cut'){o.eng.fill(0);s.flow=0;s.rotors?.fill(0);s.n1=0;f.gen=false;f.gpu=true}
}
export function groundStep(s,dt,u){
 const o=s.ops
 for(const k in o.timers)o.timers[k]=Math.max(0,o.timers[k]-dt)
 o.elapsed+=dt
 if(o.phase==='flight'){
   if(!s.touch||s.v>.5)return false
   s.spd=s.v=0
   phase(s,'inbound');s.brake=true;s.spoiler=false;s.flap=0;s.range=1
   o.sw.landing=o.sw.strobe=false
   o.r=taxiRoute(s,true);o.assist=true;o.com="arrival";o.comTime=0
 }
 s.time+=dt
 if(s.six)taxiWheels(s,dt)
 actuate(s,dt)
 if(['gate','boarding','ready'].includes(o.phase)){
   const a=o.service,b=o.b
   if(o.checked)a.time+=dt
   a.cargo=Math.min(b.freight,Math.max(0,a.time-9)*Math.max(90,b.freight/58))
   a.meals=Math.min(b.pax,Math.max(0,a.time-21)*Math.max(4,b.pax/53))
   s.fuel=Math.min(b.fuel,Math.max(0,a.time-15)*Math.max(330,b.fuel/65))
   if(o.exec&&s.fuel===b.fuel&&a.meals===b.pax&&a.cargo===b.freight){
     a.lower+=dt
     if(a.lower>=5)a.clear+=dt
   }
   s.m=b.empty+s.fuel+a.cargo+o.board*90
 }
 if(o.phase==='boarding'){
   o.board=Math.min(o.b.pax,Math.floor(o.elapsed*(o.b.pax/24)))
   s.m=o.b.empty+s.fuel+o.service.cargo+o.board*90
   if(o.board===o.b.pax)phase(s,'ready')
 }
 if(o.phase==='push'){
   const r=o.r.push
   o.r.at=Math.min(r.total,o.elapsed*2.1);s.v=2.1
   position(s,r,o.r.at,true)
   const curve=clamp(1-(r.total-o.r.at)/42,0,1)
   s.hdg=(s.hdg+diff(o.r.heading(0)-s.hdg)*curve+360)%360
   if(o.r.at===r.total){o.r.at=0;phase(s,'start');o.pin=true;o.panel='front';s.brake=true;s.v=s.spd=0}
 }
 if(o.phase==='start')o.eng=o.eng.map(x=>x?Math.min(1,x+dt/9):0)
 if(o.eng.some(x=>x===1)){
   spool(s,dt)
   const burn=Math.min(s.fuel,dt*.08*o.eng.filter(x=>x===1).length);s.flow=dt?burn/dt:0;s.fuel-=burn;s.m-=burn
 }
 if(!o.com){
   if(o.phase==='ready'&&o.service.clear>=9&&!o.pushOK&&!o.sw.door&&o.sw.belts&&o.sw.beacon&&o.sw.nav&&!o.sw.gpu&&!o.timers.irs)o.com='push'
   if(o.phase==='start'&&o.sw.taxi&&s.flapPos===1&&o.sw.hyd)o.com='taxi'
   if(o.phase==='hold'&&o.sw.landing&&o.sw.strobe){o.com='takeoff';phase(s,'wait')}
   if(o.com)o.comTime=0
 }
 if(o.com){
   if(o.confirmed||o.comTime<7.8)o.comTime+=dt
   if(o.com==='takeoff'&&o.comTime>=7.8&&o.phase==='wait')phase(s,'clear')
   if(o.comTime>=12){
     if(o.com==='push')o.pushOK=true
     if(o.com==='taxi')phase(s,'taxi')
     if(o.com==='takeoff')phase(s,'line')
     o.com='';o.confirmed=false
   }
   return true
 }
 if(['taxi','inbound','line'].includes(o.phase)&&drive(s,dt,u)){
   const next={taxi:'hold',inbound:'park',line:'roll'}[o.phase]
   phase(s,next)
   if(next==='roll')s.hdg=s.axis
 }
 return true
}
