import {gearStations} from './performance.js'
import * as T from 'three'
import {clamp} from './physics.js'
// Locations relative to the parked aircraft. Camera height and targets are above apron level.
function stations(s){
 const L=s.length,r=s.width/2,B=s.span*.5
 const {nose,track,main,engines}=gearStations(s)
 const list=[['機鼻與雷達罩','查看外殼、探頭及風擋有無破損。',[-6,-L*.54-4],[0,r*2,-L*.453]],
 ['前起落架','檢查輪胎、輪軸、支柱與拖桿接點。',[-4,L*nose-3],[0,r*.75,L*nose]]]
 for(const side of [-1,1]){
   const word=side===-1?'左':'右'
   const stops=[]
   for(const [i,f] of engines.entries()){
     const x=side*f*B,z=(i?.073:-.061)*L
     stops.push([word+'側發動機 '+(side<0?(s.idx>=7?2-i:1):(s.idx>=7?3+i:2)),'查看進氣道、扇葉與整流罩，確認無異物。',[x+side*2,z-r*3.9],[x,r,z-r]])
   }
   stops.push([word+'翼尖及航行燈','沿翼面檢查前緣、翼尖及燈罩。',[side*(B+6),L*.105],[B*.9*side,r*2.9,L*.2]],
     [word+'翼襟翼及副翼','由後方檢查襟翼導軌、鉸鏈及舵面。',[side*.64*B,L*.39],[side*.55*B,r*2.15,L*.13]],
     [word+'主起落架','查看輪胎、煞車、液壓管路附近是否有異常。',[side*(2*r+3),L*.17],[side*track/2,r*.66,L*main]])
   list.push(...(side<0?stops:stops.reverse()))
   if(side<0)list.push(['尾翼及後機身','檢查水平尾翼、垂直尾翼及尾錐。',[-9,L*.67],[0,L*.144,L*.37]])
 }
 list.push(['機身與艙門','確認貨艙門區域與機身表面無異常，返回駕駛艙。',[r+7,-L*.24],[r,2*r,-L*.33]])
 return list
}
export function walkState(s){
 const o=s.ops
 if(!o)return
 if(o.pin)return ['地勤展示轉向旁通銷','確認地勤手上的金屬插銷、紅色飄帶與揮手信號。確認拖車及人員已退到一旁。']
 if(o.read&&!o.checked){
   o.list??=stations(s)
   return o.list[o.checkIndex]
 }
}
export function inspect(s,action){
 const o=s.ops
 if(o.pin){
   if(o.elapsed<4)return
   o.pin=false;o.panel='console';return
 }
 if(action==='back'){o.checkIndex=Math.max(0,o.checkIndex-1)}
 else if(o.checkIndex+1===o.list.length){o.checked=true;o.panel='roof'}
 else o.checkIndex++
 o.look=0
}
let box,previous='',at,target,lastTime
export function initWalk(get){
 box=document.createElement('div');box.id='walk';box.hidden=true
 document.querySelector('#game').append(box)
 box.onclick=e=>{
   const k=e.target.dataset.check
   if(!k)return
   const s=get(),o=s.ops
   if(k==='left'||k==='right')o.look=clamp((o.look||0)+(k==='left'?-.22:.22),-1,1)
   else inspect(s,k)
 }
}
export function renderWalk(s,cam,jet){
 const o=s.ops,entry=walkState(s)
 box.hidden=!entry
 document.querySelector('#game').classList.toggle('walking',!!entry)
 if(!entry){previous='';at=null;return}
 const [title,tip,where,goal]=entry
 const enabled=!o.pin||o.elapsed>=4
 const key=title+enabled
 if(key!==previous){
   previous=key
   box.innerHTML='<div><small>'+(o.pin?'GROUND　/　後推完成':'機外巡檢　'+(o.checkIndex+1)+' / '+o.list.length)+'</small><h2>'+title+'</h2><p>'+tip+'</p></div><div class="picker">'+(o.pin?'':'<button data-check="back">上一步</button><button data-check="left">左看</button><button data-check="right">右看</button>')+'<button class="active" data-check="next" '+(enabled?'':'disabled')+'>'+(o.pin?(enabled?'確認插銷與淨空':'等待地勤展示'):(o.checkIndex===o.list.length-1?'檢查完成，回座艙':'確認正常，下一站'))+'</button></div>'
 }
 const world=p=>p.add(new T.Vector3(0,-s.width*.99,0)).applyQuaternion(jet.quaternion).add(jet.position)
 const z=-s.length*.38
 const p=world(o.pin?new T.Vector3(-s.width*.57,s.width*1.18,z-1.2):new T.Vector3(where[0],1.73,where[1]))
 const q=world(o.pin?new T.Vector3(-8,1.22,z-10):new T.Vector3(...goal))
 const now=performance.now(),dt=Math.min(.15,(now-(lastTime??now))*.001)
 lastTime=now
 if(!at||o.pin){at=p;target=q}
 const travel=at.distanceTo(p)
 at.lerp(p,1-Math.exp(-dt*5));target.lerp(q,1-Math.exp(-dt*5))
 cam.position.copy(at)
 if(!o.pin)cam.position.y+=Math.min(travel,1)*.045*Math.sin(now*.012)
 cam.up.set(0,1,0);cam.lookAt(target);cam.rotateY(o.look||0)
 cam.fov=o.pin?22:68;jet.visible=true
}
