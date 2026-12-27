import {ports,top,airportByKey,charter,destinations} from './journeys.js'
import {thumbnail} from './trip-icons.js'
import {fleet} from './physics.js'
import {suitable} from './navigation.js'
export function tripMenu(s,show,button,actions,a='cai',b='dxb'){
 const from=airportByKey(a),to=airportByKey(b)
 const n=charter(a,b),ok=suitable(-1,s.idx,n)
 const trigger={...actions}
 const hub=(key,i)=>{
   const row=airportByKey(key)
   trigger['port-'+key]=()=>tripMenu(s,show,button,actions,key,key===b?a:b)
   return button('port-'+key,'<small>'+String(i+1).padStart(2,'0')+'　'+key.toUpperCase()+'</small>'+row[1],key===a?'active':'')
 }
 const selection=(id,k)=>'<select id="'+id+'">'+ports.map(r=>'<option value="'+r[0]+'" '+(r[0]===k?'selected':'')+'>'+r[0].toUpperCase()+'　'+r[1]+' · '+r[3]+'</option>').join('')+'</select>'
 const practice=(key,mode)=>()=>actions.practice(airportByKey(key),mode)
 trigger.departure=practice(a,'takeoff');trigger.arrival=practice(b,'land')
 trigger.reverse=()=>tripMenu(s,show,button,actions,b,a)
 trigger.charter=()=>actions.run(a,b)
 show('全球樞紐與自由航線','<small>ACI 2025 年旅客量前十名　·　點選出發地</small><div class="majorPorts">'+top.map(hub).join('')+'</div>'+
 '<div class="journey"><label>出發機場'+selection('travelFrom',a)+'</label>'+button('reverse','⇄','')+'<label>抵達機場'+selection('travelTo',b)+'</label></div>'+
 '<p>'+fleet[s.idx][0]+'　·　'+Math.round(n.total/1000).toLocaleString()+' km　·　FL'+n.cruise/100+'</p><p>'+(ok?'從跑道開始，自動起飛、巡航及降落。落地後點擊覆誦，依引導滑行至機位、關車並開艙。':'超出此機型的遊戲航程。請改選較近的機場。')+'</p><div class="picker">'+(ok?button('charter','開始航線'):'')+button('departure','練習起飛','')+button('arrival','練習進場','')+button('tours','景點飛越','')+button('regular','完整航班','')+'</div><p>依選擇載入地景。跑道取自公開資料，部分航廈未收錄。S1 為模擬機位，SIM 為模擬聯絡道。自由航線為遊戲規劃，不代表定期航班。</p>',trigger)
 document.getElementById('travelFrom').onchange=e=>tripMenu(s,show,button,actions,e.target.value,e.target.value===b?a:b)
 document.getElementById('travelTo').onchange=e=>tripMenu(s,show,button,actions,e.target.value===a?b:a,e.target.value)
}
export function tourMenu(s,show,button,actions){
 const map={...actions}
 const buttons=destinations.map((row,i)=>{
   map['tour'+i]=()=>actions.fly(row)
   return button('tour'+i,thumbnail(row[0])+'<small>'+row[2]+'　·　'+row[1]+'</small>'+row[3],'')
 }).join('')
 show('景點飛越航線','<p>'+s.model+'　·　空中出發約 7.9 km，約一分鐘。預設自動飛行，按 6 俯瞰，按 L 開關航線。方向鍵可接手，按 N 恢復。</p><div class="tourList">'+buttons+'</div><div class="picker">'+button('ports','全球樞紐')+button('regular','完整航班','')+'</div>',map)
}
