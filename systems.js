import {setAlert} from './alert-keys.js'
import {weather,setWeather,chooseDiversion} from './weather.js'
import {solar} from './lighting.js'
import {response,confirmPM} from './pm.js'
import {radioOn,silence} from './radio.js'
import {radar} from './overlay.js'
import {D,clamp} from './physics.js'
import {touch} from './crew.js'
import {$} from './instruments.js'
let lines=true,alarms=true
export const showLines=()=>lines
export function timeInput(s,value){
 const [h,m]=value.split(':').map(Number)
 s.clockLon=s.lon;s.startHour=h+m/60-s.time/3600
}
export function options(s,close){
 $('#content').insertAdjacentHTML('afterbegin','<div class="picker"><label>當地日照　<input type="time" id="sunTime" value="'+solar(s).label+'"></label><select id="weatherPick">'+weather.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select><button id="warnSound">機上警示音 '+(alarms?'開':'關')+'</button><button id="testTone">試聽警報</button></div>')
 $('#sunTime').onchange=e=>{if(e.target.value)timeInput(s,e.target.value)}
 $('#weatherPick').value=s.wx?.id??0
 $('#weatherPick').onchange=e=>setWeather(s,Number(e.target.value))
 $('#weatherPick').disabled=!!s.ops
 $('#weatherPick').title='完整航班請在派遣頁選擇天氣'
 $('#warnSound').onclick=e=>{alarms=!alarms;e.target.textContent='機上警示音 '+(alarms?'開':'關')}
 $('#testTone').onclick=()=>tone('pull')
}
export function initSystems(get,notify,stick,command){
 $('#scene').insertAdjacentHTML('afterend','<canvas id="hudfx"></canvas>')
 $('#game').insertAdjacentHTML('beforeend','<div id="env"><button id="lineSwitch" title="引導線 L">引導線 ON</button><span></span></div><button id="answer"></button><div id="wxAlert"></div><div id="wxScope" hidden><canvas width="260" height="260"></canvas><b></b></div><div id="caution"></div>')
 $('#panel').insertAdjacentHTML('beforeend','<div id="manual"><div id="stick"><i></i></div><label id="powerLabel">THR<input id="thrustLever" type="range" min="0" max="100" value="0"></label><button id="flapLever">FLAP<i></i></button><button id="gearLever">GEAR<i></i></button></div>')
 $('#stick').onpointerdown=e=>{
   const b=e.currentTarget;b.setPointerCapture(e.pointerId)
   b.onpointermove=f=>{const r=b.getBoundingClientRect();stick(clamp((f.clientX-r.left)/r.width*2-1,-1,1),clamp((f.clientY-r.top)/r.height*2-1,-1,1))}
   b.onpointermove(e)
 }
 $('#stick').onlostpointercapture=e=>{e.currentTarget.onpointermove=null;stick(0,0)}
 $('#thrustLever').oninput=e=>{
   const s=get()
   if(s.lnav||s.ops&&s.ground&&!['taxi','line','inbound','flight'].includes(s.ops.phase))notify('目前推力受管制')
   else{s.at=false;s.throttle=+e.target.value}
 }
 $('#flapLever').onclick=()=>command('flap');$('#gearLever').onclick=()=>command('gear')
 $('#panel').addEventListener('pointerdown',e=>{if(get().ops&&e.target.closest('button,.dial,i,input'))touch(e.target)})
 $('#lineSwitch').onclick=e=>{lines=!lines;e.currentTarget.textContent='引導線 '+(lines?'ON':'OFF')}
 $('#answer').onclick=()=>{
   const s=get()
   if(!response(s))return
   silence();confirmPM(s,radioOn());$('#answer').hidden=true
 }
 $('#wxAlert').onclick=e=>{const k=e.target.dataset.choice;if(k){chooseDiversion(get(),k);$('#wxAlert').hidden=true}}
}
export function guidance(s){
 const o=s.ops,w=s.wx
 const clock=solar(s)
 $('#env span').textContent=clock.label+'　'+(w?.name||'晴朗')
 const pending=response(s)
 const ready=pending&&(!o.promptTime||performance.now()>=o.promptTime||o.com)
 $('#answer').hidden=!ready
 if(ready)$('#answer').innerHTML='<b>點擊覆誦　·　'+(o.right?'正駕':'副駕')+' PM</b><br>'+pending[0]+'<br>'+pending[1]
 $('#wxAlert').hidden=!w?.warn
 if(w?.warn&&!$('#wxAlert button')){
   $('#wxAlert').innerHTML='<strong>前方'+w.name+'　·　距中心 '+Math.round(w.distance/1000)+' km</strong><p>飛行已暫停。選擇繞飛方向，或接手操縱。</p><div class="picker"><button data-choice="left">向左繞飛</button><button data-choice="right">向右繞飛</button><button data-choice="manual">手動避開</button><button data-choice="straight">維持航線體驗亂流</button></div>'
 }
 if(!w?.warn)$('#wxAlert').innerHTML=''
 const scope=$('#wxScope')
 scope.hidden=!(w?.center&&(!o||o.sw.wxr||w.warn||w.severity>0)||o?.sw.wxr)
 if(!scope.hidden){
   if(w?.center)radar(s,$('#wxScope canvas'))
   else $('#wxScope canvas').getContext('2d').clearRect(0,0,260,260)
   $('#wxScope b').textContent=w?.center?'WXR　'+Math.round(w.distance/1000)+' km':'WXR　無強回波'
 }
 $('#thrustLever').value=s.throttle
 $('#stick i').style.transform='translate('+s.stick.roll*25+'px,'+s.stick.pitch*20+'px) rotate('+s.stick.roll*32+'deg)'
 $('#gearLever i').style.top=(s.gear?62:26)+'%'
 $('#flapLever i').style.top=(26+13*s.flap)+'%'
}
let context,lastSound=0,previous,announce
export function unlockWarning(){
 if(!context)context=new AudioContext()
 if(context.state==='suspended')context.resume()
}
export const warningEnabled=()=>alarms
export function tone(kind){
 if(!context||!alarms)return
 const freq={pull:[560,760,960,1160,560,760,960,1160],stall:[980,760,980,760],sink:[535,535],gear:[740,540,740],alt:[830],bump:[250,138],impact:[110,72,55,36],config:[620,430,620],speed:[1350,900,1350,900],disconnect:[835,625,835]}[kind]
 freq.forEach((hz,i)=>{
   const osc=context.createOscillator(),g=context.createGain()
   const t=context.currentTime+i*(kind==='pull'?.085:.15)
   osc.type=kind==='alt'?'sine':'triangle';osc.frequency.value=hz
   if(kind==='pull'||kind==='impact')osc.frequency.exponentialRampToValueAtTime(hz*1.38,t+.09)
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.18)
   osc.connect(g);g.connect(context.destination);osc.start(t);osc.stop(t+.2)
 })
}
export function warnings(s,w){
 const t=performance.now(),agl=s.agl*3.28084
 if(previous!==s){previous=s;announce={agl,ap:false,ground:s.ground}}
 const approach=s.mode==='land'&&s.gearPos>.98&&s.flapPos>1.8
 let alarm=''
 if(s.end&&/碰觸|超限|未鎖定|偏離/.test(s.end))alarm='impact'
 else if(!s.ground){
   let clearance=Infinity
   if(s.mode!=='ocean')for(const sec of [3,6,10,15,21]){
     const d=s.v*sec
     clearance=Math.min(clearance,s.h+s.vs*sec-w.height(s.x+Math.sin(s.hdg*D)*d,s.z-Math.cos(s.hdg*D)*d))
   }
   if(s.stall)alarm='stall'
   else if(s.spd>355||s.v>298)alarm='speed'
   else if(s.vs< -3&&agl<850&&s.gearPos<.98)alarm='gear'
   else if(clearance<20&&!(approach&&s.vs> -6)&&s.agl>10&&(s.vs<0||clearance<s.agl-8))alarm='pull'
   else if(agl<1900&&s.vs< -8)alarm='sink'
   else if(s.wx?.severity>.16)alarm='bump'
   else if(announce.ap&&!s.ap)alarm='disconnect'
   else if(s.vs<0){
     const h=[2500,1000,500,400,300,200,100,50,40,30,20,10].find(h=>announce.agl>h&&agl<=h)
     if(h){alarm='alt';announce.h=h}
   }
 }else if(!s.touch&&s.spd>50&&s.flapPos<.5)alarm='config'
 setAlert(s,alarm)
 const msg={impact:'IMPACT · 碰撞 / 超限',pull:'TERRAIN · PULL UP　地形接近',sink:'SINK RATE　下降率過大',stall:'STALL　失速',gear:'GEAR　起落架未放妥',speed:'OVERSPEED　超速',config:'TAKEOFF CONFIG　起飛構型',bump:'TURBULENCE　強烈亂流',disconnect:'AP OFF　自動駕駛解除',alt:announce.h+' FT　無線電高度'}[alarm]
 if(alarm&&(alarm!==announce.last||t-lastSound>1750)){
   tone(alarm);lastSound=t;$('#caution').textContent=msg
   if(alarms&&window.speechSynthesis&&(!s.ops?.com&&!response(s))&&!speechSynthesis.speaking&&['alt','pull','sink','stall','gear'].includes(alarm)){
     const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
     if(voice){const utter=new SpeechSynthesisUtterance(({alt:String(announce.h),pull:'Terrain. Pull up.',sink:'Sink rate.',stall:'Stall.',gear:'Landing gear.'})[alarm]);utter.voice=voice;utter.rate=1.23;speechSynthesis.speak(utter)}
   }
 }else if(!alarm&&t-lastSound>1300)$('#caution').textContent=''
 Object.assign(announce,{agl,ap:s.ap,last:alarm})
}
