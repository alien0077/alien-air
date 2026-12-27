import {$} from './instruments.js'
import {clamp} from './physics.js'
const controls={
  qnh:['BARO','高度表氣壓 · 改變顯示高度，標準值 1013 hPa',1,950,1050,' hPa'],
  range:['RANGE','導航地圖顯示半徑，單位海里',1,1,80,' NM'],
  trim:['TRIM','俯仰配平 · 手動飛行時微調機頭角度',.5,-9,13,'°'],
  dim:['BRT','儀表亮度',10,30,100,'%']
}
export function setupPanel(current){
 const panel=$('#panel')
 for(const [i,k] of Object.keys(controls).entries()){
   const [name,desc,step,min,max]=controls[k]
   const el=document.createElement('section')
   el.className='aux '+(i<2?'left':'right')+(i%2?' lower':'')
   el.id=k
   el.title=desc
   el.innerHTML='<small>'+name+'</small><b></b><div><button aria-label="'+name+' 減">−</button><i></i><button aria-label="'+name+' 加">+</button></div>'
   const change=n=>{const s=current();s[k]=clamp(s[k]+n*step,min,max)}
   el.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>change(j?1:-1))
   const dial=el.querySelector('i')
   dial.onpointerdown=e=>{
     dial.setPointerCapture(e.pointerId)
     let y=e.clientY
     dial.onpointermove=f=>{const turns=Math.trunc((y-f.clientY)/7);if(turns){change(turns);y-=turns*7}}
   }
   dial.onlostpointercapture=()=>dial.onpointermove=null
   el.onwheel=e=>{e.preventDefault();change(-Math.sign(e.deltaY))}
   el.querySelector('i').ondblclick=()=>current()[k]=[1013,5,0,100][i]
   panel.append(el)
 }
}
export function renderPanel(s){
 for(const [k,[,,step,min,max,suffix]] of Object.entries(controls)){
   const el=$('#'+k)
   const v=s[k].toFixed(step<1?1:0)+suffix
   if(el.querySelector('b').textContent!==v){
     el.querySelector('b').textContent=v
     el.querySelector('i').style.transform='rotate('+((s[k]-min)/(max-min)*290-145)+'deg)'
   }
 }
 for(const id of ['pfd','nd','eng']){
   const value=id==='nd'?(s.mapDim??100):s.dim
   $('#'+id).style.filter='brightness('+value+'%)'
 }
}
