import {singlePower} from './propulsion.js'
// A shared orthographic stage aligns Blender meshes with keyboard-accessible controls.
import * as T from 'three'
import {asset} from './models.js'
import {flapStatus} from './controls.js'
const bus=s=>s.idx<3||s.idx===8
const $=q=>document.querySelector(q)
const kinds={irs:'dial',wiper:'dial',light:'dial',apu:'dial',bat:'paddle',gpu:'paddle',gen:'paddle',pump:'paddle',hyd:'paddle',bleed:'paddle',wxr:'paddle',ice:'paddle'}
export function overheadSwitch(o,k,label,cn){
 const b=bus(o.b)
 const kind=b&&!['irs','wiper','light','nav','landing','belts'].includes(k)?'push':kinds[k]||'toggle'
 const on=!!o.sw[k],state=o.timers[k]?'WAIT':on?'ON':'OFF'
 return '<button type="button" aria-pressed="'+on+'" data-op="'+k+'" class="hSwitch '+kind+(on?' enabled':'')+'" title="'+cn+' · '+label+'"><strong>'+label+'</strong><i data-mesh="'+kind+'"></i><span>'+cn+'</span><b>'+state+'</b></button>'
}
export function quadrant(s){
 const n=s.ops.eng.length
 function axis(key,label,steps,marks){
   const thrust=key==='lever'
   const tracks=Array.from({length:thrust?n:1},(_,j)=>'<i data-track="'+key+'"><em>'+(thrust?j+1:'')+'</em></i>').join('')
   if(thrust&&s.levers)return '<section class="rail split lever"><strong>'+label+' · IND</strong><div class="travel">'+s.levers.map((v,i)=>'<i data-track="engine'+i+'"><em>'+(i+1)+'</em><input aria-label="引擎 '+(i+1)+' 推力" type="range" id="engine'+i+'" min="0" max="100" step="1"></i>').join('')+'</div><output></output></section>'
   return '<label class="rail '+key+'"><strong>'+label+'</strong><div class="travel"><div class="ticks">'+marks.map(x=>'<span>'+x+'</span>').join('')+'</div>'+tracks+'<input type="range" aria-label="'+label+'" id="'+key+'" min="0" max="'+steps+'" step="1"></div><output></output></label>'
 }
 return '<div class="quadrant" data-engines="'+n+'">'+axis('speedbrake','擾流板',1,['收','放'])+
 axis('lever','推力',100,bus(s)?['TOGA','MCT','CL','IDLE']:['MAX','75','50','25','IDLE'])+
 axis('flapHandle','襟翼',3,['0','1','2','3'])+'</div>'
}
export function setAxis(s,id,value,notify){
 const o=s.ops,ground=['taxi','line','inbound'].includes(o.phase)
 if(o.com||o.pin||o.phase==='push')return notify('請等待地面作業與通話完成')
 if(id==='flapHandle'&&o.phase==='start'&&value===1)return $('#unit [data-op="flap1"]').click()
 const manual=o.phase==='flight'&&!s.lnav&&!s.touch
 if(((id!=='lever'&&!id.startsWith('engine'))||!ground)&&!manual)return notify(s.lnav?'自動導航中。按 N 再選「解除導航」即可手飛':'請依教練提示操作')
 if(id.startsWith('engine'))return singlePower(s,+id.slice(6),value)
 if(id==='lever'){s.at=false;s.throttle=value}
 if(id==='flapHandle')s.flap=value
 if(id==='speedbrake')s.spoiler=!!value
}
let renderer,camera,scene,root,plate,active,observer,frame,changed
const targets=[],pose=new Map()
function init(){
 renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
 renderer.domElement.className='mechanisms'
 renderer.domElement.setAttribute('aria-hidden','true')
 camera=new T.OrthographicCamera(0,1,0,-1,.1,2000)
 camera.position.z=800
 scene=new T.Scene();root=new T.Group()
 const key=new T.DirectionalLight(0xfff0d6,2.8),edge=new T.DirectionalLight(0xb5d6ff,1.8)
 key.position.set(-5,8,5);edge.position.set(6,-2,1)
 scene.add(root,key,edge,new T.HemisphereLight(0xdde6f1,0x958875,1.74))
 observer=new ResizeObserver(()=>{if(plate?.isConnected)layout()})
}
function layout(){
 const bounds=plate.getBoundingClientRect()
 if(!bounds.width||!bounds.height)return
 root.clear();targets.length=0
 const {width:w,height:h}=bounds
 renderer.setSize(Math.round(w),Math.round(h),false)
 camera.right=w;camera.bottom=-h;camera.updateProjectionMatrix()
 const place=(name,x,y,z,size)=>asset(root,name,x,y,z,size,2400)
 for(const el of plate.querySelectorAll('[data-mesh],[data-track]')){
   const r=el.getBoundingClientRect(),key=el.dataset.track||el.parentElement.dataset.op
   const kind=el.dataset.mesh||'axis',x=r.x-bounds.x+r.width/2,y=bounds.y-r.y-r.height/2
   const size=Math.min(42,r.width),scale=kind==='toggle'?size*.7:size
   let obj
   if(kind==='axis'){
     const name=key==='lever'||key.startsWith('engine')?bus(active)?'airbusGrip':'boeingGrip':key==='flapHandle'?'liftHandle':'speedHandle'
     obj=place(name,x,y,0,Math.min(r.width*.95,49))
     obj.rotation.x=.13
   }else if(kind==='toggle'){
     place('switchFoot',x,y,0,scale);obj=place('toggle',x,y,.19*scale,scale)
   }else if(kind==='dial'){
     obj=place('selector',x,y,0,scale);obj.rotation.x=.21
   }else{
     place('pushFrame',x,y,0,scale)
     obj=place(kind==='push'?'pushCap':'rocker',x,y,.21*scale,scale)
   }
   targets.push({obj,key,kind,y,size:scale,span:r.height-42})
 }
 requestDraw()
}
function requestDraw(){
 changed=true
 if(!frame)frame=requestAnimationFrame(animate)
}
function animate(){
 frame=0
 if(!plate?.isConnected||!active)return
 let again=false
 const next=new Map()
 for(const {obj,key,kind,y,size,span} of targets){
   const goal=kind!=='axis'?+!!active.ops.sw[key]:key.startsWith('engine')?1-(active.levers?.[+key.slice(6)]??active.throttle)/100:key==='lever'?1-active.throttle/100:key==='flapHandle'?active.flap/3:+active.spoiler
   const from=pose.get(key)??goal
   const v=Math.abs(goal-from)<.012?goal:from+(goal-from)*.37
   if(v!==goal)again=true
   next.set(key,v)
   if(kind==='axis'){obj.position.y=y+(.5-v)*span;obj.rotation.x=.08+(v-.5)*.38}
   if(kind==='toggle')obj.rotation.x=(.5-v)*1.96
   if(kind==='paddle')obj.rotation.x=(v-.5)*.91
   if(kind==='push'){obj.position.z=size*(.19-v*.129);obj.rotation.x=.1}
   if(kind==='dial')obj.rotation.z=(.5-v)*1.78
 }
 for(const [key,v] of next)pose.set(key,v)
 if(changed||again)renderer.render(scene,camera)
 changed=false
 if(again)requestDraw()
}
let last=''
export function hardware(s){
 const o=s.ops
 const node=o&&['console','roof'].includes(o.panel)?$('#unit .hardware'):null
 if(plate!==node||active!==s){
   if(active!==s)pose.clear()
   observer?.disconnect();plate=node;active=s
   if(!node)return
   if(!renderer)init()
   node.append(renderer.domElement)
   observer.observe(node);layout()
 }
 if(!plate)return
 const stamp=[s.throttle,...(s.levers||[]),s.flap,s.spoiler,...Object.keys(o.sw).filter(k=>o.sw[k])].join()
 if(last!==stamp){last=stamp;requestDraw()}
 if(o.panel==='console'){
   for(const [k,v,t] of [['lever',Math.round(s.throttle),Math.round(s.throttle)+'%'],['flapHandle',s.flap,flapStatus(s)],['speedbrake',+s.spoiler,Math.round(100*s.spoilPos)+'%']]){
     const input=$('#'+k)
     if(!input)continue
     if(+input.value!==v)input.value=v
     const output=input.parentElement.nextElementSibling
     if(output.textContent!==t)output.textContent=t
   }
   if(s.levers){
     const output=$('.split output'),val=s.levers.map(Math.round).join(' / ')
     if(output&&output.textContent!==val)output.textContent=val
     s.levers.forEach((v,i)=>{const input=$('#engine'+i);if(input&&+input.value!==Math.round(v))input.value=Math.round(v)})
   }
   o.eng.forEach((v,i)=>{
     const label=$('#unit [data-op="eng'+i+'"] output')
     const text=v===1?'RUN':v?Math.round(v*100)+'%':'啟動'
     if(label&&label.textContent!==text)label.textContent=text
   })
 }
}
