import {groundWorker} from './ground-team.js'
import {chassis,supportEquipment} from './service-vehicles.js'
import {batchBoxes} from './airside.js'
import {finish} from './finish.js'
import {gearStations} from './performance.js'
import {livery,fuelCoupling} from './service-detail.js'
import {asset,tyre} from './models.js'
import * as T from 'three'
import {box,mesh} from './jet.js'
import {clamp} from './physics.js'
const group=(parent,x=0,y=0,z=0)=>{
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
const paint=c=>finish(new T.MeshStandardMaterial({color:c,roughness:.38,metalness:.12}),c===0x768592?'steel':c===0x24465d?'vehicleGlass':'fleet')
const skin=paint(0xc28156),white=paint(0xe0e6eb),glass=paint(0x24465d),steel=paint(0x768592),rubber=paint(0x171e2a),teal=paint(0x008c90),orange=paint(0xff8e25)
function link(g,mat,p,q,r){
 const a=new T.Vector3(...p),b=new T.Vector3(...q),axis=b.clone().sub(a)
 const rod=mesh(g,new T.CylinderGeometry(r,r,axis.length(),10),mat,...a.lerp(b,.5).toArray())
 rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
 return rod
}
function truck(root,x,z,l,color,kind='truck'){
 const cab=kind==='truck',wheels=[]
 const g=group(root,x,0,z)
 box(g,rubber,0,.45,0,l,.44,2.2)
 box(g,color,0,.82,0,l,.51,2.3)
 for(const side of [-1,1]){
   for(const dx of [-l*.34,l*.34]){
     const wheel=tyre(g,dx,.49,side*1.05,.48)
     wheel.rotation.y=Math.PI/2
     wheels.push(wheel)
   }
   box(g,white,l*.5,.8,side*.78,.06,.21,.51)
   box(g,orange,0,.96,side*1.16,l-.12,.075,.035)
 }
 for(const side of [-1,1]){
   for(const dx of [-l*.34,l*.34]){
     box(g,steel,dx,1.029,side*1.144,1.24,.091,.23)
     box(g,rubber,dx-.6,.61,side*1.116,.05,.78,.29)
   }
   box(g,steel,-l*.5,.39,side*.81,.12,.17,.51)
   box(g,orange,-l*.509,.77,side*.89,.082,.126,.29)
   if(cab){
     link(g,steel,[l/2-.38,2.39,side],[l/2-.42,2.24,side*1.38],.025)
     box(g,rubber,l/2-.42,2.12,side*1.39,.11,.37,.24)
     box(g,glass,l/2-.482,2.12,side*1.39,.014,.34,.21)
   }
 }
 batchBoxes(g)
 if(cab)asset(g,'cab',l/2-1,0,0,1,230)
 chassis(g,l,kind)
 g.userData.roll=distance=>{
   for(const wheel of wheels){
     wheel.rotation.order='YXZ';wheel.rotation.x=distance/.48
   }
 }
 const shade=mesh(g,new T.CircleGeometry(1,22),new T.MeshBasicMaterial({color:0x091727,transparent:true,opacity:.37}),0,.116,0)
 shade.rotation.x=-Math.PI/2;shade.scale.set(l*.65,1.78,1)
 return g
}
function build(jet,s){
 const r=s.width/2,L=s.length,root=group(jet,0,-1.98*r,0)
 const nose=gearStations(s).nose*L
 const zFood=-L*.345,zBags=L*.257,zFuel=L*.049
 const catering=truck(root,r+5.4,zFood,9.5,teal)
 const bin=group(catering)
 box(bin,white,-1,1.43,0,6.6,2.68,2.52)
 for(const f of [-1,1]){
   box(bin,teal,-1,1,f*1.27,6.62,.4,.04)
   for(let i=-3;i<2;i++)box(bin,steel,i,1.95,f*1.27,.035,1.42,.025)
 }
 livery(bin,'CATERING',-1,1.5,1.3,3.2,.8)
 for(const j of [-1,1]){
   link(bin,steel,[-5.38,.95,j*1.14],[-3.98,.95,j*1.14],.037)
   for(const x of [-5.38,-4.76,-4.37])link(bin,steel,[x,.07,j*1.14],[x,.95,j*1.14],.033)
 }
 box(bin,steel,-4,.06,0,3,.12,2.45)
 const rack=box(bin,steel,-3,.67,0,.93,1.23,.61)
 const bars=[]
 for(const sign of [-1,1])for(const side of [-1,1]){
   bars.push([box(catering,steel,-1,1.25,side*.91,1,.15,.17),sign])
 }
 const gas=truck(root,r+9,zFuel,10.8,orange)
 mesh(gas,new T.CylinderGeometry(1.21,1.21,7.5,24),white,-1,2.24,0).rotation.z=1.571
 for(const x of [-3.7,1.65])mesh(gas,new T.CylinderGeometry(1.24,1.24,.27,24),orange,x,2.24,0).rotation.z=1.571
 box(gas,steel,-.6,3.51,0,4,.09,.8)
 if(r<2.4)gas.scale.set(.79,.78,.82)
 const hose=group(gas)
 const hosePoints=[[-4,1.13,.93],[-5,.43,1.75],[-4,.36,3],[-2,.38,3.7],[.7,.42,3.4],[1.5,r*1.72,3.3]]
 const connect=fuelCoupling(jet,root,hose,hosePoints,rubber)
 livery(gas,'JET A-1',-1.3,2.28,1.26,2.4,.6)
 for(const j of [-1,1]){
   link(gas,steel,[-4.63,3.94,.49*j],[2.29,3.94,.49*j],.024)
   for(let x=-4.6;x<2.5;x+=1.36)link(gas,steel,[x,3.34,.49*j],[x,3.94,.49*j],.024)
   for(let i=0;i<3;i++)mesh(gas,new T.CylinderGeometry(.19,.195,.105,16),steel,-3+i*1.6,3.5,.13*j)
 }
 const luggage=group(root,0,0,zBags)
 const cart=truck(luggage,r+14.23,0,5.2,teal,'flat')
 for(const side of [-1,1]){
   if(side>0)box(cart,steel,side*2.51,1.65,0,.12,1.22,2.2)
   box(cart,steel,0,1.36,side*1.14,5,.52,.09)
 }
 const cases=[paint(0xb54136),paint(0x264875),orange,teal]
 for(let i=0;i<18;i++)asset(cart,'suitcase',-1.88+(i%6)*.75,1.32+Math.floor(i/6)*.41,0,.87,55).rotation.y=Math.PI/2
 const belt=truck(luggage,r+5.53,0,6.1,orange,'flat')
 const h=1.4*r,loadingHeight=.94
 const conveyor=group(belt,0,(h+loadingHeight)/2,0)
 conveyor.rotation.z=-Math.atan((h-loadingHeight)/10.6)
 const len=Math.hypot(h-loadingHeight,10.6)
 box(conveyor,rubber,0,0,0,len,.24,1.31)
 box(conveyor,orange,0,.12,-.71,len,.19,.08)
 box(conveyor,orange,-.88,.12,.71,len-1.76,.19,.08)
 box(conveyor,steel,len*.5-.88,.071,.687,1.76,.08,.065)
 const bags=cases.map((m,i)=>{
   const b=asset(conveyor,'suitcase',0,.36,0,1,65)
   b.rotation.y=.075*i
   return b
 })
 for(let i=0;i<6;i++){
   const drum=mesh(cart,new T.CylinderGeometry(.086,.086,1.47,12),steel,-2.61-i*.157,1.048,0)
   drum.rotation.x=Math.PI/2
 }
 for(const side of [-1,1]){
   // Leave a clear loading bay for the handler at the foot of the belt.
   const end=side>0?len*.5-1.76:len*.48
   link(conveyor,steel,[-len*.48,.67,.68*side],[end,.67,.68*side],.026)
   link(conveyor,steel,[end,.18,.68*side],[end,.68,.68*side],.024)
   for(let x=-len*.47;x<end-.38;x+=1.27)link(conveyor,steel,[x,.18,.68*side],[x,.68,.68*side],.024)
 }
 for(let x=-4.53;x<2.68;x+=1.4)mesh(gas,new T.TorusGeometry(1.214,.036,6,36),steel,x,2.24,0).rotation.y=1.571
 for(let i=0;i<9;i++)link(gas,steel,[-4.91,1+i*.28,-.31],[-4.91,1+i*.28,.31],.028)
 for(const j of [-1,1])link(gas,steel,[-4.91,.91,j*.31],[-4.91,3.4,j*.31],.036)
 const tug=truck(root,0,nose-5.7,5.1,orange,'tug')
 tug.rotation.y=Math.PI/2
 const towbar=link(tug,orange,[-2.5,.63,0],[-5.85,.61,0],.12)
 for(const side of [-1,1]){
   link(belt,steel,[-1,1.02,.59*side],[-2.5,(h+loadingHeight)*.5+.39,.59*side],.099)
   link(belt,steel,[2,1.02,.59*side],[1.2,(h+loadingHeight)*.5-.42,.59*side],.099)
 }
 const supports=supportEquipment(catering,bin,gas,cart,belt,tug)
 const work=[
   groundWorker(root,'lift',r+6.26,zFood+2.02,Math.PI,13),
   groundWorker(root,'fuel',r+9-3.76*gas.scale.x,zFuel+1.48*gas.scale.z+.59,Math.PI,15),
   groundWorker(root,'bags',r+10.53,zBags+1.04,Math.PI-.035,9)
 ]
 const marshaller=group(root,-8,0,nose-10)
 marshaller.rotation.y=.62
 const wave=groundWorker(marshaller,'signal',0,0,0)
 const bridge=group(root,-r,1.91*r,-L*.375)
 box(bridge,steel,-7,-.14,0,14,.28,2.34)
 box(bridge,white,-7,2.42,0,14,.19,2.34)
 for(const side of [-1,1]){
   box(bridge,steel,-7,1.08,side*1.12,14,.055,.06)
   for(let i=0;i<8;i++)box(bridge,white,-.25-i*1.9,1.17,side*1.12,.075,2.35,.08)
 }
 batchBoxes(bridge)
 const queue=Array.from({length:8},(_,i)=>{
   const g=group(bridge);g.rotation.y=Math.PI/2;g.scale.setScalar(.91+.04*(i%4))
   asset(g,i%2?'traveler':'traveler2')
   const limbs=[]
   for(const j of [-1,1]){
     const leg=group(g,j*.097,.91,0)
     asset(leg,'trouser')
     const knee=asset(leg,'calf',0,-.425,0)
     const arm=group(g,j*.21,1.35,0)
     link(arm,i%2?glass:rubber,[0,0,0],[j*.028,-.36,0],.055)
     link(arm,skin,[j*.028,-.36,0],[j*.038,-.58,.12],.04)
     limbs.push([leg,arm,knee,j])
   }
   if(i%3===0){
     asset(g,'suitcase',.33,.265,-.343,.6).rotation.z=1.57
     for(const x of [.283,.373])link(g,steel,[x,.478,-.343],[x,.827,-.05],.009)
     link(g,rubber,[.277,.827,-.05],[.38,.827,-.05],.014)
   }
   return (t)=>{
     const d=(i*1.67+t*1.15)%13.36
     const gait=t*5.8+i
     g.position.set(d-13.36,-.034*Math.abs(Math.sin(gait)),.19*Math.sin(i*2))
     g.rotation.z=.018*Math.cos(gait)
     for(const [leg,arm,knee,j] of limbs){
       const stretch=j*Math.sin(gait),swing=Math.max(0,j*Math.cos(gait))
       leg.rotation.x=.311*stretch-.32*swing-.043
       knee.rotation.x=.075+.69*swing*swing
       arm.rotation.x=i%3===0&&j>0?.07:-stretch*.25
     }
   }
 })
 root.traverse(p=>{if(p.isMesh&&!p.material.transparent){p.castShadow=p.receiveShadow=true}})
 const goals=[[r+2,2,zBags],[r+2,4,zFood],[r+8,2,zFuel],[0,2,nose-3],[-r-5,1.91*r+1.26,-L*.375]]
 return {root,goals,hose,tug,cart,catering,gas,belt,conveyor,step(o,t){
   bridge.visible=o.phase==='boarding'||o.phase==='gate'
   if(bridge.visible)queue.forEach(step=>step(o.phase==='boarding'?o.elapsed:0))
   const a=o.service
   const delta=(start,duration)=>1-clamp((a.time-start)/duration,0,1)
   const leave=clamp(a.clear/9,0,1)
   const fly=(obj,d)=>{obj.position.x=d;obj.visible=leave<1}
   fly(luggage,26*(delta(0,9)+leave))
   fly(catering,r+5.4+29*(delta(1,12)+leave))
   fly(gas,r+9+32*(delta(4,11)+leave))
   hose.visible=a.time>=15&&a.clear===0
   if(hose.visible)connect()
   const lift=(r*2.03-1.08)*clamp((a.time-13)/8,0,1)*clamp(1-a.lower/5,0,1)
   bin.position.y=1.08+lift;rack.position.x=-3.7+Math.cos(t*1.66)*1.03
   for(const [bar,sign] of bars){
     bar.position.y=1.08+lift/2;bar.scale.x=Math.hypot(lift,5.6);bar.rotation.z=sign*Math.atan(lift/5.6)
   }
   for(const [i,b] of bags.entries()){
     b.position.x=len*(.5-((i/4+t*.2)%1));b.visible=a.time>9&&!a.lower
   }
   supports(lift,o.pin)
   for(const truck of [catering,gas])truck.userData.roll(truck.position.x/truck.scale.x)
   for(const truck of [cart,belt])truck.userData.roll(luggage.position.x)
   tug.userData.roll(o.phase==='push'?-o.r.at:0)
   work.forEach(fn=>fn(t,a))
   towbar.visible=!o.pin;marshaller.visible=!!o.pin
   if(o.pin)wave(o.elapsed)
   tug.visible=o.phase==='ready'||o.phase==='push'||o.pin
   const clear=o.pin?Math.min(12,o.elapsed*2.7):0
   tug.position.z=nose-5.7-clear
   if(o.pin)tug.userData.roll(clear)
   root.visible=!!o.pin||o.checked&&['gate','boarding','ready','push'].includes(o.phase)
 }}
}
let feed,channel=0
export function apron(s,jet,cam){
 if(!feed){
   feed=document.createElement('section');feed.id='service';feed.hidden=true
   feed.innerHTML='<button id="serviceView"><canvas width="960" height="540"></canvas><b></b></button><div><button>行李</button><button>餐飲</button><button>加油</button><button>拖車</button><button>登機</button></div><small></small>'
   document.querySelector('#game').append(feed)
   feed.querySelectorAll(':scope > div button').forEach((b,i)=>b.onclick=()=>{channel=i})
   feed.firstChild.onclick=()=>feed.classList.toggle('large')
 }
 const o=s.ops
 feed.hidden=true
 if(!o||o.arrivalOnly)return
 if(!jet.userData.apron)jet.userData.apron=build(jet,s)
 const a=jet.userData.apron
 a.step(o,s.time)
 if(!a.root.visible||o.panel==='front'||o.pin){feed.classList.remove('large');return}
 feed.hidden=false
 if(channel===3&&!['ready','push'].includes(o.phase)||channel===4&&!['gate','boarding'].includes(o.phase))channel=0
 const service=o.service
 const c=channel,goal=new T.Vector3(...a.goals[c]),offset=new T.Vector3(...[[13,3,10],[12,3,7],[11,1.3,6],[11,5,-9],[-2,.36,-5.8]][c])
 const inWorld=p=>p.add(a.root.position).applyQuaternion(jet.quaternion).add(jet.position)
 jet.visible=true
 cam.up.set(0,1,0);cam.fov=51
 cam.position.copy(inWorld(goal.clone().add(offset)));cam.lookAt(inWorld(goal));a.shadowCenter=goal
 feed.querySelector('b').textContent='●  RAMP  0'+(c+1)+'　'+(['行李輸送','餐飲升降車','航油補給','後推拖車','旅客登機'][c])
 feed.querySelector('small').textContent=service.clear>=9?'地勤已撤離':service.lower>0?'正在撤離地勤設備':'貨物 '+Math.round(service.cargo)+' kg　餐點 '+Math.floor(service.meals)+' 份　燃油 '+Math.round(s.fuel)+' kg'
 feed.querySelectorAll(':scope > div button').forEach((b,i)=>{b.classList.toggle('selected',i===c);b.disabled=i===3&&!['ready','push'].includes(o.phase)||i===4&&!['gate','boarding'].includes(o.phase)})
 return feed.querySelector('canvas')
}
