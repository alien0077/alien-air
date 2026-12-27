import {asset} from './models.js'
import * as T from 'three'
import {box,mesh} from './jet.js'
let renderer,scene,cam,other,hand,fingers,last=-1,reach
function group(parent,x,y,z){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function init(){
 scene=new T.Scene();cam=new T.OrthographicCamera(0,1,1,0,.1,1800);cam.position.z=980
 renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.domElement.id='pilots';document.getElementById('game').append(renderer.domElement)
 const key=new T.DirectionalLight(0xffebd7,2.2);key.position.set(-2,4,3);scene.add(key,new T.HemisphereLight(0xecf6ff,0x8d7770,1.75))
 const mat=color=>new T.MeshStandardMaterial({color})
 const skin=mat(0xc98b68),nail=mat(0xedb89d),hair=mat(0x261f20),black=mat(0x15191f),shirt=mat(0xd4e1ee),gold=mat(0xd9b865),pad=mat(0x404958)
 const ball=(g,m,x,y,z,w,h,d)=>{
   const a=mesh(g,new T.SphereGeometry(1,24,16),m,x,y,z);a.scale.set(w,h,d);return a
 }
 const rod=(g,m,x,y,z,r,len)=>mesh(g,new T.CapsuleGeometry(r,len,5,12),m,x,y,z)
 other=group(scene,0,0,0)
 const shoulder=group(other,0,-666,0)
 shoulder.scale.setScalar(545);shoulder.rotation.y=-2.75
 const torso=asset(shoulder,'pilot',0,0,0,1,3000)
 const head=group(shoulder,0,1.61,0)
 for(const j of [-1,1]){
   const arm=group(shoulder,j*.205,1.34,0)
   arm.rotation.x=-.23;arm.rotation.z=.08*j
   rod(arm,shirt,0,-.117,0,.067,.218)
   mesh(arm,new T.CylinderGeometry(.07,.071,.026,20),shirt,0,-.221,0)
   rod(arm,skin,0,-.292,0,.049,.13)
   rod(arm,skin,0,-.383,.12,.043,.225).rotation.x=1.39
   ball(head,black,j*.1,0,0,.023,.05,.04)
   ball(head,pad,j*.114,0,0,.012,.035,.028)
 }
 const band=mesh(head,new T.TorusGeometry(.109,.007,8,48,Math.PI),black,0,.025,0)
 rod(head,black,.11,-.034,.058,.004,.13).rotation.x=-1.13
 ball(head,black,.102,-.061,.128,.015,.01,.012)
 const ep=group(other,-82,100,53)

 ep.rotation.z=.2
 box(ep,black,0,0,0,64,19,16)
 for(let i=0;i<4;i++)box(ep,gold,-22+i*9,0,0,5,20,18).name='stripe'+i
 hand=group(scene,0,0,300)
 const palm=group(hand,0,-78,0)
 ball(palm,skin,12,-15,0,43,46,18)
 rod(palm,skin,16,-84,0,27,80).rotation.z=-.05
 rod(palm,shirt,20,-500,0,37,788).rotation.z=-.035
 box(palm,shirt,16,-106,0,71,28,58)
 fingers=[]
 for(let i=0;i<4;i++){
   const joint=group(palm,[-7,11,29,45][i],[13,18,14,7][i],1)
   const l=[30,31,29,24][i],r=i===3?7:8.6
   rod(joint,skin,0,l/2,0,r,l)
   const tip=group(joint,0,l,0)
   rod(tip,skin,0,12,0,r-.45,24)
   ball(tip,nail,0,22,7,5.2,7,1.5)
   fingers.push([joint,tip])
 }
 const thumb=group(palm,-14,-31,0);thumb.rotation.z=.78
 rod(thumb,skin,0,22,-2,12,38)
 rod(thumb,skin,5,52,-5,9,19).rotation.z=-.55
}
export function touch(el){
 const b=el.getBoundingClientRect()
 reach={x:b.x+b.width/2,y:b.y+b.height/2,t:performance.now(),elapsed:0}
}
export function crew(s,view,paused){
 if(!s.ops&&!renderer)return
 if(!renderer)init()
 const o=s.ops,right=o?.right,active=!!o&&!paused&&view===1&&o.panel==='front'
 const now=performance.now()
 if(reach){reach.elapsed+=Math.min(110,now-reach.t);reach.t=now}
 const t=reach?reach.elapsed/820:2
 const moving=t<1&&!!o&&!paused
 const stamp=[innerWidth,innerHeight,active,right,moving].join()
 if(!moving&&stamp===last)return
 last=stamp
 const canvas=renderer.domElement
 canvas.hidden=!moving&&!active
 if(canvas.hidden)return
 if(canvas.width!==innerWidth||canvas.height!==innerHeight){
   renderer.setSize(innerWidth,innerHeight);cam.top=innerHeight;cam.right=innerWidth;cam.updateProjectionMatrix()
 }
 other.visible=active&&innerWidth>840
 const scale=Math.min(innerHeight/810,innerWidth/1380)
 other.scale.set((right?-1:1)*scale,scale,scale)
 other.position.set(right?18:innerWidth-18,innerHeight*.19,0)
 other.getObjectByName('stripe3').visible=!!right
 other.rotation.y=.085*Math.sin(s.time*.49)
 hand.visible=moving
 if(moving){
   const a=1-Math.min(1,Math.max(0,Math.abs(t-.44)*2.36-.13))
   const b=a*a*(3-2*a),dir=right?-1:1
   hand.position.set(reach.x+dir*(1-b)*130,(innerHeight-reach.y)*b-10*(1-b),300)
   hand.rotation.z=dir*.27
   hand.scale.set(dir*scale,scale,scale)
   fingers.forEach(([base,tip],i)=>{base.rotation.x=i?-.85:-b*.15;tip.rotation.x=i?-1.3:-b*.43})
 }
 renderer.render(scene,cam)
}
