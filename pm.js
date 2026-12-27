// Piloting and monitoring roles transfer as a pair. Voices use the device's speech engine.
let current='',speaker
export function hush(){
 if(speaker)window.speechSynthesis?.cancel()
 speaker=null;current=''
}
const number=n=>String(n).split('').join(' ')
export function say(s,name,en,zh,repeat){
 const box=document.querySelector('#radio')
 const crew=name==='PM'
 const label=crew?'PM · '+(s.ops.right?'正駕':'副駕'):name
 const id=name+en+label
 if(current===id&&!repeat)return
 hush();current=id
 box.hidden=false;box.textContent=label+'　'+zh
 if(!window.speechSynthesis)return
 const voices=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en')&&v.localService)
 if(!voices.length)return
 speaker=new SpeechSynthesisUtterance(en)
 speaker.voice=voices.find(v=>v.name===(crew?(s.ops.right?'Moira':'Karen'):'Samantha'))||voices[crew?0:1]||voices[0]
 speaker.rate=1.08;speaker.pitch=crew?.93:1.1
 speechSynthesis.speak(speaker)
}
const calls={
 push:['Ground, Alien Air, request pushback.','地面，請求後推。','Pushback approved.','同意後推。','Pushback approved, Alien Air.','收到，後推許可。'],
 taxi:['Ground, Alien Air, ready for taxi.','地面，準備滑行。','Taxi to holding point zero five left.','滑行至 05L 等待點。','Hold short zero five left, Alien Air.','05L 跑道外等待。'],
 takeoff:['Tower, Alien Air, ready for departure.','塔台，已準備起飛。','Runway zero five left, cleared for takeoff.','跑道 05L，許可起飛。','Cleared for takeoff, zero five left, Alien Air.','覆誦，05L 許可起飛。'],
 arrival:['Ground, Alien Air, request taxi to stand.','地面，請求滑行至機位。','Taxi to assigned stand.','滑行至指定停機位。','Taxi to stand, Alien Air.','收到，滑行至停機位。']
}
export const pronounce=r=>r.split('').map(l=>({L:'left',R:'right',C:'center',0:'zero',1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'niner'}[l]||l)).join(' ')
function groundCall(o){
 const r=o.b.entries[3][2]
 return calls[o.com].map(t=>t.replace('zero five left',pronounce(r)).replace('05L',r))
}
export function groundRadio(s,repeat){
 const o=s.ops
 if(!o)return false
 if(o.com){
   const j=o.comTime<3.6?0:!o.confirmed?2:4
   const lines=groundCall(o),dest=o.com==='arrival'?'　'+o.b.stand:''
   say(s,j===2?(o.com==='takeoff'?'TOWER':'GROUND'):'PM',lines[j].replace('Alien Air','Alien Air '+number(o.b.entries[0][2].slice(2))),lines[j+1]+dest,repeat)
   return true
 }
 if((current.startsWith('PM')&&o.phase!=='flight')||current.startsWith('GROUND')||current.startsWith('TOWER')){
   hush();document.querySelector('#radio').hidden=true
 }
 return o.phase!=='flight'||s.ground&&!s.touch
}
const air={
 爬升:['Climb flight level three five zero.','爬升至高度層 350。'],
 巡航:['Continuing as filed.','保持計畫航線。'],
 下降:['Descending as cleared.','依許可下降。'],
 進場:['Contact tower.','切換塔台。'],
 最後進場:['Cleared to land.','收到降落許可。']
}
export function response(s){
 const o=s.ops
 if(!o)return
 if(o.com&&o.comTime>=7.8&&!o.confirmed){
   const lines=groundCall(o)
   return [lines[4],lines[5],lines[3]]
 }
 if(o.phase==='flight'&&!s.touch&&(s.nav.phase!=='爬升'||s.agl>105)&&air[s.nav.phase]&&o.heard!==s.nav.phase){
   if(s.nav.phase==='爬升')return ['Climb flight level '+pronounce(String(s.nav.cruise/100))+'.','爬升至高度層 '+s.nav.cruise/100+'。','爬升　·　COM 1']
   if(s.nav.phase==='最後進場'){
     const r=s.nav.row[3].split(' ')[1]
     return ['Cleared to land runway '+pronounce(r)+'.','收到 '+r+' 降落許可。','最後進場　·　COM 1']
   }
   return [...air[s.nav.phase],s.nav.phase+'　·　COM 1']
 }
}
export function confirmPM(s,enabled){
 const o=s.ops,m=response(s)
 if(!m)return
 if(o.com)o.confirmed=true
 else{
   o.heard=s.nav.phase
   if(enabled)say(s,'PM',m[0]+' Alien Air '+number(o.b.entries[0][2].slice(2)),m[1],true)
   o.spokenUntil=performance.now()+2600
 }
}
