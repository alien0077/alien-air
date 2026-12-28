import {sunLevel} from './reflected-light.js'
import {contactLight} from './contact-light.js'
import {charterArrival} from './arrival.js'
import {sightseeing} from "./sight-guide.js"
import {coverage} from './coverage.js'
import {renderDesk} from './flightdesk.js'
import {initWalk,renderWalk,walkState} from './inspection.js'
import {takeoffCalls,attachCalls,cabinDue,initCabin,updateCabin,cancelCabin,cabinSpeaking} from './calls.js'
import {apron} from './ramp.js'
import {setup,groundStep,operate,briefing} from './ops.js'
import {initStations,dispatch} from './stations.js'
import {drawWorld} from './overlay.js'
import {crew,touch} from './crew.js'
import {response} from './pm.js'
import {illuminate} from './lighting.js'
import {atmos,setWeather} from './weather.js'
import {initSystems,timeInput,options,showLines,guidance,warnings,unlockWarning,tone,warningEnabled} from './systems.js'
import {airports,services,sceneId,begin,guide as direct,pilot,effectiveRate} from './navigation.js'
import {routeMenu,navReadout} from './nav-ui.js'
import {radio,unlock,resetRadio,silence,toggleRadio,radioOn} from './radio.js'
import {flapStatus,gearStatus,actuate} from './controls.js'
import {animateJet} from './surfaces.js'
import {setDeck,mirror,deckName} from './deck.js'
import licenses from './assets/credits.md'
import * as T from 'three'
import {setupPanel,renderPanel} from './panel.js'
import {chooseAirport,downloadScene} from './airport-search.js'
import {makeJet} from './jet.js'
import {makeWorld} from './world.js'
import {fleet,create,tick,engage,FT,D,clamp,heading,diff} from './physics.js'
import {icon,icons,$,instruments} from './instruments.js'
import * as coach from './coach.js'
import existing from './places.json'
import {ports,flyby,guideTour,charter} from './journeys.js'
import {districts} from './landmarks.js'
import {tripMenu,tourMenu} from './trip-menu.js'
import {needsMap,regionAssets,portIndex} from './stream.js'
const places=[...existing,...districts]
import {thumbnail} from './trip-icons.js'
import attribution from './assets/terrain-attribution.md'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.4,85000)
let renderer
try{
 renderer=new T.WebGLRenderer({canvas:$('#scene'),antialias:true,powerPreference:'high-performance'})
}catch(err){
 $('#fatal').hidden=false;$('#fatal').textContent='無法啟動 WebGL 2。請開啟瀏覽器硬體加速後重新載入，或使用最新版 Chrome / Safari。'
 throw err
}
const drawScene=contactLight(renderer)
const light=new T.DirectionalLight(0xffebcb,2.45),fill=new T.HemisphereLight(0xe3f4ff,0x9eb7cd,1.76)
light.position.set(-.8,.75,-.48);scene.add(light,fill)
scene.fog=new T.FogExp2(0xbad8ed,.000099)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
light.castShadow=true;scene.add(light.target)
Object.assign(light.shadow.camera,{left:-66,right:66,top:66,bottom:-66,near:2,far:330})
light.shadow.camera.updateProjectionMatrix()
light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.00022;light.shadow.normalBias=.035
const shadow=new T.Mesh(new T.PlaneGeometry(138,138),new T.ShadowMaterial({opacity:.54,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
shadow.receiveShadow=true
shadow.rotation.x=-Math.PI/2;scene.add(shadow)
let s,w,jet,row,view=0,paused=false,keys={},pointer={},yaw=0,tilt=.18,zoom=1,rate=1,quality=1.4,dusk=false,autoOpen=false,notice='',until=0
let adaptive=true,pixelLimit=1.4,budgetMs=0,samples=0
let advanced=true,sensitivity=.78,unlocked=false,actual=1
let sound=false,audio,osc,gain
const cams=[['jet','追尾'],['cockpit','駕駛艙'],['wing','機翼'],['orbit','環繞'],['camera','塔台'],['overview','俯瞰']]
const bar=[['minus','minus','油門 −'],['plus','throttle','油門 ＋'],['rotate','stick','抬頭'],['flap','flap','襟翼'],['gear','gear','起落架'],['brake','brake','煞車'],['spoiler','spoiler','擾流板'],['ap','ap','自駕']]
$('#views').innerHTML=cams.map(([i,t],k)=>'<button title="'+t+' '+(k+1)+'" data-cmd="v'+k+'">'+icon(i)+t+'</button>').join('')
$('#bar').innerHTML=bar.map(([k,i,t],j)=>([2,7].includes(j)?'<span class="sep"></span>':'')+'<button title="'+t+'" data-cmd="'+k+'">'+icon(i)+'<b></b><small>'+t+'</small></button>').join('')
const mcp=['spd','hdg','alt'].map(k=>'<div class="dial"><button data-cmd="'+k+'Down">−</button><div><small>'+k.toUpperCase()+'</small><b class="'+k+'"></b></div><button data-cmd="'+k+'Up">+</button></div>').join('')+['at','app','ap'].map(k=>'<button data-cmd="'+k+'" class="switch">'+(k==='at'?'A/T':k.toUpperCase())+'</button>').join('')
$('.mcp').innerHTML=mcp;$('#autobox').innerHTML=mcp
icons()
setupPanel(()=>s)
for(const b of document.querySelectorAll('[data-cmd]')){
 const tips={gear:'起落架 G · 離地後收起，落地前放下',flap:'襟翼 F · 低速時增加升力與阻力，點擊循環 0 – 3',brake:'煞車 B · 地面減速',spoiler:'擾流板 X · 降低升力，增加阻力',ap:'AP 自動駕駛 Z · 保持目標高度與航向',at:'A/T 自動油門 · 保持目標空速',app:'APP 進場 · 跟隨跑道下滑道',rotate:'按住抬起機頭 ↓',minus:'減少油門 S',plus:'增加油門 W',hdg:'HDG 目標航向 ±5°',alt:'ALT 目標高度 ±100 呎',spd:'SPD 目標空速 ±5 節'}
 const desc=tips[b.dataset.cmd.replace(/Up|Down/,'')]
 if(desc)b.title=desc
 b.setAttribute('aria-label',b.title)
}
function hudButtons(){
 $('#autobox').hidden=!(autoOpen||s.ap||s.mode==='land')
 const states={minus:'−',plus:Math.round(s.throttle)+'%',rotate:'↓',flap:flapStatus(s),gear:gearStatus(s),brake:s.brake?'ON':'OFF',spoiler:s.spoiler?'ON':'OFF',ap:s.ap?'ON':'AP'}
 for(const [cmd] of bar){
   const b=$('#bar [data-cmd="'+cmd+'"]')
   if(String(states[cmd])!==b.firstElementChild.nextElementSibling.textContent)b.querySelector('b').textContent=states[cmd]
   b.classList.toggle('moving',cmd==='flap'?s.flapPos!==s.flap:cmd==='gear'?s.gearPos!==+s.gear:false)
   b.classList.toggle('state',!!s[cmd]||cmd==='plus')
 }
 document.querySelectorAll('.mcp').forEach(e=>{
   for(const [k,v] of [['spd',s.speed],['hdg',heading(s.course)],['alt',s.alt]]){
     const b=e.querySelector('.'+k);if(b.textContent!==String(v))b.textContent=v
   }
   for(const key of ['at','app','ap'])e.querySelector('[data-cmd="'+key+'"]').classList.toggle('state',s[key])
 })
 if(coach.hold){
   const target=$('.hint')?.dataset.cmd
   if(target&&['ap','app','hdgUp','hdgDown'].includes(target)){
     document.querySelectorAll('[data-cmd="'+target+'"]').forEach(b=>b.classList.toggle('hint',view===1?!!b.closest('#panel'):target==='ap'?!!b.closest('#bar'):!!b.closest('#autobox')))
   }
 }
}
function dispose(o){
 scene.remove(o)
 o.traverse(p=>{if(p.isInstancedMesh)p.dispose();if(p.geometry)p.geometry.dispose();p.material?.map?.dispose();p.material?.normalMap?.dispose();p.material?.userData?.extra?.dispose();p.material?.dispose()})
}
function size(){
 renderer.setPixelRatio(Math.min(adaptive?pixelLimit:quality,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
window.addEventListener('resize',size);size()
let buildingFocus=null
function camera(k){
 buildingFocus=null
 if($('#systemScreen'))$('#systemScreen').hidden=true
 view=k;yaw=0;tilt=k===5?(s.mode==='tour'?.47:.95):.18;zoom=1;pointer={};drag=null
 $('#game').classList.toggle('inside',k===1)
 document.querySelectorAll('#views button').forEach((e,j)=>e.classList.toggle('on',k===j))
}
let loading=false
const banner=document.createElement('div')
banner.id='streamStatus';banner.hidden=true;document.body.append(banner)
function prepare(label,request,ready){
 if(loading)return
 loading=true;banner.hidden=false;banner.textContent='正在載入　'+label
 request().then(()=>{
   loading=false;banner.hidden=true;ready()
 }).catch(error=>{
   console.error(error)
   banner.textContent=label+' 載入失敗。'
   const retry=document.createElement('button')
   retry.textContent='重新載入'
   retry.onclick=()=>{loading=false;prepare(label,request,ready)}
   banner.append(retry)
   if(s){
     const reset=document.createElement('button')
     reset.textContent='回世界探索'
     reset.onclick=()=>{loading=false;banner.hidden=true;world()}
     banner.append(reset)
   }
 })
}
function changeRegion(next){
 buildingFocus=null
 if(needsMap(next[0])){
   prepare(next[1],()=>regionAssets(next[0]),()=>changeRegion(next));return
 }
 if(w){w.group.userData.dispose?.();w.group.userData.sand?.dispose();w.uniforms.grain.value.dispose();w.texture.dispose();dispose(w.group)}
 row=next;w=makeWorld(row);scene.add(w.group)
 $('#world b').textContent=row[1]+' · '+row[2]
}
function routeStart(i,idx=s.idx){
 load(sceneId(services[i].from),idx,'takeoff',false,()=>{begin(s,i);rate=1})
}
function runCharter(a,b,idx=s.idx){
 const n=charter(a,b)
 load(n.from,idx,'takeoff',false,()=>{begin(s,-1,n);rate=1})
}
function sightseeingFlight(row,idx=s.idx){
 load(row,idx,'tour',false,()=>{
   flyby(s,row);s.focusSight=null;s.agl=s.h-w.height(s.x,s.z);rate=1;camera(3);yaw=-.56;tilt=.28
   notify('自動飛越 · 按 6 看地標，按 N 查看航線')
 })
}
function itineraries(){
 return {ports:hubMenu,tours:tourList,fly:sightseeingFlight,regular:openDispatch,run:runCharter,practice:(r,m)=>load(r,s.idx,m,false)}
}
function hubMenu(){tripMenu(s,show,button,itineraries())}
function tourList(){tourMenu(s,show,button,itineraries())}
function routes(){
 if(s.ops?.arrivalOnly){
   const {b,r,phase}=s.ops
   show('抵達 '+b.stand,'<p>'+s.nav.row[1]+' · '+s.nav.phase+'　'+Math.ceil(r.total-r.at)+' m</p><p>'+r.names.join(' → ')+'</p><p>按 L 切換滑行引導線。依副駕提示覆誦、鬆煞車及設定滑行油門。停妥後依序關車、關燈及開艙。</p>'+button('continue','繼續'),{continue:close})
   return
 }
 if(s.nav?.i<0){
   const n=s.nav
   show(n.tour?n.row[3]+' · 飛越航線':n.origin.name+' → '+n.dest.name,
     '<p>'+n.phase+' · 剩餘 '+(n.left/1000).toFixed(1)+' km　·　目標航向 '+heading(n.bearing)+'°</p><p>'+n.points.map(p=>p.name).join(' → ')+'</p><div class="picker">'+button('continue','繼續')+button('toggle',s.lnav?'解除導航':'恢復導航','')+button('tours','景點飛越','')+button('ports','全球樞紐','')+button('explore','世界探索 O','')+button('regular','完整航班','')+'</div>',
     {...itineraries(),explore:world,continue:close,toggle:()=>{s.lnav=!s.lnav;s.ap=s.at=s.lnav;s.app=false;close()}})
   return
 }

 routeMenu(s,show,button,routeStart,close,i=>hangar(true,i),i=>load(sceneId(services[i].row),s.idx,'land'))
 const panel=$('#content h1');panel.insertAdjacentHTML('afterend','<div class="picker">'+button('ports','全球樞紐 · 自由航線','')+button('tours','景點飛越','')+'</div>')
 panel.nextElementSibling.children[0].onclick=hubMenu;panel.nextElementSibling.children[1].onclick=tourList
 panel.nextElementSibling.insertAdjacentHTML('beforeend',button('explore','世界探索 O',''));panel.nextElementSibling.lastElementChild.onclick=world
}
function openDispatch(){
 dispatch(s,show,fullFlight,()=>s.ops?load():close())
}
function fullFlight(b,time){
 load(sceneId(b.n.from),b.idx,'takeoff',false,()=>{
 const o=setup(s,b);o.clock=time
 timeInput(s,time);stations.draw()
 })
}
function restart(idx=s.idx){
 if(s.ops?.arrivalOnly)return runCharter(s.nav.from[0],s.nav.row[0],idx)
 if(s.ops){
   const {i,wx,pax,freight}=s.ops.b
   if(s.idx!==idx)return openDispatch()
   return fullFlight(briefing(idx,i,wx,pax,freight),s.ops.clock)
 }
 if(s.nav?.tour)return sightseeingFlight(s.nav.row,idx)
 if(s.nav?.i===-1)return runCharter(s.nav.from[0],s.nav.row[0],idx)
 if(s.nav)return routeStart(s.nav.i,idx)
 load(row,idx,s.mode)
}
function load(place=0,idx=0,mode='tour',lesson=true,after){
 const next=Array.isArray(place)?place:place>=100?airports[place-100]:places[place]||places[1]
 if(needsMap(next[0]))return prepare(next[1],()=>regionAssets(next[0]),()=>load(place,idx,mode,lesson,after))
 if(jet)dispose(jet)
 if(row!==next)changeRegion(next)
 cancelCabin();resetRadio();acc=0;stamp=''
 s=create(row,idx,mode);if(w.group.userData.landmarks?.length>1)s.focusSight=w.group.userData.landmarks[0].id;s.agl=s.h-w.height(s.x,s.z)
 attachCalls(s,tone,warningEnabled);s.six=advanced;s.sensitivity=sensitivity;setDeck(s);jet=makeJet(s);scene.add(jet)
 $('#world b').textContent=row[1]+' · '+row[2]
 $('#fleet span:nth-child(2)').textContent=s.model
 coach.resetCoach(s);camera(mode==='tour'?0:1)
 if(!lesson){coach.leave();minimize(true)}
 autoOpen=false;paused=false;keys={};pointer={};until=0;rate=1;close();stations.draw();guidance(s);after?.()
}
function minimize(b){
 $('#coach').hidden=b;$('#restore').hidden=!b
}
function notify(t){notice=t;until=performance.now()+2600}
function command(cmd){
 if(cmd[0]==='v'){if(s.ops)s.ops.panel='front';camera(+cmd.slice(1));coach.update(s,view);hudButtons();return}
 if(s.ops&&s.ops.phase!=='flight'){
   const taxi=['taxi','inbound','line'].includes(s.ops.phase)&&!s.ops.com
   if(taxi&&cmd==='brake'){s.brake=!s.brake;return}
   if(cmd==='flap'&&s.ops.phase==='start'){const m=operate(s,'flap1');if(m)notify(m);return}
   if(!taxi||!['plus','minus'].includes(cmd)){notify('請依照左側提示操作');return}
 }
 if(coach.hold&&coach.expected&&cmd!==coach.expected){
   minimize(false);notify('請先操作綠框標示的儀器，或跳過教學');return
 }
 if(s.nav&&s.lnav&&cmd!=='ap'){
   notify('自動導航中。按 N 再選「解除導航」');return
 }
 if(cmd==='minus'||cmd==='plus'){
   s.at=false;s.throttle=clamp(s.throttle+(cmd==='plus'?5:-5),0,100)
 }else if(cmd==='flap')s.flap=coach.expected==='flap'&&s.flap===1?0:(s.flap+1)%4
 else if(cmd==='gear'){if(!s.ground)s.gear=!s.gear;else notify('地面無法收起起落架')}
 else if(cmd==='brake'){s.autoBrake=0;s.brake=!s.brake}
 else if(cmd==='spoiler')s.spoiler=!s.spoiler
 else if(cmd==='ap'){if(!s.ground)engage(s);else notify('離地後才能開啟自動駕駛')}
 else if(cmd==='at')s.at=!s.at
 else if(cmd==='app'){
   if(s.mode!=='land'||s.ground)notify('請先選擇機場進場練習')
   else if(s.app)s.app=false
   else{s.app=s.ap=s.at=true}
 }else{
   const add=cmd.endsWith('Up')?1:-1
   if(cmd.startsWith('hdg'))s.course=(Math.round(s.course)+add*5+360)%360
   if(cmd.startsWith('spd'))s.speed=clamp(s.speed+5*add,130,345)
   if(cmd.startsWith('alt'))s.alt=clamp(s.alt+100*add,100,42000)
 }
 coach.update(s,view)
 hudButtons()
}
let holdTimer
document.querySelectorAll('[data-cmd]').forEach(b=>{
 const cmd=b.dataset.cmd
 if(cmd==='rotate'){
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);pointer.pitch=1}
   b.onlostpointercapture=()=>pointer.pitch=0
 }else{
   b.onclick=()=>command(cmd)
   if(/Up|Down|plus|minus/.test(cmd))b.onpointerdown=e=>{
     b.setPointerCapture(e.pointerId);holdTimer=setInterval(()=>command(cmd),180)
   }
   b.onlostpointercapture=()=>clearInterval(holdTimer)
 }
})
let drag
$('#scene').onpointerdown=e=>{
 e.currentTarget.setPointerCapture(e.pointerId)
 drag=[e.clientX,e.clientY,yaw,tilt]
}
$('#scene').onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(view===3||view===5){yaw=drag[2]-dx*.006;tilt=clamp(drag[3]+dy*.005,view===5?.23:-.4,1.55)}
 else{pointer.roll=clamp(dx/82,-1,1);pointer.pitch=clamp(dy/82,-1,1)}
}
$('#scene').onlostpointercapture=()=>{drag=null;pointer={}}
$('#scene').ondblclick=e=>{
 if(view!==5||loading)return
 const rect=e.currentTarget.getBoundingClientRect()
 const mouse=new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
 const ray=new T.Raycaster()
 ray.setFromCamera(mouse,cam)
 const hit=ray.intersectObjects(w.group.children.filter(o=>o.visible&&o.userData.building),true)[0]
 if(!hit)return
 buildingFocus=hit.point.clone()
 const delta=cam.position.clone().sub(buildingFocus)
 yaw=Math.atan2(delta.x,delta.z);tilt=clamp(Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),.18,1.44)
 zoom=1;stamp=''
 notify('建築近景 · 拖曳旋轉，按 6 回到全景')
}
$('#scene').onwheel=e=>{zoom=clamp(zoom+Math.sign(e.deltaY)*.07,view===5?.22:.55,1.75)}
const visible=()=>!$('#modal').hidden
let loader
function close(){
 loader?.abort();loader=null
 $('#modal').hidden=true;paused=false;$('#pause').innerHTML=icon('pause');keys={};pointer={};clearInterval(holdTimer)
}
function show(title,body,actions={}){
 if(!s.end)silence()
 $('#modal').hidden=false;paused=true;$('#pause').innerHTML=icon('play');keys={};pointer={}
 $('#content').innerHTML='<h1>'+title+'</h1>'+body
 $('#content').querySelectorAll('button').forEach(b=>b.onclick=()=>actions[b.dataset.id]?.())
}
const button=(id,name,cls='primary')=>'<button data-id="'+id+'" class="'+cls+'">'+name+'</button>'
function choices(title,options,go,current=-1){
 const actions={}
 show(title,options.map(([a,b],i)=>{
   actions[i]=()=>go(i)
   return button(i,'<span><b>'+a+'</b><small>'+b+'</small></span>'+icon('arrow'),'row '+(i===current?'active':''))
 }).join(''),actions)
}
function lessons(){
 choices('飛行課程',[
  ['01　認識駕駛艙','空中開始，學會自動駕駛與航向控制'],
  ['02　桃園起飛','從 05L 跑道起飛，練習油門、抬頭、起落架與襟翼'],
  ['03　桃園降落','距跑道 6.1 公里，練習 APP 進場、擾流板與煞車'],
  ['04　自由練習','自行操作，可隨時開啟教練'],
  ['05　世界探索','選一個新地點開始飛行'],
  ['06　航線與進場','18 條國內外航線，或直接前往目的地練習降落'],['07　完整航班','從派遣、登機、後推到停機位']
 ],i=>i===6?openDispatch():i===5?routes():i===4?world():load(i===1||i===2?1:airports.includes(row)?100+airports.indexOf(row):Math.max(0,places.indexOf(row)),s.idx,['tour','takeoff','land',s.mode==='ocean'?'tour':s.mode][i],i!==3))
}
function installOnline(place,mode,lesson=false){
 const i=places.findIndex(p=>p[0]==='online')
 const slot=i<0?places.length:i
 places[slot]=place;load(slot,s.idx,mode,lesson)
}
function globalAirport(){prepare("全球機場索引",portIndex,airportPicker)}
function airportPicker(){
 chooseAirport(show,button,async(p,r,mode,report,fine)=>{
   const controller=loader=new AbortController(),timeout=setTimeout(()=>controller.abort(),75000)
   try{
     const [code,x,y,bearing,alt,len,width]=r
     const {data,message}=await downloadScene(x,y,controller.signal,report,r,fine)
     data.commit()
     installOnline(['online',p[0],p[3],p[0]+' '+code,x,y,bearing,alt,len,width],mode,true)
     notify(message)
   }finally{clearTimeout(timeout)}
 })
}
function explore(lat=25.034,lon=121.5645,continuing=false){
 const go=async()=>{
   const x=$('#latitude').valueAsNumber,y=$('#longitude').valueAsNumber
   const controller=loader=new AbortController()
   const status=$('#status')
   $('#download button').disabled=true
   const timeout=setTimeout(()=>controller.abort(),42000)
   try{
     const {data:place,message}=await downloadScene(x,y,controller.signal,text=>status.textContent=text,null,$('#fine').checked)
     place.commit()
     const i=places.findIndex(p=>p[0]==='online')
     const slot=i<0?places.length:i
     places[slot]=place
     if(continuing){
       changeRegion(place)
       close()
       const floor=w.height(0,0)
       Object.assign(s,{x:0,z:0,lat:x,lon:y,refLat:x,refLon:y,end:'',mode:'tour',app:false,tower:null,agl:prev.h-floor})
       if(s.agl<100){s.h=floor+180;s.alt=Math.ceil(s.h*FT/100)*100;s.agl=180;notify('新圖區地勢較高，已調升高度')}
     }else load(slot,s.idx)
     notify(message)
   }catch(err){
     controller.abort()
     status.textContent=err.message.startsWith('緯度')?err.message:'無法讀取圖資。請檢查網路或改用離線場景。'
     if($('#download button'))$('#download button').disabled=false
   }finally{clearTimeout(timeout)}
 }
 const presets=[['台北',25.034,121.5645],['東京',35.68,139.76],['紐約',40.71,-74.01],['開羅',29.98,31.14],['雪梨',-33.85,151.21],['大峽谷',36.1,-112.11]]
 const actions={go}
 show(continuing?'延伸航程':'自選地點','<p>連網向 EOX、AWS 和 OpenFreeMap 請求衛星圖、高程、建築和道路。載入後可離線飛行。</p><div class="picker">'+
 (continuing?'':presets.map(([name,x,y],i)=>{actions[i]=()=>{$('#latitude').value=x;$('#longitude').value=y};return button(i,name,'')}).join(''))+'</div><div class="row"><label>緯度 <input id="latitude" type="number" step="any" value="'+lat+'" '+(continuing?'readonly':'')+'></label><label>經度 <input id="longitude" type="number" step="any" value="'+lon+'" '+(continuing?'readonly':'')+'></label></div><label><input type="checkbox" id="fine" checked> 加載城市近景（最多 16 張 EOX 圖磚）</label><p id="status">北緯、東經為正，南緯、西經為負。</p><div id="download">'+button('go','連網載入')+'</div>',actions)
}
function world(){
 const a={}
 show('世界探索','<div class="picker">'+button('ports','全球樞紐 · 自由航線')+button('tours','景點飛越')+'</div><p>選擇空中起點 · 新七大奇蹟與經典航景</p><div class="gallery">'+places.map(([k,t,c,n],i)=>{
   a[i]=()=>load(i,s.idx,k==='online'&&places[i][8]?'land':'tour')
   return '<button data-id="'+i+'" >'+thumbnail(k)+'<b>'+n+'</b><small>'+c+' · '+t+'</small></button>'
 }).join('')+'</div><p>目前位置　'+s.lat.toFixed(4)+'° , '+s.lon.toFixed(4)+'°</p>'+button('train','桃園起降課程')+'　'+button('online','自選全球座標')+'　'+button('airports','全球機場跑道'),{...a,ports:hubMenu,tours:tourList,train:lessons,online:()=>explore(),airports:globalAirport})
}
function hangar(fromRoutes=false,requested=0){
 choices('選擇客機',fleet.map(([name,l,b],i)=>[name+([2,6].includes(i)?'　· 預覽':''),'機長 '+l+' m　翼展 '+b+' m　'+(i>=7?'四':'雙')+'發動機 · '+deckName(i)]),i=>{
   if(fromRoutes===true){load(1,i);routeMenu(s,show,button,routeStart,close,k=>hangar(true,k),k=>load(sceneId(services[k].row),s.idx,'land'),requested)}
   else if(s.nav?.i<0)restart(i)
   else if(s.nav){const k=s.nav.i;load(1,i);routeMenu(s,show,button,routeStart,close,m=>hangar(true,m),m=>load(sceneId(services[m].row),i,'land'),k)}
   else restart(i)
 },s.idx)
}
function help(){
 show('操作教學','<p>綠框代表教練正在等你操作。按下「開始飛行」後，依提示完成步驟。選擇「跳過教學」即可手動練習。</p>'+
 [['↓ / ↑','抬頭 / 低頭，亦可在畫面往下 / 上拖曳'],['← / →','左右傾斜轉彎，可左右拖曳。A / D 控制方向舵'],['W / S','加減油門，手動調整會解除自動油門'],['F / ⇧ F','放下 / 收回一格襟翼，G 切換起落架'],['B / X','輪煞車 / 擾流板'],['[ / ]','調整俯仰配平，每次 0.5°'],['AP / A/T','自動駕駛 / 自動油門，按 Z 切換 AP，M 開啟面板'],['SPD / HDG / ALT','目標空速 / 航向 / 高度，調整 ± 後由自駕追蹤'],['3D 前板','右側可切回參考面板。拖曳旋鈕、使用滾輪或點擊調整，Shift 點擊減少，雙擊復位。'],['STD / FPV','切換標準氣壓，或在主飛行顯示器加上飛行軌跡標記。'],['CHR / SYS','開始、停止及歸零計時器，或開啟系統頁。'],['BRK / VREF','切換落地自動煞車等級與進場參考速度顯示。'],['TYRE / 輪胎','在系統頁選 TYRE，點選支柱名稱，查看單輪轉速、滑移與溫度。'],['WHEEL / 煞車','按系統頁 → WHEEL 檢查輪載、輪速與煞車熱量。下雪時觀察停下需要的距離。'],['WARN / CAUT','亮起時先看警告內容，點燈確認。熄滅時點任一燈可測試。'],['左右座 / LINK','可分別切換兩側航圖、範圍、FD、ILS 和 FPV。右座按 LINK 重新跟隨左座顯示。'],['FD','顯示飛行指引。手飛時操縱飛機，讓兩條指令桿回到中央。'],['LS / ILS','切換進場偏差符號。駕駛艙的起落架手柄可直接點擊。'],['MAP / NAV / TERR','循環切換衛星底圖、簡潔航圖、相對地形高度。紅色代表高於飛機，黃色代表低於飛機不到 150 公尺。'],['系統頁','右側切換引擎、燃油、飛控、電力、大氣或性能資料。'],['BARO / RANGE','氣壓高度表與導航圖範圍。可用滾輪調整，雙擊旋鈕復位'],['TRIM / BRT','俯仰配平和顯示器亮度。側邊旋鈕僅寬螢幕顯示'],['APP','機場降落練習，追蹤中心線和下滑道'],['1 – 6 / C','切換視角，環繞和俯瞰可拖曳，滾輪縮放'],['R','重播目前塔台通話'],['N','長程航線、導航、恢復自動飛行。可從設定調整加速與塔台語音'],['P / H','暫停 / 教學。點左上地名或機型可更換場景']].map(([a,b])=>'<div class="row"><b>'+a+'</b><small>'+b+'</small></div>').join('')+'<p>本遊戲僅供娛樂及概念練習，不可用於實機操作。</p>'+button('lessons','選擇課程'),{lessons})
}
function settings(){
 const actions={reset:()=>restart(),hangar,world,lessons}
 const pick=(label,vals,current,fn)=>'<p>'+label+'</p><div class="picker">'+vals.map(([k,v],i)=>{
   const id=label+i;actions[id]=()=>{fn(v);settings()};return button(id,k,v===current?'active':'')
 }).join('')+'</div>'
 show('飛行設定',pick('方向鍵靈敏度',[['柔和',.52],['標準',.78],['敏捷',1.1]],sensitivity,v=>s.sensitivity=sensitivity=v)+
 pick('空中物理',[['六自由度',true],['簡化',false]],advanced,v=>{advanced=s.six=v;s.rigid=null})+
 pick('塔台語音',[['開啟',true],['關閉',false]],radioOn(),v=>{if(radioOn()!==v)toggleRadio(s)})+
 
 (s.wx?'':pick('東向風速',[['無風',0],['5 kt',2.57],['12 kt',6.17]],s.wind,v=>s.wind=v))+
 pick('模擬速度',(s.nav?[1,4,16,64,256,1024]:[.5,1,2,4]).map(v=>[v+'×',v]),rate,v=>rate=v)+
 pick('動態解析度',[['自動調整',true],['固定',false]],adaptive,v=>{adaptive=v;pixelLimit=quality;size()})+
 pick('畫質',[['省電',.7],['標準',1],['精細',1.4],['最高',2]],quality,v=>{quality=pixelLimit=v;size()})+
 '<p>更換機型或地點會重新開始飛行。</p><div class="picker">'+button('hangar','機庫','')+button('world','世界探索','')+button('lessons','課程','')+button('reset','重飛','')+'</div>',actions)
 options(s,close)
}
function pause(){
 if(s.end){loader?.abort();finish();return}
 if(visible()){close();return}
 show('飛行暫停','<p>'+s.model+' · '+row[1]+'<br>空速 '+Math.round(s.spd)+' kt　高度 '+Math.round(s.h*FT)+' ft　航向 '+heading(s.hdg)+'°</p><div class="picker">'+button('resume','繼續飛行','active')+button('restart','重飛','')+button('lessons','選擇課程','')+button('help','查看教學','')+'</div>',{resume:close,restart:()=>restart(),lessons,help})
}
function finish(){
 if(s.end==='觀光航線完成'){
   show(s.end,'<p>'+s.nav.row[3]+'　·　'+s.model+'　·　飛行 '+Math.round(s.time)+' 秒</p><div class="picker">'+button('again','再飛一次')+button('tours','其他景點','')+button('ports','全球樞紐','')+'</div>',{again:()=>restart(),tours:tourList,ports:hubMenu})
   return
 }
 const t=s.touch
 const extension=s.end.includes('邊界')?button('extend','連網延伸航程',''):''
 show(s.end,'<p>'+s.model+' · '+row[1]+'　飛行 '+Math.round(s.time)+' 秒</p>'+
 (s.end==='航班完成'?'<p>已停妥　'+s.ops.b.stand+'　·　'+s.spd.toFixed(0)+' kt　·　艙門開啟</p>':'')+
 (t?'<p>接地下降率 '+Math.round(-t.vs*196.85)+' fpm · 距中心線 '+Math.abs(t.c).toFixed(1)+' m · 跑道內 '+Math.round(t.l)+' m</p>':'')+
 (['降落成功','航班完成'].includes(s.end)?'<h2>降落評分 '+s.score+' / 100</h2>':'<p>可重新挑戰，或選一堂教練課程。</p>')+
 '<div class="picker">'+button('reset','重新飛行','active')+button('lessons','選擇課程','')+button('world','其他景點','')+extension+'</div>',{extend:()=>explore(s.lat,diff(s.lon),true),reset:()=>restart(),lessons,world})
}
function toggleAudio(){
 sound=!sound
 if(!audio){
   audio=new AudioContext();gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination)
   osc=audio.createOscillator();osc.type='triangle';osc.connect(gain);osc.start()
   const buf=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),data=buf.getChannelData(0)
   let prev=0
   for(let i=0;i<data.length;i++)data[i]=prev=prev*.94+(Math.random()-.5)*.43
   const src=audio.createBufferSource();src.buffer=buf;src.loop=true;src.connect(gain);src.start()
 }
 audio.resume();$('#sound').innerHTML=icon(sound?'volume':'mute')
}
$('#sound').innerHTML=icon('mute')
for(const [id,f] of Object.entries({routes,navinfo:routes,world,radar:()=>s.nav?routes():world(),fleet:hangar,help,settings,pause,lessons,sound:toggleAudio,
 full:()=>document.fullscreenElement?document.exitFullscreen():$('#game').requestFullscreen?.(),
 min:()=>minimize(true),restore:()=>minimize(false),
 guide:()=>{if(s.nav)routes();else if(!coach.training)restart();else coach.start()},
 close:()=>{loader?.abort();s.end?finish():close()},
 credits:()=>{show('圖資與授權','<p>EOxCloudless 2016 © EOX IT Services GmbH · CC BY 4.0。經拼接、縮放、地形投影及著色。高程來自 AWS Terrain Tiles / Mapzen。跑道參考 OurAirports。</p><pre style="white-space:pre-wrap"></pre>');$('#content pre').textContent=licenses+'\n'+attribution.split('Optional attribution')[0]}
}))$('#'+id).onclick=f
$('#modal').onclick=e=>{if(e.target===$('#modal')&&!s.end)close()}
function enableCom(){
 if(!unlocked){window.speechSynthesis?.getVoices();unlock();unlockWarning();unlocked=true}
}
window.addEventListener('pointerdown',enableCom)
window.onkeydown=e=>{
 if($("#backupPanel")?.open||e.defaultPrevented)return
 enableCom()
 if(!visible()&&stations.key(e))return
 if(!visible()&&e.target.matches('#unit input[type=range]')&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(e.code))return
 if(loading)return
 if(visible()&&['INPUT','SELECT'].includes(e.target.tagName)&&e.code!=='Escape')return
 const k=e.code
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(k==='Escape'||k==='KeyP'||k==='Space'){pause();return}
 if(visible())return
 if(k==='KeyL')$('#lineSwitch').click()
 if(k==='Escape')return
 keys[k]=1
 if(/^Digit[1-6]$/.test(k))command('v'+(+k.at(-1)-1))
 if(k==='KeyC')command('v'+((view+1)%cams.length))
 if(k==='KeyR')radio(s,true)
 if(k==='KeyN')routes()
 if(k==='KeyO')world()
 if(k==='KeyJ')tourList()
 if(k==='KeyU')hubMenu()
 if(k==='KeyH')help()
 if(k==='KeyM')autoOpen=!autoOpen
 if(k==='KeyF'&&e.shiftKey&&(!s.ops||s.ops.phase==='flight')&&!s.lnav&&(!coach.hold||coach.expected==='flap'))s.flap=(s.flap+3)%4
 else if(['KeyF','KeyB','KeyX','KeyG','KeyZ'].includes(k))command({KeyF:'flap',KeyB:'brake',KeyX:'spoiler',KeyG:'gear',KeyZ:'ap'}[k])
 if(k==='BracketLeft'||k==='BracketRight')s.trim=clamp(s.trim+(k==='BracketLeft'?-.5:.5),-9,13)
}
window.onkeyup=e=>{keys[e.code]=0}
window.onblur=()=>{keys={};pointer={};clearInterval(holdTimer)}
document.onvisibilitychange=()=>{if(document.hidden&&!paused&&!coach.hold)pause()}
const v=new T.Vector3(),origin=new T.Vector3(),goal=new T.Vector3()
function routeFloor(){
 return row[0]==='ocean'?0:w.height((s.lon-row[5])*111195*Math.cos(row[4]*D),(row[4]-s.lat)*111195)
}
const coverageAt=coverage([...districts,...existing,...ports.slice(1)])
function patchRoute(){
 if(s.mode!=='ocean')return
 const city=coverageAt(s.lat,s.lon,row[0])
 if(city){
   if(row[0]!==city[0])changeRegion(city)
 }else if(row[0]!=='ocean')changeRegion(['ocean','航路巡航',s.nav.dest.name,''])
}
function render(now,state=s){
 const local=state.mode==='ocean'&&row[0]!=='ocean'
 const s=local?{...state,x:(state.lon-row[5])*111195*Math.cos(row[4]*D),z:(row[4]-state.lat)*111195}:state
 const L=s.length,r=s.width/2
 // Shift the body about the main gear during rotation, retaining tire contact.
 const compression=s.ground&&s.six?(s.wheels?.heave??0):0
 const arm=s.six&&s.wheels?s.length*(s.idx===7?.032:s.idx===8?.046:.052)+s.wheels.legs[1].x:s.length*(s.idx>=7?.076:.052)
 const pivotLift=s.ground?Math.sin(s.pitch*D)*arm:0
 jet.position.set(s.x,s.h+1.98*r-compression+pivotLift,s.z)
 jet.rotation.set(s.pitch*D,-s.hdg*D,-s.bank*D,'YXZ')
 jet.visible=view!==1
 animateJet(jet,s)
 w.uniforms.geoRef.value.set(s.lon,s.lat,row[0]==='ocean'?1:0)
 for(const l of jet.userData.lights){
   l.visible=!s.ops||s.ops.sw.nav
   l.scale.setScalar(s.time%1<.1&&(!s.ops||s.ops.sw.strobe)?1.7:1)
 }
 jet.userData.beacon.visible=!!s.ops?.sw.beacon&&s.time%1.2<.17
 shadow.position.set(s.x,row[7]+.455,s.z)
 const pos=jet.position,a=s.hdg*D
 const portrait=Math.max(1,1.25/cam.aspect)
 cam.up.set(0,1,0);cam.fov=52
 if(view===0||view===3){
   const angle=(view===0?.46:yaw)-a,e=view===0?.238:tilt
   const distance=L*(view===0?1.23:1.09)*zoom*portrait
   cam.position.set(Math.sin(angle)*Math.cos(e),Math.sin(e),Math.cos(angle)*Math.cos(e)).multiplyScalar(distance).add(pos)
   cam.position.y=Math.max(cam.position.y,w.height(cam.position.x,cam.position.z)+2)
   cam.lookAt(goal.copy(pos).add(v.set(0,L*.078,0)))
 }else if(view===1){
   cam.position.copy(pos).add(v.set((s.ops?.right ? .32 : -.32)*r,.39*r,-L*.426).applyQuaternion(jet.quaternion))
   cam.quaternion.copy(jet.quaternion);cam.rotateX(-.192);cam.fov=64*zoom
 }else if(view===2){
   cam.position.copy(pos).add(v.set(r+.32,.55*r,L*.18).applyQuaternion(jet.quaternion))
   goal.copy(pos).add(v.set(s.span*.335,.24*r,L*.043).applyQuaternion(jet.quaternion))
   cam.up.applyQuaternion(jet.quaternion);cam.lookAt(goal);cam.fov=66*zoom
 }else if(view===5&&buildingFocus){
   cam.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(78*zoom).add(buildingFocus)
   cam.position.y=Math.max(cam.position.y,w.height(cam.position.x,cam.position.z)+3)
   cam.lookAt(goal.copy(buildingFocus))
 }else if(view===5){
   const site=w.group.userData.airfield
   const siteModel=w.group.userData.landmarks?.find(o=>o.id===(s.focusSight||s.trackingSight))||w.group.userData.landmarks?.[0]
   const tower=w.group.userData.tower101?.at
   const scenic=s.mode==='tour'&&w.mark>w.height(0,0)
   goal.copy(site?.center||pos)
   if(scenic)goal.set(tower?.[0]??0,tower?w.mark-254:(w.mark+w.height(0,0))*.5,tower?.[1]??0)
   if(siteModel)goal.set(siteModel.x,siteModel.y+siteModel.height*.46,siteModel.z)
   const statue=siteModel?.id==='sphinx'
   const rio=scenic&&row[0]==='rio',liberty=siteModel?.id==='liberty'
   if(rio||liberty){
     const close=clamp((1-zoom)/.78,0,1)
     const t=close*close*(3-2*close)
     goal.y+=(rio?16.82:34.7)*t
     cam.fov-=t*(rio?12:21)
   }
   if(statue){
     const detail=clamp((1-zoom)*1.85,0,1)
     goal.x+=6+8*detail;goal.y+=1.5+5.75*detail
   }
   const az=yaw+(siteModel?({sphinx:2.02,opera:4.02,liberty:1.53,athens:1.97,bridge:1.09,abusimbel:2.3}[siteModel.id]??.48):site?(90-row[6])*D:scenic?row[0]==='petra'?1.47:.42:0)
   const dist=(site?site.span*.89:siteModel?siteModel.distance:scenic?(tower?825:({rio:62,wall:410,rome:316,inca:284,taj:224}[row[0]]||135)):760)*zoom*portrait
   const angle=rio?clamp(tilt-.32,-.18,1.49):statue?clamp(tilt-.405,-.105,1.49):siteModel&&['liberty','opera','sphinx','bridge'].includes(siteModel.id)?Math.max(.09,tilt-.21):tilt
   cam.position.set(Math.sin(az)*Math.cos(angle),Math.sin(angle),Math.cos(az)*Math.cos(angle)).multiplyScalar(dist).add(goal)
   cam.position.y=Math.max(cam.position.y,w.height(cam.position.x,cam.position.z)+(statue||rio||liberty?2:30))
   cam.lookAt(goal)
 }else{
   if(w.group.userData.tower){s.tower=w.group.userData.tower}
   else if(!s.tower||s.tower.distanceTo(pos)>L*22){
     s.tower=pos.clone().add(v.set(2.2*L,L*.68,-L*6).applyQuaternion(jet.quaternion))
     s.tower.y=Math.max(s.tower.y,w.height(s.tower.x,s.tower.z)+25)
   }
   cam.position.copy(s.tower);cam.lookAt(pos);cam.fov=clamp(105*L/pos.distanceTo(s.tower)*zoom,1.1,72)
 }
 if(s.wx?.severity&&!s.ground&&view!==5){
   cam.rotateZ(.021*s.wx.severity*Math.sin(s.time*11));cam.rotateX(.013*s.wx.severity*Math.cos(s.time*14))
 }
 const feed=apron(s,jet,cam)
 renderWalk(s,cam,jet)
 shadow.visible=jet.visible&&s.agl<85&&!!w.group.userData.airfield&&view!==5
 const receivers=w.group.userData.receivers
 const landmarkView=!!receivers&&view===5&&s.mode==='tour'
 if(receivers)receivers.visible=landmarkView
 const radius=feed?18:landmarkView?Math.max(93,Math.min(1040,cam.position.distanceTo(goal)*.97)):66
 const frustum=light.shadow.camera
 if(Math.abs(frustum.right-radius)>.5){
   Object.assign(frustum,{left:-radius,right:radius,top:radius,bottom:-radius,far:radius*5})
   frustum.updateProjectionMatrix()
 }
 renderer.shadowMap.enabled=shadow.visible||landmarkView
 renderer.shadowMap.autoUpdate=renderer.shadowMap.enabled
 cam.near=feed?.2:buildingFocus?.35:view===5?(['giza','rio','liberty'].includes(row[0])?1:15):.4;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 w.sky.position.copy(cam.position);w.uniforms.clock.value=s.time
 const night=illuminate(s,w,scene,light,fill)
 sunLevel.value=(1-night)*(.98-.49*w.uniforms.cloud.value)
 light.target.position.copy(feed?jet.userData.apron.shadowCenter:landmarkView?goal:jet.position)
 light.position.normalize().multiplyScalar(radius*2.35).add(light.target.position)
 shadow.material.opacity=(1-night)*.52*(1-w.uniforms.cloud.value*.84)
 if(feed||walkState(s))fill.intensity=Math.max(fill.intensity,1.24)
 $('#game').style.setProperty('--cabin',1-night*(s.ops?.sw.light ? .18 : .65))
 const label=$('#marker'),distance=Math.hypot(s.x,s.z)
 origin.set(0,w.mark+13,0).project(cam)
 label.hidden=view===5||s.mode==='ocean'||origin.z>1||origin.z<0||Math.abs(origin.x)>.83||origin.y>.55||origin.y<(view===1?.02:-.5)||view===4
 if(!label.hidden){
   label.style.left=(origin.x+1)*50+'%';label.style.top=(1-origin.y)*50+'%'
   const name=row[3]+'<small>'+(distance/1000).toFixed(1)+' km</small>'
   if(label.firstChild.innerHTML!==name)label.firstChild.innerHTML=name
 }
 w.group.userData.tower101?.update(night,s.time)
 w.group.userData.city?.(cam.position)
 w.group.userData.docking?.(s)
 const desk=view===1&&s.meshDeck&&!feed&&!walkState(s)&&(!s.ops||s.ops.panel==='front')
 // Keep the perspective projection and the top edge of the glareshield intact.
 // The lower pixels are fully covered by the opaque front panel.
 if(desk){
   const h=Math.floor(innerHeight*(innerWidth<=740?.425:.49))
   renderer.setScissor(0,h,innerWidth,innerHeight-h)
   renderer.setScissorTest(true)
 }
 drawScene(scene,cam,!desk&&quality>1&&(view===5||feed||walkState(s)||s.agl<120))
 if(desk){
   renderer.setScissorTest(false)
   renderDesk(renderer,s,night)
 }
 if(feed){
   const el=renderer.domElement,c=feed.getContext('2d')
   const ratio=Math.min(el.width/feed.width,el.height/feed.height)
   c.drawImage(el,(el.width-feed.width*ratio)/2,(el.height-feed.height*ratio)/2,feed.width*ratio,feed.height*ratio,0,0,feed.width,feed.height)
 }
 drawWorld(s,cam,view,showLines()&&!feed)
}
let last=0,acc=0,draw=0,stamp=""
function loop(now){
 if(loading||!s){last=now;requestAnimationFrame(loop);return}
 const dt=Math.min(.12,(now-last)/1000);last=now
 // Adjust resolution only after sustained pressure. Keep CSS instruments sharp.
 if(adaptive&&!paused&&!coach.hold&&dt>0&&dt<.115){
   budgetMs+=dt*1000
   if(++samples>=60){
     const mean=budgetMs/samples,ceiling=Math.min(quality,devicePixelRatio)
     const next=mean>36?Math.max(Math.min(.8,ceiling),Math.min(pixelLimit,ceiling)-.1):
       mean<23?Math.min(ceiling,pixelLimit+.05):Math.min(ceiling,pixelLimit)
     if(Math.abs(renderer.getPixelRatio()-next)>.01){pixelLimit=next;size();stamp=''}
     samples=budgetMs=0
   }
 }
 const axis=(pos,neg)=>(keys[pos]||0)-(keys[neg]||0)
 const u={pitch:pointer.pitch||axis('ArrowDown','ArrowUp'),roll:pointer.roll||axis('ArrowRight','ArrowLeft'),yaw:axis('KeyD','KeyA')}
 if(s.end&&!visible()){silence();finish()}
 if(!paused){
   if((!s.ops||(!s.ops.com&&['taxi','line','inbound','flight'].includes(s.ops.phase)&&!s.lnav))&&(keys.KeyW||keys.KeyS)&&(!coach.hold||coach.expected==='plus')){s.at=false;s.throttle=clamp(s.throttle+axis('KeyW','KeyS')*38*dt,0,100)}
   s.rotating=u.pitch>0
   coach.update(s,view)
   if(unlocked&&!s.end&&(!coach.hold||s.touch))radio(s)
   if(coach.hold)actuate(s,dt)
   actual=effectiveRate(s,rate,u)
   if(cabinSpeaking()||(s.mode==='takeoff'&&!s.touch&&s.spd>60&&(s.ground||s.agl<100)))actual=1
   if(s.ops&&(s.ops.spokenUntil>now||walkState(s)))actual=1
   if(!coach.hold&&!response(s)&&!cabinDue(s)&&!s.wx?.warn){
     acc+=dt*actual
     while(acc>=1/60){
       const step=s.mode==='ocean'&&actual>4?Math.min(.2,acc):1/60
       atmos(s,step)
       if(s.ops&&groundStep(s,step,u)){acc-=step;if(response(s)){acc=0;break}continue}
       if(s.nav?.tour)guideTour(s);else direct(s)
       if(response(s)||s.wx?.warn){if(response(s))s.ops.promptTime=performance.now()+4200;acc=0;break}
       patchRoute()
       if(s.nav&&s.mode==='land'&&row[0]!==s.nav.row[0])changeRegion(s.nav.row)
       if(loading){acc=0;break}
       tick(s,step,pilot(s,u),s.mode==='ocean'?routeFloor:w.height);acc-=step;takeoffCalls(s)
       if(cabinDue(s)){acc=0;break}
       if(w.bounds(s.x,s.z)<380&&!s.nav)s.end='已抵達本區地圖邊界'
       if(charterArrival(s)){rate=1;stations.draw();notify('抵達地面 · 等候覆誦，按提示滑行至 '+s.ops.b.stand);acc=0;break}
       if(s.end){warnings(s,w);if(s.touch)radio(s);finish();break}
       if(coach.training)coach.update(s,view)
       if(coach.hold){acc=0;break}
     }
   }
 }
 crew(s,view,paused)
 if(gain){
   gain.gain.setTargetAtTime(sound&&!paused?.026+s.n1*.00057:0,audio.currentTime,.15)
   osc.frequency.setTargetAtTime(36+s.n1*.62,audio.currentTime,.18)
 }
 if(now-draw>45){
   instruments(s,w,view===1);if(view===1){renderPanel(s);mirror(s)}
   hudButtons();navReadout(s,actual)
   stations.draw();guidance(s);updateCabin(s);if(!paused)s.processCalls();if(!paused&&!coach.hold)warnings(s,w)
   $('#guide').hidden=false
   if(s.nav&&$('#coach h2').textContent!==(s.lnav?'自動導航 · '+s.nav.phase:'手動接管')){
     $('#coach h2').textContent=s.lnav?'自動導航 · '+s.nav.phase:'手動接管'
     $('#coach p').textContent=s.lnav?'按 N 查看航點，設定可加快巡航。方向鍵可接手。':'按 N，再選恢復導航。'
     $('#guide').textContent='航線與導航'
   };draw=now
   const msg=now<until?notice:s.stall?'失速警告 · 按 ↑ 降低機頭，W 加油門':s.agl<150&&!s.ground&&s.mode==='tour'?'接近地面 · ↓ 抬頭':w.bounds(s.x,s.z)<2600?'接近地圖邊界 · 請轉彎':s.spd>350?'空速過高 · S 減油門':''
   if($('#alert').textContent!==msg)$('#alert').textContent=msg
 }
 updateSights(s,view,now,$("#backupPanel")?.open||visible()||walkState(s)||s.ops&&s.ops.panel!=="front"||!$("#systemScreen").hidden||!!document.querySelector(".expanded"))
 if(loading){requestAnimationFrame(loop);return}
 const key=[row[0],s.idx,s.time,s.ops?.panel,s.startHour,s.wx?.id,s.ops?.right,s.ops?.sw.light,s.ops?.sw.wiper,showLines(),s.mode,s.gearPos,s.flapPos,s.spoilPos,s.meshDeck,s.focusSight,s.trackingSight,view,zoom,tilt,yaw,dusk,innerWidth,innerHeight,quality,w.group.userData.version,w.texture.image?.width].join()
 if(key!==stamp){render(now);stamp=key}
 requestAnimationFrame(loop)
}
initCabin(()=>s)
initWalk(()=>s)
const stations=initStations(()=>s,openDispatch,notify,camera,touch)
initSystems(()=>s,notify,(roll,pitch)=>{pointer.roll=roll;pointer.pitch=pitch},command)
const updateSights=sightseeing(detail=>{
 if(!['giza','rio','liberty'].includes(row[0]))return
 if(row[0]==='giza')s.focusSight='sphinx'
 camera(5)
 if(detail){
   const [scale,heading,pitch]={
     giza:[.24,-.18,.39],rio:[.22,-.18,.31],liberty:[.22,-.29,.24]
   }[row[0]]
   zoom=scale;yaw=heading;tilt=pitch
 }
 stamp=''
})
window.addEventListener('alien-air-mesh',()=>{stamp=''})
load();requestAnimationFrame(loop)
