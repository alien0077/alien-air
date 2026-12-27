import {standby} from "./standby.js"
import {annunciators} from './alert-keys.js'
import {bezels} from './bezel.js'
import {placeSelectors} from './selectors.js'
import * as T from 'three'
import {asset} from './models.js'
import layout from './assets/models/decks.json'
import {performanceData,airData} from './performance.js'
const $=id=>document.getElementById(id)
const room=new T.Scene(),eye=new T.OrthographicCamera(-1.2,1.2,.45,-.45,.01,5)
const lamp=new T.DirectionalLight(0xfff4df,2.45),fill=new T.HemisphereLight(0xe6efff,0xc3bb9d,1.25)
eye.position.z=1.4;lamp.position.set(-1,2,2);room.add(lamp,fill)
let object,enabled=true
export function front(s){
 const data=layout[s.idx]
 if(object)room.remove(object)
 object=null
 let button=$('deckMode')
 if(!button){
   button=document.createElement('button');button.id='deckMode'
   $('cockpit').append(button)
 }
 button.title='在 Blender 前板與原來的參考面板間切換'
 button.onclick=()=>{enabled=!s.meshDeck;swap(s)}
 const board=$('panel')
 let keys=$('deckKeys')
 if(!keys){
   keys=document.createElement('section');keys.id='deckKeys';board.append(keys)
 }
 keys.replaceChildren();placeSelectors(s,keys)
 const add=(name,x,y,width,tip,fn)=>{
   const b=document.createElement('button')
   b.type='button';b.title=tip;b.dataset.desk=name;b.textContent=name;b.setAttribute('aria-label',tip)
   b.onclick=()=>{fn(b);readout(s)}
   Object.assign(b.style,{left:x/4.8+'%',top:y/1.8+'%',width:width/4.8+'%'})
   keys.append(b);return b
 }
 bezels(s,data,add)
 annunciators(s,add)
 const page=id=>()=>{
   const screen=$('systemScreen')
   if(screen.hidden)$('sysOpen').click()
   screen.querySelector('[data-page="'+id+'"]').click()
 }
 if([5,6].includes(s.idx)){
   const left=['ENG','FUEL','F/CTL','WHEEL','AIR','PERF']
   const right=['FD','ILS','MAP','STD','FPV','CHR']
   left.forEach((id,i)=>{
     const b=add('MFD'+i,215,48+i*10,23,'開啟 '+id+' 系統頁',page(id))
     b.textContent=id;b.className='mfdKey'
     const key=right[i]
     const r=add('DSP'+i,265,48+i*10,23,'顯示控制 '+key,()=>{
       if(i<3)document.querySelector('[data-efis="'+['fd','locScale','mapMode'][i]+'"]').click()
       else keys.querySelector('[data-desk="'+key+'"]').click()
     })
     r.textContent=key;r.className='mfdKey'
   })
 }else if([3,4].includes(s.idx)){
   add('WHEEL',100,121,30,'起落架與煞車載重',page('WHEEL'))
   add('PERF',380,121,30,'性能與重量',page('PERF'))
 }else{
   add('WHEEL',100,121,30,'起落架與煞車載重',page('WHEEL'))
   add('PERF',380,121,30,'性能與重量',page('PERF'))
 }
 const airbus=s.model.startsWith('Airbus')
 const controls=[
   ['STD',16,'高度表切換標準氣壓與先前設定',()=>{if(s.stdBaro==null){s.stdBaro=s.qnh;s.qnh=1013}else{s.qnh=s.stdBaro;s.stdBaro=null}}],
   ['FPV',39,'在主飛行顯示器顯示飛行軌跡向量',()=>s.fpv=!s.fpv],
   ['CHR',441,'計時器 · 按一下開始、再按停止、第三次歸零',()=>{if(s.timer==null)s.timer=s.time;else if(s.elapsed==null)s.elapsed=s.time-s.timer;else s.elapsed=s.timer=null}],
   ['SYS',464,'開關系統頁',$=>document.getElementById('sysOpen').click()]
 ]
 for(const [name,x,title,fn] of controls)add(name,x,17,20,title,fn)
 const unit=document.createElement('strong');unit.id='airframePlate'
 unit.textContent=data.id+'   /   '+performanceData[s.idx].engine;keys.append(unit)
 const ab=add('BRK',151,121,39,'接地自動煞車 · 循環調整等級，手動煞車優先',()=>s.autoBrake=((s.autoBrake||0)+1)%4)
 ab.dataset.levels=airbus?'OFF LO MED MAX':'OFF 1 2 3'
 add('VREF',328,121,36,'在主飛行顯示器切換進場參考速度標示',()=>s.noVref=!s.noVref)
 const status=document.createElement('output');status.id='flightData';keys.append(status)
 const lights=document.createElement('span');lights.id='gearBulbs'
 Object.assign(lights.style,{left:(data.gear-11.5)/4.8+'%',top:'46.4%'})
 keys.append(lights)
 const fo=$('frontGear'),ai=$('standbyAI'),stage=$('flightdeck')
 standby(s,keys,ai)
 s.original={mount:s.mount,gear:fo.style.cssText,ai:ai.style.cssText,stage:stage.style.cssText,wide:fo.parentElement===stage,
   displays:[...document.querySelectorAll('.display'),...document.querySelectorAll('#duplicates canvas')].map(el=>[el,el.style.cssText])}
 swap(s)
}
function swap(s){
 const data=layout[s.idx],old=s.original,panel=$('panel'),stage=$('flightdeck')
 const lever=$('frontGear'),ai=$('standbyAI')
 s.meshDeck=enabled
 panel.classList.toggle('meshDeck',enabled)
 panel.dataset.variant=data.id
 $('modelPlate').querySelector('small').textContent=enabled?data.id+' · 3D 前板':$('deckPhoto').alt
 $('deckMode').textContent=enabled?'參考面板':'3D 前板'
 if(!enabled){const img=$('deckPhoto');img.src=img.dataset.url||img.getFallback()}
 $('deckKeys').hidden=!enabled;$('deckPhoto').hidden=enabled
 ;(enabled||!old.wide?panel:stage).append(lever,ai)
 lever.classList.toggle('fitted',enabled||!old.wide)
 ai.classList.toggle('fitted',enabled||!old.wide)
 s.mount=enabled?[data.gear/4.8,47,10,data.ai/4.8,31.6,4]:old.mount
 if(enabled){
   stage.style.cssText='width:100%;height:100%;top:0;left:0'
   const is737=[3,4].includes(s.idx)
   lever.style.cssText='height:16%;left:'+s.mount[0]+'%'+(is737?';top:47%':'')
   ai.style.cssText='top:'+(is737?'31.5%':'31.6%')+';width:'+(is737?'5.2%':'4%')+';left:'+s.mount[3]+'%'
 }else{
   stage.style.cssText=old.stage;lever.style.cssText=old.gear;ai.style.cssText=old.ai
 }
 old.displays.forEach(([el,style],i)=>{
   if(!enabled){el.style.cssText=style;return}
   const [x,y,w,h]=data.screens[i]
   Object.assign(el.style,{left:x/4.8+'%',top:y/1.8+'%',width:w/4.8+'%',height:h/1.8+'%'})
 })
 readout(s)
}
export function readout(s){
 if(!s.meshDeck)return
 s.updateAlerts()
 for(const refresh of s.knobs)refresh()
 const keys=$('deckKeys'),ab=keys.querySelector('[data-desk="BRK"]')
 const secs=Math.floor(s.elapsed??(s.timer==null?s.time:s.time-s.timer))
 const chrono=[Math.floor(secs/60)%100,secs%60].map(n=>String(n).padStart(2,'0')).join(':')
 const mach=(s.v/airData(s.h,s.wx).sound).toFixed(3)
 const str=(s.timer==null?'ET ':'CHR ')+chrono+'　 M '+mach+'　 '+(s.rigid?(s.rigid.load??1).toFixed(2)+' G':s.ground?'GROUND':'SIM')
 if($('flightData').textContent!==str)$('flightData').textContent=str
 const text='BRK '+ab.dataset.levels.split(' ')[s.autoBrake||0]
 if(ab.textContent!==text)ab.textContent=text
 for(const [id,on] of [['VREF',!s.noVref],['CHR',s.timer!=null],['FPV',s.fpv],['STD',s.stdBaro!=null&&s.qnh===1013],['BRK',s.autoBrake]]){
   keys.querySelector('[data-desk="'+id+'"]').classList.toggle('lit',!!on)
 }
 $('gearBulbs').style.color=s.gearPos===1?'#64eb87':s.gearPos===0?'#121719':'#f59335'
}
export function renderDesk(renderer,s,night){
 if(!s.meshDeck)return
 if(!object)object=asset(room,'deck'+layout[s.idx].id)
 const size=renderer.getSize(new T.Vector2())
 renderer.autoClear=false
 renderer.clearDepth()
 renderer.setViewport(0,0,size.x,size.y*(innerWidth<=740?.46:.53))
 fill.intensity=1.48-night*(s.ops?.sw.light?.33:1.08)
 lamp.intensity=2.5-night*2.3
 renderer.render(room,eye)
 renderer.setViewport(0,0,size.x,size.y)
 renderer.autoClear=true
}
