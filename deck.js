import {front,readout} from './flightdesk.js'
import {fitPanel,updatePanel} from './efis.js'
import {initSynoptic} from './synoptic.js'
import {widePanel} from './widepanel.js'
import a350 from './assets/deck350.jpg'
import a321 from './assets/deck321.jpg'
import b737 from './assets/deck737.jpg'
import b787 from './assets/deck787.jpg'
let custom777
import b747 from './assets/deck747.jpg'
import a380 from './assets/deck380.jpg'
import {$} from './instruments.js'
// Screen coordinates measured against 480 px reference widths.
const decks={
 350:[a350,'A350-900 全動模擬艙',361,145,82,259,[[155,176,27,32],[182,176,24,32],[220,175,49,34],[285,176,24,32],[309,176,24,32]],'0,175 90,156 184,156 198,146 292,146 310,156 397,156 480,175'],
 321:[a321,'A320 系列座艙',315,4,17,450,[[65,65,45,44],[121,65,47,44],[224,60,47,46],[321,65,46,44],[376,65,46,44]],'0,34 145,7 248,4 340,7 480,31'],
 737:[b737,'737 MAX 系列座艙',360,109,95,355,[[128,154,62,44],[198,150,63,46],[290,146,32,46],[322,146,34,46],[366,140,67,46]],'0,177 106,140 188,123 310,112 390,111 480,119'],
 787:[b787,'787-8 座艙',320,109,114,260,[[155,147,36,31],[196,147,41,30],[254,147,39,31],[298,147,18,31],[316,147,18,31]],'0,200 135,139 190,119 218,119 218,109 274,109 274,119 308,119 352,137 480,202'],
 777:[null,'777-9 四前屏模擬面板',180,0,0,480,[[13,33,92,74],[115,33,92,74],[188,115,104,76],[273,33,92,74],[375,33,92,74]],'0,10 28,0 452,0 480,10'],
 747:[b747,'747-400 座艙',319,14,24,432,[[102,70,41,44],[150,70,43,44],[221,70,44,45],[297,70,44,44],[348,70,42,44]],'0,63 47,27 135,22 135,15 352,15 353,22 434,26 480,65'],
 380:[a380,'A380 座艙',320,27,3,474,[[86,77,42,53],[132,77,43,53],[221,77,42,53],[308,77,43,53],[353,77,40,46]],'0,54 113,45 152,30 256,27 330,30 373,45 480,54']
}
const ids=[350,321,350,737,737,787,777,747,380]
export const deckName=i=>decks[ids[i]][1]
export function setDeck(s){
 const id=ids[s.idx], [photo,name,height,y0,x0,width,screens,edge]=decks[id]
 initSynoptic(s)
 const panel=$('#panel')
 let stage=$('#flightdeck')
 if(!stage){
   stage=document.createElement('div');stage.id='flightdeck'
   stage.innerHTML='<img id="deckPhoto"><div id="duplicates"><canvas width="540" height="420"></canvas><canvas width="540" height="420"></canvas></div>'
   panel.prepend(stage);stage.append($('#screens'))
   $('#frame').insertAdjacentHTML('afterend','<button id="modelPlate"></button>')
   $('#modelPlate').onclick=()=>$('#fleet').click()
 }
 $('#modelPlate').innerHTML=s.model+'　⌄<small>'+name+'</small>'
 panel.dataset.family=String(id)
 panel.classList.toggle('boeing',s.model.startsWith('Boeing'))
 const fy=({350:.89,321:.87,737:.96,787:.91,777:1.01,747:.91,380:.99})[id]
 const center=height-y0
 Object.assign(stage.style,{width:480/width*100+'%',left:-x0/width*100+'%',height:height/(width*.36)*100*fy+'%',top:-y0/(width*.36)*100*fy+'%'})
 const img=$('#deckPhoto')
 img.dataset.url=photo||'';img.alt=name;img.getFallback=()=>custom777??=widePanel()
 if(!$('#standbyAI')){
   stage.insertAdjacentHTML('beforeend','<canvas width="160" height="150" id="standbyAI"></canvas><button title="起落架 G" aria-label="切換起落架" id="frontGear"></button>')
 }
 fitPanel(s,id,panel)
 document.querySelector('.expanded')?.classList.remove('expanded')
 img.style.clipPath='polygon('+edge.split(' ').map(p=>{const [x,y]=p.split(',');return x/480*100+'% '+y/height*100+'%'}).join(',')+',100% 100%,0% 100%)'
 const actual=[...document.querySelectorAll('.display'),...document.querySelectorAll('#duplicates canvas')]
 actual.forEach((el,i)=>{
   const [x,y,w,h]=screens[i]
   Object.assign(el.style,{left:x/4.8+'%',top:y/height*100+'%',width:w/4.8+'%',height:h/height*100+'%'})
   el.onclick=()=>{
     if(el.classList.contains('expanded'))el.classList.remove('expanded')
     else{document.querySelector('.expanded')?.classList.remove('expanded');el.classList.add('expanded')}
   }
   el.title='點一下放大或還原儀表'
 })
 front(s)
 $('#panel [data-cmd="at"]').textContent=panel.classList.contains('boeing')?'A/T':'A/THR'
 $('#panel [data-cmd="ap"]').textContent=panel.classList.contains('boeing')?'CMD':'AP 1'
}
export function mirror(s){
 updatePanel(s);readout(s)
 if(s.meshDeck&&Object.keys(s.rightDisplay).length)return
 document.querySelectorAll('#duplicates canvas').forEach((c,i)=>c.getContext('2d').drawImage($(i?'#pfd':'#nd'),0,0))
}
