import {identity} from './brand.js'
import {toggleSplit} from './propulsion.js'
import {approachSpeed,performanceData} from './performance.js'
import {parkingCue} from './docking.js'
import {computer,updateComputer} from './fmc.js'
import {hardware,overheadSwitch,quadrant,setAxis} from './hardware.js'
import {speeds} from './calls.js'
import {fleet,KT,clamp,strip,groundSpeed} from './physics.js'
import {hubs,services,suitable} from './navigation.js'
import {weather} from './weather.js'
import {stages,capacity,briefing,instruction,operate} from './ops.js'
import {stand} from './taxi.js'
import {$} from './instruments.js'
const names={front:'前方儀表',roof:'頂板',fmc:'飛控電腦',console:'中央操縱台',brief:'派遣單'}
const groups=[
 ['ELEC　電力',['bat','BAT','電瓶'],['gpu','EXT PWR','外接電源'],['gen','GEN','發電機']],
 ['AIR　氣源',['apu','APU','輔助動力'],['bleed','BLEED','引氣'],['ice','ANTI ICE','防冰']],
 ['SYSTEM　系統',['irs','IRS','慣導'],['pump','FUEL','燃油泵'],['hyd','HYD','液壓泵']],
 ['LIGHTS　機外燈',['nav','NAV','航行燈'],['beacon','BEACON','防撞燈'],['strobe','STROBE','頻閃燈']],
 ['VISUAL　照明',['taxi','TAXI','滑行燈'],['landing','LAND','落地燈'],['light','DOME','艙燈']],
 ['CABIN　客艙',['belts','SIGNS','安全帶'],['wiper','WIPER','雨刷'],['wxr','WXR','氣象雷達']]
]
const button=(k,t,c='')=>'<button type="button" class="'+c+'" data-op="'+k+'">'+t+'</button>'
const grid=(items,fn)=>items.map(fn).join('')
const opt=(v,t)=>'<option value="'+v+'">'+t+'</option>'
export function flightHint(s){
 if(s.touch){
   const distance=Math.max(0,Math.round(s.runLength-strip(s.x,s.z,s.axis)[0]))
   return '跑道剩餘 '+distance+' m　·　GS '+Math.round(groundSpeed(s))+' kt'
 }
 if(s.ground)return 'V1 / VR / V2　'+speeds(s.vr,s.ops.b.wx).join(' / ')+' kt'
 if(s.mode==='land'||s.nav.phase==='進場')return s.nav.row[3]+'　·　VAPP '+approachSpeed(s.idx,s.m)+' kt'
 return s.nav.phase+'　·　'+s.nav.dest.name+'　'+Math.ceil(s.nav.left/1852)+' NM'
}
export function dispatch(s,show,start,close){
 const labels=['機型','出發機場','目的機場','天氣情境','出發地時間','旅客人數','貨物重量 kg']
 show('完整航班　·　航前派遣','<p>選擇出發地與目的地，從停機坪開始，依教練提示完成航班。</p><div id="dispatch">'+grid([
 '<select id="pickJet">'+grid(fleet,([n],i)=>opt(i,n))+'</select>',
 '<select id="pickOrigin">'+grid(hubs,r=>opt(r[0],r[1]+'　'+r[3]))+'</select>',
 '<select id="pickDest"></select>',
 '<select id="pickWx">'+grid(weather,([n],i)=>opt(i,n))+'</select>',
 '<input type="time" id="pickTime" value="07:30">',
 '<input id="pax" type="number" min="1">','<input id="freight" type="number" min="0" step="100">'
 ],(el,i)=>'<label>'+labels[i]+el+'</label>')+'</div><p id="review"></p><div class="picker"><button class="active" id="accept">進入駕駛艙</button><button id="quick">快速上手版</button></div><p>訓練情境與性能均為遊戲估算，請勿用於實機。</p>')
 const j=$('#pickJet'),dest=$('#pickDest'),wx=$('#pickWx'),pax=$('#pax'),goods=$('#freight'),clock=$('#pickTime')
 const departure=$('#pickOrigin'),initial=s.nav?.i>=0?s.nav.i:5
 departure.value=services[initial].from[0]
 const refresh=()=>{dest.innerHTML=grid(services,({from,row},i)=>from[0]===departure.value?opt(i,row[1]+'　'+row[3]):'')}
 departure.oninput=refresh;refresh()
 j.value=s.idx;dest.value=initial;wx.value=s.wx?.id??0
 const change=()=>{
   const cap=capacity[j.value]
   pax.max=cap;pax.value=Math.round(cap*.78);goods.max=cap*50;goods.value=Math.round(cap*.02)*1000
 }
 function check(){
   const b=briefing(+j.value,+dest.value,+wx.value,+pax.value,+goods.value)
   const ok=suitable(b.i,b.idx)
   const max=performanceData[b.idx].mtow
   const valid=pax.checkValidity()&&goods.checkValidity()&&pax.value&&goods.value&&clock.value&&b.weight<=max
   $('#review').textContent=!ok?'超出機型航程，請選用長程客機。':b.weight>max?'預計起飛重超出 '+(b.weight-max).toLocaleString()+' kg，請減少貨物或旅客。':!valid?'請設定時間、旅客 1–'+pax.max+' 人及貨物 0–'+goods.max+' kg（每 100 kg 一格）。':'航程 '+Math.round(b.n.total/1000)+' km　·　載重 '+b.load+' kg　·　燃油 '+b.fuel+' kg　·　起飛重 '+b.weight.toLocaleString()+' / '+max.toLocaleString()+' kg　·　VR '+b.vr+' kt'
   $('#accept').disabled=!ok||!valid
   return b
 }
 j.oninput=change;$('#dispatch').oninput=check;change();check()
 $('#accept').onclick=()=>{const b=check();if(!$('#accept').disabled)start(b,clock.value)}
 $('#quick').onclick=close
}
function brief(o){
 const b=o.b,w=weather[b.wx]
 return '<section class="paper"><small class="releaseHead">'+identity('dark')+'<span>FLIGHT RELEASE　 '+b.entries[0][2]+'</span></small><h2>'+b.n.origin.name+'　→　'+b.n.dest.name+'</h2>'+fleet[b.idx][0]+'　 ·　'+Math.round(b.n.total/1000)+' km　 ·　'+o.clock+
 '<p>V1 / VR / V2　'+speeds(b.vr,b.wx).join(' / ')+' kt</p><p>'+stand(b.n.from[0])+'　/　'+b.n.from[3]+'　→　'+b.n.row[3]+'　/　'+b.stand+'</p><p>'+w[0]+'　'+w[1]+' °C　'+w[2]+' hPa　'+(w[3]<0?'東風 ':'西風 ')+Math.abs(w[3])+' kt　能見度 '+w[4]+' km</p><div class="manifest">'+grid(b.entries,([label,,val])=>'<div>'+label+'<b>'+val+'</b></div>')+'</div><p>每人含行李 90 kg　·　零油重 '+b.zfw+' kg　·　起飛重 '+b.weight+' kg</p><p>'+b.n.points.map(p=>p.name).join(' › ')+'</p>'+button(o.read?'tab-fmc':'read',o.read?'查看飛控電腦':'確認接收派遣單','primary')+'</section>'
}
function overhead(o){
 const layout=(o.b.idx<3||o.b.idx===8)?[2,0,1,5,3,4]:[0,1,2,3,4,5]
 return '<div class="hardware systems">'+grid(layout,index=>{
   const [title,...list]=groups[index]
   return '<fieldset><legend>'+title+'</legend>'+grid(list,([k,label,cn])=>overheadSwitch(o,k,label,cn))+'</fieldset>'
 })+'</div>'
}
function consolePanel(o,s){
 const control=(k,en,cn,on)=>button(k,'<b>'+en+'</b><output>'+cn+'</output>',on?'lit':'')
 const engines=grid(o.eng,(x,i)=>control('eng'+i,'ENG '+(i+1),x===1?'RUN':x?'START':'啟動',x))
 return '<div class="hardware quadrantPanel"><fieldset><legend>GROUND　地勤</legend>'+
  control('door','DOOR',o.sw.door?'艙門開':'艙門關',o.sw.door)+control('board','PAX','登機',o.board)+control('push','TUG','後推')+control('replay','COM 1','重播通話')+control('seat','PF ⇄ PM','交接操縱')+control('assist','STEER','轉向輔助',o.assist)+'</fieldset>'+
  '<fieldset class="thrustBank"><legend>THRUST　操縱台</legend>'+quadrant(s)+
  control('brake','PARK BRK','停車煞車',s.brake)+control('taxiPower','TAXI','滑行油門')+control('toga','TO/GA','起飛推力')+control('flap1','FLAPS 1','起飛襟翼',s.flap===1)+'</fieldset>'+
  '<fieldset><legend>ENGINE　引擎</legend>'+engines+control('sync',s.levers?'IND':'SYNC',s.levers?'恢復連動':'獨立推力',!!s.levers)+control('cut','CUTOFF','關車')+control('lnav','LNAV','航線導引',s.lnav)+'</fieldset></div>'
}
export function initStations(get,open,notify,camera,hand){
 $('#game').insertAdjacentHTML('beforeend','<div id="station" hidden><div id="unit"></div><div id="trainer" class="glass"></div><nav class="glass" id="stations"></nav></div>')
 $('#brand').insertAdjacentHTML('beforeend','<button id="mode" title="快速上手版 / 完整航班">完整航班</button>')
 $('#mode').onclick=open
 let prev='',last='',scratch='',err='',dragging
 function type(k){
   const o=get()?.ops
   if(!o||o.panel!=='fmc'||o.exec)return
   err=''
   o.page=0
   if(!o.sw.gpu){err='請先接通外接電源'}
   else if(k==='ENT'){
     const i=o.selected,v=o.b.entries[i]
     if(scratch!==v[2])err='與派遣單不符　請輸入 '+v[2]
     else{o.values[i]=scratch;scratch='';o.selected=Math.min(9,i+1)}
   }else if(k==='DEL')scratch=scratch.slice(0,-1)
   else if(k==='CLR')scratch=''
   else if(/^[A-Z0-9]$/.test(k)&&scratch.length<9)scratch+=k
   prev='';draw()
 }
 function click(k){
   const s=get(),o=s.ops
   if(!o)return
   if(k==='replay')return window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',key:'r'}))
   if(k==='sync'){
     if(!toggleSplit(s))notify('請在引擎運轉、滑行或解除自動油門手飛時切換')
   }
   else if(k.startsWith('page'))o.page=+k.slice(4)
   else if(['prevLeg','nextLeg','activeLeg'].includes(k)){
     const n=s.nav
     o.legPage=k==='activeLeg'?null:clamp((o.legPage??Math.floor(n.next/5))+(k==='prevLeg'?-1:1),0,Math.ceil(n.points.length/5)-1)
   }
   else if(k==='seat')o.right=!o.right
   else if(k==='go'){o.panel=instruction(s)[0];if(o.panel==='fmc'&&!o.exec)o.page=0}
   else if(k.startsWith('tab-'))o.panel=k.slice(4)
   else if(k.startsWith('entry')){o.selected=+k.slice(5);scratch='';err=''}
   else if(k.startsWith('key'))return type(k.slice(3))
   else{
     const m=operate(s,k)
     if(m)notify(m)
   }
   if(o.panel==='front'&&(k==='tab-front'||k==='seat'||k==='go'))camera(1)
   prev='';draw()
 }
 $('#station').onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   const k=b.dataset.op
   if(!k)return
   if(b.closest('#unit'))hand(b)
   click(k)
 }
 function draw(){
   const s=get(),o=s.ops
   $('#station').hidden=!o
   $('#game').classList.toggle('fullOps',!!o)
   if(!o){hardware(s);$('#game').classList.remove('away','rightSeat','cold');prev=last=scratch=err='';return}
   const [panel,k,t]=instruction(s)
   const f=o.sw,p=o.panel,front=p==='front',r=o.r
   const stamp=[p,k,o.phase,o.right,f.bat,f.gpu,Math.ceil(o.timers.apu||0)>0,Math.ceil(o.timers.irs||0)>0,s.brake,o.assist,s.lnav,!!s.levers,...o.eng.map(x=>x===1)].join()
   // Keep the original range control under the pointer as the coach advances.
   const tracking=dragging?.isConnected&&o===last&&p==='console'&&dragging.dataset.phase===o.phase
   if(!tracking&&(stamp!==prev||o!==last)){
     if(o!==last){err=scratch='';last=o}
     prev=stamp
     $('#game').classList.toggle('away',!front)
     $('#game').classList.toggle('cold',!f.gpu&&!f.apu&&!f.gen)
     $('#game').classList.toggle('rightSeat',!!o.right)
     $('#unit').hidden=front
     $('#unit').className=s.model.startsWith('Airbus')?'bus':'boe'
     $('#unit').dataset.panel=p
     $('#unit').innerHTML=front?'':'<div class="titleplate">'+s.model.toUpperCase()+'　　 /　　 '+names[p]+'<button data-op="tab-front">回前方　×</button></div>'+(p==='brief'?brief(o):p==='roof'?overhead(o):p==='fmc'?computer(o):consolePanel(o,s))
     $('#stations').innerHTML=button('seat',o.right?'PF 右座 · 副駕':'PF 左座 · 正駕','seat')+grid(Object.entries(names),([a,name])=>button('tab-'+a,name,a===p?'selected':a===panel?'todo':''))
     const focus=p==='fmc'&&o.page&&!o.exec&&panel==='fmc'?'page0':k
     const control=$('#unit [data-op="'+focus+'"]')
     control?.classList.add('todo')
     if(control&&$('#unit').scrollHeight>$('#unit').clientHeight)control.scrollIntoView({block:'nearest'})
     for(const input of document.querySelectorAll('#unit .rail input')){
       input.oninput=()=>{setAxis(s,input.id,+input.value,notify);hardware(s)}
       input.onpointerdown=e=>{
         dragging=input;input.dataset.phase=o.phase
         input.setPointerCapture(e.pointerId);hand(input)
       }
       input.onlostpointercapture=input.onpointercancel=()=>{if(dragging===input)dragging=null}
     }
     if($('#scratch'))$('#scratch').textContent=err|| (o.exec?'ROUTE ACTIVE　✓':'[ '+scratch+'▮ ]')
   }
   hardware(s)
   if(p==='fmc')updateComputer(s)
   const ground=['taxi','line','inbound'].includes(o.phase)
   const cue=parkingCue(s)
   const hint=cue?o.b.stand+'　'+cue.text:ground?Math.ceil((o.phase==='taxi'?r.hold:r.total)-r.at)+' m　·　'+Math.round(s.spd)+' kt　'+r.names.join(' › '):o.phase==='flight'?flightHint(s):o.board+' / '+o.b.pax+' 人　·　'+Math.round(s.m).toLocaleString()+' kg'
   const html='<small>'+(o.right?'PM 正駕':'PM 副駕')+'　 /　'+stages[o.phase]+'</small><strong>'+hint+'</strong><p>'+(p==='fmc'&&o.page&&!o.exec?'按 INIT 回到輸入頁。':o.paMissing?'本機無中文語音，廣播以字幕顯示。':'')+t+'</p>'+(p!==panel?button('go','前往'+names[panel]+'　→','primary'):'')
   if($('#trainer').dataset.render!==html){$('#trainer').innerHTML=html;$('#trainer').dataset.render=html}
 }
 return {draw,key:e=>{
   if(get().ops?.panel!=='fmc'||e.ctrlKey||e.metaKey||e.altKey)return false
   const key=e.key.toUpperCase()
   if(key==='ESCAPE'){click('tab-front');return true}
   if(!/^[0-9A-Z]$/.test(key)&&key!=='ENTER'&&key!=='BACKSPACE')return false
   e.preventDefault();type(key==='ENTER'?'ENT':key==='BACKSPACE'?'DEL':key);return true
 }}
}
