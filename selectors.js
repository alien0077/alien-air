import {clamp} from './physics.js'
export const selectors=[
 ['qnh','BARO','高度表氣壓 hPa',1,950,1050,1013],
 ['range','RANGE','導航顯示半徑 NM',1,1,80,5],
 ['minimum','MIN','進場最低高度提示 ft',10,0,2500,200],
 ['trim','TRIM','俯仰配平 °',.5,-9,13,0],
 ['dim','PFD','主飛行顯示亮度 %',5,30,100,100],
 ['mapDim','ND','導航顯示亮度 %',5,30,100,100]
]
export function turnSelector(s,i,steps){
 const [k,,,step,min,max,reset]=selectors[i]
 if(k==='qnh')s.stdBaro=null
 s[k]=steps===0?reset:clamp((s[k]??reset)+steps*step,min,max)
}
export function placeSelectors(s,keys){
 s.knobs=selectors.map(([k,en,zh,step,min,max,reset],i)=>{
   s[k]??=reset
   const button=document.createElement('button')
   button.type='button';button.className='deskKnob'
   button.title=zh+' · 向上拖動或滾輪增加，點一下增加，Shift 點擊減少，雙擊重設'
   button.style.left=[26,46,66,414,434,454][i]/4.8+'%'
   button.setAttribute('aria-label',zh)
   button.innerHTML='<small>'+en+'</small><i></i><output></output>'
   let start=null,dragged=false
   button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);start=e.clientY;dragged=false}
   button.onpointermove=e=>{
     if(start==null)return
     const n=Math.trunc((start-e.clientY)/6)
     if(n){dragged=true;start-=n*6;turnSelector(s,i,n)}
   }
   button.onlostpointercapture=()=>{start=null}
   button.onclick=e=>{if(!dragged||!e.detail)turnSelector(s,i,e.shiftKey?-1:1)}
   button.ondblclick=()=>turnSelector(s,i,0)
   button.onwheel=e=>{e.preventDefault();turnSelector(s,i,e.deltaY<0?1:-1)}
   keys.append(button)
   const text=button.querySelector('output'),dial=button.querySelector('i')
   let last
   return ()=>{
     if(last===s[k])return
     last=s[k]
     text.textContent=last.toFixed(step<1?1:0)
     dial.style.transform='rotate('+((last-min)/(max-min)*280-140)+'deg)'
   }
 })
}
