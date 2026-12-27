import {groundRadio,hush,say,pronounce} from './pm.js'
// Nine dry transmissions, filtered for COM 1 and decoded locally.
import transmissions from './assets/com.mp3'
let context,recording,active,last='',until=0,enabled=true,sequence=0
export function unlock(){
 if(!context){
   context=new AudioContext()
   recording=fetch(transmissions).then(r=>r.arrayBuffer()).then(buf=>context.decodeAudioData(buf))
 }
 if(context.state==='suspended')context.resume()
}
function squelch(){
 const buf=context.createBuffer(1,Math.floor(context.sampleRate*.18),context.sampleRate)
 const arr=buf.getChannelData(0)
 for(let i=0;i<arr.length;i++)arr[i]=(Math.random()-.5)*.32*(1-i/arr.length)
 const src=context.createBufferSource(),f=context.createBiquadFilter()
 f.type='bandpass';f.frequency.value=1900
 src.buffer=buf;src.connect(f);f.connect(context.destination);src.start()
}
export function silence(){
 hush();sequence++
 if(active){active.onended=null;active.stop();active=null}
 document.querySelector('#radio').hidden=true
}
export function resetRadio(){silence();last=''}
export function radioOn(){return enabled}
export function toggleRadio(s){
 enabled=!enabled
 resetRadio()
 if(enabled){unlock();radio(s)}
}
export function radio(s,repeat=false){
 if(!enabled||!context)return
 if(groundRadio(s,repeat)||s.ops&&s.nav.phase==='爬升'&&s.agl<105)return
 const n=s.nav
 const phase=s.touch?'滑跑':n?.phase||(s.mode==='takeoff'?(s.ground?'起飛':'爬升'):s.mode==='land'?'最後進場':'自由')
 const box=document.querySelector('#radio')
 if(!repeat&&phase===last){if(performance.now()>until)box.hidden=true;return}
 last=phase
 const r=n?.row[3].split(' ')[1]||s.designation||'05L'
 const [slot,station,text]={
   起飛:[0,'Tower','跑道 '+s.designation+'，許可起飛。'],
   爬升:[n?2:1,'Departure',n?'爬升並保持高度層 '+n.cruise/100+'。':'爬升並保持 '+s.alt.toLocaleString()+' 呎。'],
   巡航:[3,'Center','雷達已識別，沿航線飛行。'],
   下降:[4,'Center','依進場航線下降，聯絡進場管制。'],
   進場:[5,'Approach','許可進場，聯絡塔台。'],
   最後進場:[6,'Tower','跑道 '+r+'，許可降落。'],
   滑跑:[7,'Tower','歡迎抵達，脫離跑道後聯絡地面管制。'],
   飛越:[8,'Center','雷達已識別，保持目前高度。'],
   飛離:[3,'Center','雷達已識別，沿航線飛行。'],
   自由:[8,'Center','雷達已識別，保持目前高度。']
 }[phase]
 silence();until=performance.now()+7500
 const token=sequence
 box.hidden=false;box.textContent='COM 1　'+station.toUpperCase()+'　·　'+text
 if(n&&slot===2&&n.cruise!==35000){say(s,'DEPARTURE','Climb flight level '+pronounce(String(n.cruise/100))+'.',text,true);return}
 if([0,6].includes(slot)){
   const name=pronounce(slot?r:s.designation)
   say(s,'TOWER','Runway '+name+', cleared '+(slot?'to land.':'for takeoff.'),text,true)
   return
 }
 if(!n&&slot===1&&s.alt!==3000){say(s,'DEPARTURE','Climb and maintain '+s.alt+' feet.',text,true);return}
 recording.then(buffer=>{
   if(token!==sequence)return
   squelch()
   const src=context.createBufferSource();src.buffer=buffer
   const gain=context.createGain();gain.gain.value=.87
   src.connect(gain);gain.connect(context.destination)
   active=src
   src.onended=()=>{if(active===src){active=null;squelch();box.dataset.audio='ended';until=performance.now()+4200}}
   src.playbackRate.value=1.12
   src.start(context.currentTime+.11,slot*6+.04,5.22)
   box.dataset.audio='playing'
 }).catch(()=>{box.textContent+='（音訊解碼失敗）'})
}
