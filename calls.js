import {airline} from './brand.js'
import {FT} from './physics.js'
import {weather} from './weather.js'
import {radioOn,silence} from './radio.js'
import {response} from './pm.js'
import {$} from './instruments.js'
// Training estimates for the selected mass and runway surface, not certified V speeds.
export function speeds(vr,id=0){
 return [vr-[9,10,11,13,16,13,15][id],vr,vr+11]
}
export function takeoffCalls(s){
 if(!s.takeoffLog)s.takeoffLog=[]
 const log=s.takeoffLog
 if(s.touch||s.mode!=='takeoff'||(s.ops&&s.ops.phase!=='flight'))return
 const [v1,vr,v2]=speeds(s.vr,s.wx?.id)
 for(const [when,spoken,zh] of [
   [s.n1>=83,'Thrust set','推力已建立'],
   [s.spd>=80,'Eighty knots','80 節'],
   [s.spd>=v1,'V one','V1　決斷速度'],
   [s.spd>=vr,'Rotate','VR　抬頭'],
   [s.spd>=v2,'V two','V2　起飛安全速度'],
   [!s.ground&&s.agl>5&&s.vs>0,'Positive rate','正爬升'],
   [!s.ground&&s.agl>12&&s.gearPos===0,'Gear up','起落架收妥']
 ]){
   if(!when||log.some(a=>a.spoken===spoken))continue
   const item={spoken,zh,spd:s.spd,at:s.time}
   log.push(item)
   if(s.onCall)s.onCall(item)
 }
}
function play(text,lang,rate=1.2){
 if(!window.speechSynthesis)return
 const voices=speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith(lang))
 const voice=voices.find(v=>lang==='zh'?v.lang==='zh-TW':v.name==='Karen')||voices[0]
 if(!voice)return
 const msg=new SpeechSynthesisUtterance(text)
 msg.voice=voice;msg.lang=voice.lang;msg.rate=rate
 return msg
}
export function attachCalls(s,tone,enabled){
 const queue=[]
 let available=0
 s.onCall=entry=>queue.push(entry)
 s.processCalls=()=>{
   const t=performance.now()
   if(t>=available&&queue.length){
     const entry=queue.shift()
     $('#vcall').textContent=entry.spoken.toUpperCase()+'　·　'+entry.zh
     available=t+1050
     if(enabled()){
       const msg=play(entry.spoken,'en')
       if(msg)speechSynthesis.speak(msg)
       else tone('alt')
     }
   }else if(t>available+450)$('#vcall').textContent=''
 }
}
export function cabinDue(s){
 return !!(s.ops&&s.ops.phase==='flight'&&!s.ops.announced&&s.agl>550&&!s.ground&&!response(s))
}
function script(s){
 const b=s.ops.b
 const minutes=Math.round((b.n.total/875000+.35)*60),h=Math.floor(minutes/60),m=minutes%60
 const city=b.n.row[1],wx=weather[b.wx][0]
 return '各位旅客您好，我是本班機的機長。歡迎搭乘 '+airline+' '+b.entries[0][2]+' 航班，前往'+city+'。預計飛行時間約 '+h+' 小時 '+m+' 分鐘。本次航程的天氣為'+wx+'。請保持安全帶繫妥，祝您旅途愉快。'
}
let active
export function cancelCabin(){
 if(active)window.speechSynthesis?.cancel()
 active=null
}
export function initCabin(get){
 $('#game').insertAdjacentHTML('beforeend','<div id="vcall"></div><div id="paCard" hidden><small>CAPTAIN　/　客艙廣播</small><p></p><button id="speakPA">點擊朗讀機長廣播　▶</button></div>')
 $('#speakPA').onclick=()=>{
   const s=get(),o=s.ops
   if(!o||!cabinDue(s))return
   silence()
   o.announced=true
   const msg=play(script(s),'zh',1)
   if(!msg){o.paMissing=true;return}
   active=msg
   msg.onend=msg.onerror=()=>{if(active===msg)active=null}
   speechSynthesis.speak(msg)
 }
}
export const cabinSpeaking=()=>!!active
export function updateCabin(s){
 const show=cabinDue(s)
 const box=$('#paCard')
 box.hidden=!show&&!active
 if(show||active){
   $('#paCard p').textContent=script(s)
   $('#speakPA').hidden=!show
 }
}
