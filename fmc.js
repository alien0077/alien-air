import {leg} from './navigation.js'
import {groundSpeed,heading,FT} from './physics.js'
import {remaining} from './nav-ui.js'
import {speeds} from './calls.js'

const key=(k,t,c='')=>'<button type="button" class="'+c+'" data-op="'+k+'">'+t+'</button>'
const miles=n=>(n/1852).toFixed(n<185200?1:0)
const field=(a,b)=>'<span><small>'+a+'</small><b>'+b+'</b></span>'
const names=['INIT','LEGS','PROG','PERF']
export function computer(o){
 const family=o.b.idx<3||o.b.idx===8?'MCDU':'FMC'
 const page=o.page||0
 const title=family+'　'+names[page]+'　'+(o.exec?'ACT':'MOD')
 const entry='<div class="entries">'+o.b.entries.map(([label,cn],i)=>key('entry'+i,'<small>'+label+' · '+cn+'</small><b>'+(o.values[i]||'□□□□')+'</b>',i===o.selected?'chosen':'')).join('')+'</div><div id="scratch"></div>'
 const body=page?'<div id="fmcLive"></div>':entry
 const row=names.map((k,i)=>key('page'+i,k,page===i?'current':'')).join('')
 const pad=[...'1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ','CLR','DEL','ENT','EXEC'].map(k=>key(k==='EXEC'?'exec':'key'+k,k,k.length>1?'function':'')).join('')
 return '<div class="computer"><div class="crt"><div class="fmcHdr">'+title+'</div>'+body+'</div><div class="keyboard"><div class="pages">'+row+'</div><div class="keys">'+pad+'</div></div></div>'
}
function legs(s){
 const n=s.nav,o=s.ops,count=Math.ceil(n.points.length/5)
 const page=Math.max(0,Math.min(count-1,o.legPage??Math.floor(n.next/5)))
 const slot=n.points.slice(page*5,page*5+5).map((to,index)=>{
   const i=index+page*5,current=i===n.next
   const from=current&&o.phase==='flight'?s:i?n.points[i-1]:n.origin
   const {distance,bearing}=leg(from,to)
   return '<div class="'+(current?'direct':i<n.next?'passed':'')+'"><b>'+(current?'▶ ':'')+to.name+'</b><span>'+heading(bearing)+'°</span><span>'+miles(distance)+'</span></div>'
 }).join('')
 return '<small>航點　　　 航向　　 距離 NM</small><div class="legRows">'+slot+'</div><div class="pager">'+key('prevLeg','◀')+key('activeLeg','目前 '+(page+1)+'/'+count)+key('nextLeg','▶')+'</div>'
}
function progress(s){
 const n=s.nav,touch=!!s.touch,ground=s.ground
 const left=touch?0:n.left
 const gs=groundSpeed(s)
 return field('TO　下一航點',touch?s.ops.b.stand:n.points[n.next].name)+field('DEST　目的地',n.dest.name)+
  field('DTG　剩餘航程',miles(left)+' NM')+field('ETE　估計飛行時間',touch?'0h 00m':remaining(n,s.h))+
  field('GS　地速',Math.round(gs)+' KT')+field('ALT　海拔',Math.round(s.h*FT)+' FT')+
  field('FOB　機上燃油',Math.round(s.fuel)+' KG')+field('GW　目前總重',Math.round(s.m)+' KG')+
  field('LAT　緯度',s.lat.toFixed(4))+field('LON　經度',s.lon.toFixed(4))+
  '<small>'+(ground?'GROUND':s.lnav?'LNAV / VNAV':'MANUAL')+'　'+n.phase+'</small>'
}
function performanceData(s){
 const b=s.ops.b,[v1,vr,v2]=speeds(b.vr,b.wx)
 return field('ZFW　零油重',b.zfw+' KG')+field('TOW　起飛重量',b.weight+' KG')+field('BLOCK　計畫燃油',b.fuel+' KG')+field('CRZ　巡航高度','FL'+b.entries[4][2])+field('RWY　起飛跑道',b.entries[3][2])+field('QNH　高度表',b.entries[8][2]+' HPA')+field('V1　決斷',v1+' KT')+field('VR　抬輪',vr+' KT')+field('V2　起飛安全',v2+' KT')+field('FLAP　起飛襟翼','1')+'<small>派遣估值　·　'+b.entries[0][2]+'</small>'
}
export function updateComputer(s){
 const el=document.getElementById('fmcLive')
 if(!el||s.ops.panel!=='fmc')return
 const page=s.ops.page
 const html=page===1?legs(s):'<div class="perf">'+(page===2?progress(s):performanceData(s))+'</div>'
 if(el.dataset.mark!==html){el.innerHTML=html;el.dataset.mark=html}
}
