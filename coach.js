import {FT,heading,diff} from './physics.js'
import {$,icon} from './instruments.js'
let step=0,last='',course=0
export let expected=''
export let hold=true,training=true
export function resetCoach(s){
 step=0;last='';expected='';hold=true;training=true;course=(s.course+10)%360
 $('#coach').hidden=false;$('#restore').hidden=true
}
export function leave(){
 training=false;hold=false;last='';expected=''
 document.querySelectorAll('.hint').forEach(b=>b.classList.remove('hint'))
}
export function start(){if(!step)step=1;else leave()}
export function update(s,view){
 let title,tip,target,wait=false,done=false,count
 if(!training){
   title=s.stall?'立即降低機頭':s.ground?'跑道操作':'自由操控'
   tip=s.stall?'按住 ↑ 降低迎角，按 W 增加推力。':s.ground?'B 切換煞車，W 推進油門。到 '+s.vr+' kt 後按住 ↓ 抬頭。':'按住 ↓ 抬頭、↑ 低頭、← → 轉彎。點下方儀器即可調整，按 H 查詢。'
 }else if(!step){
   wait=true
   if(s.mode==='tour'){
     title='第一次飛行，從這裡開始'
     tip='先學會穩定飛行，再試著轉彎。我會標亮每一步要操作的儀器。'
   }else if(s.mode==='takeoff'){
     title=s.fieldName+' '+s.designation+' · 起飛練習';tip='從停妥到爬升，我會在關鍵時刻暫停，等你操作。'
   }else{
     title=s.fieldName+' '+s.designation+' · 進場練習';tip='練習自動進場與落地煞停。襟翼與起落架已設定完成。'
   }
 }else if(s.mode==='tour'){
   count=4
   if(step>1&&step<=4&&!s.ap)step=1
   if(step===1){
     title='開啟自動駕駛';tip='按下亮起的「自駕 AP / CMD」。它會幫你維持航向與高度。';target='ap';wait=true;done=s.ap
   }else if(step===2){
     title='切換至駕駛艙';tip='點上方的「駕駛艙」，看看機師如何調整航向。';target='v1';wait=true;done=view===1
   }else if(step===3){
     title='向右轉 10 度';tip='HDG 是目標航向。按右側 ＋，調到 '+heading(course)+'°。';target=diff(course-s.course)>0?'hdgUp':'hdgDown';wait=true;done=s.course===course
   }else if(step===4){
     title='觀察飛機轉彎';tip='中央導航顯示器會跟著轉動。等航向到 '+heading(course)+'°，機翼就會逐漸回正。';done=Math.abs(diff(s.hdg-course))<1.3&&Math.abs(s.bank)<3
   }
 }else if(s.mode==='takeoff'){
   count=7
   if(step===1){title='放下起飛襟翼';tip='點下方「襟翼」切到 1，增加低速升力。';target='flap';wait=true;done=s.flapPos===1}
   if(step===2){title='推高油門';tip='按住 W 或點「油門 ＋」加到 100%。先保持煞車。';target='plus';wait=true;done=s.throttle>99}
   if(step===3){title='鬆開煞車';tip='按 B 或點「煞車」，開始沿跑道加速。';target='brake';wait=true;done=!s.brake}
   if(step===4){
     title=s.spd>=s.vr?'現在抬起機頭':'等待抬輪速度'
     tip=s.spd>=s.vr?'按住 ↓ 或下方「抬頭」直到離地。':'看空速增加到 '+s.vr+' kt。先保持直行，達速時我會暫停。'
     if(s.spd>=s.vr){target='rotate';wait=!s.rotating}
     done=!s.ground
   }
   if(step===5){title='接手爬升';tip='放開抬頭鍵，點「自駕 AP / CMD」，讓飛機爬升到 '+s.alt.toLocaleString()+' 呎。';target='ap';wait=true;done=s.ap}
   if(step===6){title='收起起落架';tip='按 G 或點「起落架」切換為 UP，減少阻力。';target='gear';wait=true;done=s.gearPos===0}
   if(step===7){title='收回襟翼';tip='按 Shift + F 退一格，或點「襟翼」收回至 0。';target='flap';wait=true;done=s.flapPos===0}
 }else{
   count=4
   if(step===2&&!s.ground&&!s.app)step=1
   if(step===1){title='啟動進場模式';tip='按下「進場 APP」，系統會自動追蹤跑道中心線及 3° 下滑道。';target='app';wait=true;done=s.app}
   if(step===2){title='觀察下滑道';tip='留意高度及下降率。接地後會自動暫停，再練習減速。';done=s.ground}
   if(step===3){title='展開擾流板';tip='點「擾流板」或按 X，降低機翼升力。';target='spoiler';wait=true;done=s.spoiler}
   if(step===4){title='煞車停穩';tip='按 B 或點「煞車」，等待空速降至零。';target='brake';wait=true;done=s.brake}
 }
 if(wait&&((target==='flap'&&s.flapPos!==s.flap)||(target==='gear'&&+s.gear!==s.gearPos))){
   tip=(target==='flap'?'襟翼移動中':'起落架收放中')+'，請等到指示穩定。';target='moving'
 }
 if(done){step++;return update(s,view)}
 if(step>count&&training){
   title=s.mode==='land'?'等待停穩':'完成練習！'
   tip=s.mode==='takeoff'?'已離地並設定爬升。觀察高度接近 '+s.alt.toLocaleString()+' 呎，或選擇下一堂課。':s.mode==='land'?'請保持煞車。':'你已經會用 AP 和 HDG 轉彎。可以自由操作，或選擇起飛課程。'
 }
 expected=target||''
 hold=wait
 const stamp=[title,tip,target,step,view,training].join()
 if(last===stamp)return
 last=stamp
 document.querySelectorAll('.hint').forEach(b=>b.classList.remove('hint'))
 if(target){
   const el=document.querySelector('[data-cmd="'+target+'"]')
   el?.classList.add('hint')
 }
 $('#coach h2').textContent=title;$('#coach p').textContent=tip
 $('#coach small').textContent=training&&step&&step<=count?step+' / '+count:training?'新手教學':'操控提示'
 $('#guide').className='primary'
 $('#guide').innerHTML=!training?'重新學習':step?(step>count?'自由飛行':'跳過教學'):'開始飛行 '+icon('arrow')
}
