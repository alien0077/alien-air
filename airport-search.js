import {closeScene} from './detail-tiles.js'
import {finals} from './finals.js'
import ports from './assets/thresholds.json'
import {region} from './online.js'
import {vectors} from './vectors.js'
import fields from './assets/fields.json'
import {atlas} from './atlas.js'
import {D} from './physics.js'
export async function downloadScene(x,y,signal,report,r,fine=false){
 const data=await region(x,y,signal,n=>report('地形與衛星圖　'+n+' / 18'))
 let detail
 try{detail=await vectors(x,y,r,signal,(i,n)=>report('建築、道路與機場　'+i+' / '+n))}
 catch(err){signal.throwIfAborted()}
 signal.throwIfAborted()
 const [near,approach]=fine?await closeScene(x,y,r,signal,report):[]
 const suffix=fine?' · 近景 '+(+!!near + +!!approach)+'/'+(r?2:1):''
 const message=detail?.ok?'向量圖資 '+detail.ok+'/'+detail.count+' 區塊 · '+detail.buildings.length+' 筆主要建築'+suffix:'未能載入建築與街道，僅顯示地形與衛星圖'+suffix
 data.commit=()=>{
   data.activate()
   delete finals.online
   if(approach)finals.online=approach
   if(detail?.ok||near||approach){
     const scene=detail?.ok?detail:{buildings:[],roads:[],trees:[],water:[]}
     if(near)scene.bounds=near[1]
     atlas.online=[scene,near?.[0]]
   }
   else delete atlas.online
   if(r){
     const [id,,,hdg,,len,width]=r
     fields.online=[['runway',id,width,0,[[0,0],[len*Math.sin(hdg*D),-len*Math.cos(hdg*D)]]],...(detail?.airport||[])]
   }else delete fields.online
 }
 return {data,message}
}
export function chooseAirport(show,button,start){
 const $=id=>document.getElementById(id)
 show('全球機場　／　跑道練習','<p>'+ports.length.toLocaleString()+' 座機場。可查詢 ICAO、IATA 和英文名稱。</p><div id="portForm"><label>搜尋<input id="portQuery" placeholder="RJTT、HND 或 Tokyo" autocomplete="off"></label><label>機場<select id="portList"></select></label><label>跑道<select id="stripList"></select></label></div><p id="stripDesc"></p><label><input type="checkbox" id="fine" checked> 加載機場與進場近景（最多 25 張 EOX 圖磚）</label><p>連網讀取 EOX、AWS 與 OpenFreeMap。跑道依入口座標及可用長度建模，標線和燈光為模擬。此處不含完整航班與地勤。</p><div class="picker">'+button('arrival','連網練習進場')+button('departure','連網練習起飛','')+'</div><p id="stripStatus" role="status"></p>',{arrival:()=>launch('land'),departure:()=>launch('takeoff')})
 const query=$('portQuery'),sel=$('portList'),strip=$('stripList')
 const controls=document.querySelectorAll('#portForm input,#fine,#portForm select,#content [data-id]')
 const disable=b=>controls.forEach(e=>e.disabled=b)
 const selected=()=>sel.selectedIndex<0?null:ports[+sel.value]
 const selectedStrip=()=>selected()?.[4][+strip.value]
 function describe(){
   const r=selectedStrip()
   $('stripDesc').textContent=r?'真航向 '+r[3].toFixed(1)+'°　海拔 '+r[4]+' m　入口後 '+r[5]+' × '+r[6]+' m'+(r[5]<2800?'　短跑道，請留意機型與重量。':''):'查無符合條件的機場'
   document.querySelectorAll('#content [data-id]').forEach(e=>e.disabled=!r)
 }
 function strips(){
   strip.replaceChildren(...(selected()?.[4]||[]).map(([name,,,,,length],i)=>new Option(name+'　'+length+' m',i)))
   describe()
 }
 function search(){
   const q=query.value.trim().toUpperCase(),hits=[]
   ports.forEach(([c,iata,n,country],j)=>{
     if((c+' '+iata+' '+n+' '+country).toUpperCase().includes(q))hits.push([j,c===q||iata===q?0:c.startsWith(q)?1:2])
   })
   sel.replaceChildren(...hits.sort((a,b)=>a[1]-b[1]).slice(0,100).map(([j])=>{
     const [c,iata,n,nation]=ports[j]
     return new Option(c+'　'+n+' · '+nation+(iata?' / '+iata:''),j)
   }))
   strips()
 }
 async function launch(mode){
   const p=selected(),r=selectedStrip()
   if(!r)return
   const target=$('stripStatus')
   disable(true)
   try{await start(p,r,mode,msg=>target.textContent=msg,$('fine').checked)}
   catch(e){target.textContent='目前無法載入此區域。請檢查網路或改用內建機場。';disable(false)}
 }
 query.oninput=search;sel.onchange=strips;strip.onchange=describe
 query.value='RJTT';search()
}
