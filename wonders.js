import {hasLandmarkGlb,loadLandmarkGlb} from './landmark-glb.js'
import {statueMesh} from './sculpture.js'
import concrete from './assets/materials/concrete.jpg'
import {batchBoxes} from './airside.js'
import {finish} from './finish.js'
import {pbrMaps} from './pbr.js'
import * as T from 'three'
import {box,mesh} from './jet.js'
export function monument(parent,key,h,study=false,prepareModel=null){
 const m=new T.Group()
 parent.add(m);m.position.y=h(0,0)
 if(!study&&hasLandmarkGlb(key)){
   if(key==='petra')m.rotation.y=1.45
   loadLandmarkGlb(key,m,parent,()=>{m.traverse(o=>{o.geometry?.dispose?.();o.material?.dispose?.()});m.clear()})
 }else if(!study&&prepareModel&&(key==='petra'||key==='rio'||key==='taj')){
   const assetName=key==='petra'?'petraTreasury':key==='rio'?'christRio':'tajMahal'
   if(key==='petra')m.rotation.y=1.45
   prepareModel(assetName)?.then(geo=>{
     if(parent.userData.closed)return
     m.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});m.clear()
     if(key==='rio'){
       m.add(statueMesh(key,geo));parent.userData.version++
       return
     }
     const maps=pbrMaps('limestone',key==='petra'?0.3:key==='taj'?0.22:0.35)
     const style=key==='taj'?'marble':'monolith'
     const mat=finish(new T.MeshStandardMaterial({color:0xffffff,bumpMap:maps.bumpMap,bumpScale:key==='petra'?.46:key==='taj'?.16:.28,roughnessMap:maps.roughnessMap,vertexColors:true,side:T.DoubleSide,roughness:key==='taj'?.48:.9,metalness:key==='taj'?.04:0}),style)
     const obj=new T.Mesh(geo,mat)
     obj.castShadow=obj.receiveShadow=true
     m.add(obj);parent.userData.version++
   }).catch(e=>console.warn(assetName+' 未載入',e))
 }
 const style=key==='taj'?'marble':['petra','rio'].includes(key)?'monolith':'stone'
 const stone=finish(new T.MeshStandardMaterial({color:['petra','maya'].includes(key)?0xdca87c:key==='taj'?0xf2ece0:0xe6dfd0,roughness:key==='taj'?.34:.86,metalness:key==='taj'?.04:0}),style)
 const dark=finish(new T.MeshStandardMaterial({color:key==='petra'?0x73493a:0x624f42,roughness:.92,metalness:0}),key==='petra'?'monolith':'stone')
 const block=(x,y,z,w,a,l,material=stone)=>box(m,material,x,y,z,w,a,l)
 const tower=(x,z,r,y,t,r2=r)=>mesh(m,new T.CylinderGeometry(r2,r,t,24),stone,x,y+t/2,z)
 if(!study&&['rome','maya','wall','inca'].includes(key)){
   const tex=new T.TextureLoader().load(concrete,()=>parent.userData.version++)
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,2)
   stone.map=tex;stone.color.multiplyScalar(1.28)
 }
 const arch=(x,y,z,r,angle=0)=>{
   const arc=mesh(m,new T.TorusGeometry(r,.56,5,12,Math.PI),stone,x,y,z);arc.rotation.y=angle
 }
 let high=0
 switch(key){
 case 'rio':
   if(study)tower(0,0,9,-2,5,6)
   else tower(0,0,15,-44,47,6)
   block(0,3,0,13,2,12);block(0,5.6,0,10,5,9);block(0,8,0,11,.6,10)
   tower(0,0,4.3,8,22,2.9)
   for(const j of [-1,1]){
     const sleeve=mesh(m,new T.CylinderGeometry(1.16,3.25,12,16),stone,j*7.3,29,0)
     sleeve.rotation.z=-1.47*j;sleeve.scale.z=.62
     mesh(m,new T.SphereGeometry(1.1),stone,j*13.2,29.65,0).scale.set(1.53,.57,.6)
   }
   for(let j=-4;j<=4;j++)tower(.74*j,Math.sqrt(16-(.74*j)**2)-.15,.39,8,16,.1)
   tower(0,0,2.8,29,4,1.55)
   for(let i=-3;i<=3;i++)for(const side of [-1,1]){
     const fold=mesh(m,new T.CylinderGeometry(.16,.35,9,8),stone,side*6,29+i*.34,1.49-Math.abs(i)*.13)
     fold.rotation.z=side*1.53
   }
   block(0,34.3,1.86,.53,1.26,.4)
   mesh(m,new T.SphereGeometry(1.93),stone,0,34.6,0).scale.y=1.37;high=38;break
 case 'rome':
   m.scale.z=.83
   for(let i=0;i<64;i++){
     const a=i*Math.PI/32
     for(let j=0;j<(i<34?4:3);j++){
       block(Math.sin(a)*89,6+j*12,Math.cos(a)*89,4,12,9).rotation.y=a
       block(Math.sin(a)*89,11+j*12,Math.cos(a)*89,10,3.5,9).rotation.y=a
       const b=a+Math.PI/64
       arch(Math.sin(b)*93,7+j*12,Math.cos(b)*93,2.46,b)
       if(j===0)block(Math.sin(a)*73,8,Math.cos(a)*73,8,16,21).rotation.y=a
     }
   }
   high=48;break
 case 'taj':
   block(0,4,0,102,10,102)
   for(let j=0;j<4;j++)block(0,8+j*.28,0,105-j*.6,.31,105-j*.6)
   for(let j=0;j<4;j++){
     const a=j*Math.PI/2
     for(let k=-7;k<=7;k++){
       block(31*Math.sin(a)+k*3.9*Math.cos(a),39,31*Math.cos(a)-k*3.9*Math.sin(a),.46,3,.46)
     }
     block(Math.sin(a)*29,22,Math.cos(a)*29,14,20,1,dark).rotation.y=a
     arch(Math.sin(a)*29.6,32,Math.cos(a)*29.6,7,a)
   }
   block(0,23,0,58,31,58)
   // Authentic curved Makrana marble onion dome (pinched drum -> bulbous swell -> pointed lotus finial)
   const onionPts=[[12.5,0],[12.8,5],[15.2,11],[16.8,17],[15.6,23],[12.2,29],[6.8,34],[2.4,38],[0.4,41],[0.01,46]].map(([r,y])=>new T.Vector2(r,y))
   const onion=new T.LatheGeometry(onionPts,32)
   mesh(m,onion,stone,0,38,0)
   for(let x of [-44,44])for(let z of [-44,44]){
     for(let j=0;j<3;j++)tower(x,z,3.34,20+13*j,1.15)
     tower(x,z,3,9,42,2);tower(x,z,3,49,6,.25)
     tower(x/2,z/2,5,37,12,1)
     block(x/2,24,29,7,17,1,dark)
   }
   for(const sign of [-1,1])for(const x of [-18,-10,10,18]){
     for(const y of [16,28]){
       block(x,y,sign*29,4,7,1,dark);arch(x,y+3.5,sign*29.7,2.3)
     }
   }
   high=75;break
 case 'maya':
   for(let i=0;i<9;i++)block(0,i*2.8,0,56-i*4.7,4,56-i*4.7)
   block(0,28,0,11,7,11);block(0,28,5.6,3,5,.5,dark)
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2
     const ramp=block(Math.sin(a)*19.5,11.7,Math.cos(a)*19.5,8,.69,33.5)
     ramp.rotation.order='YXZ';ramp.rotation.y=a;ramp.rotation.x=.82
     for(let j=0;j<78;j++){
       const d=31-j*.296
       block(Math.sin(a)*d,j*.31+.35,Math.cos(a)*d,6.4,.46,.43).rotation.y=a
     }
   }
   high=32;break
 case 'wall':
   for(let i=study?-16:-55;i<=(study?16:55);i++){
     const x=i*29,z=110*Math.sin(i*.155),y=h(x,z)-m.position.y
     block(x,y-4,z,37,23,7).rotation.y=-Math.atan(.58*Math.cos(i*.155))
     for(let j=-3;j<=3;j++)for(const sign of [-1,1])block(x+j*4,y+8.2,z+sign*2.9+j*2.35*Math.cos(i*.155),2.12,1.75,1)
     if(i%7===0){
       block(x,y+6,z,15,17,15)
       for(let j=-1;j<=1;j++)for(const side of [-1,1])block(x+j*4,y+11,z+7.52*side,1.7,2.7,.22,dark)
     }
   }
   high=16;break
 case 'inca':
   const lawn=new T.MeshStandardMaterial({color:0x628c36,roughness:.94,metalness:0})
   const incaStone=finish(new T.MeshStandardMaterial({color:0xc2baa9,roughness:.88,metalness:0}),'stone')
   const incaDark=finish(new T.MeshStandardMaterial({color:0x8c8474,roughness:.92,metalness:0}),'stone')
   let seed=4217
   const rng=()=>((seed=seed*16807%2147483647)/2147483647)
   // Authentic roofless dry-stone Inca house enclosure (4 perimeter walls + optional triangular gable ends)
   const incaHouse=(hx,hz,w,l,wallH,rotY,gabled)=>{
     const hy=h(hx,hz)-m.position.y
     const g=new T.Group()
     g.position.set(hx,hy,hz);g.rotation.y=rotY
     const t=0.58
     box(g,incaStone,0,wallH/2,-l/2,w,wallH,t)
     box(g,incaStone,0,wallH/2,l/2,w,wallH,t)
     box(g,incaStone,-w/2,wallH/2,0,t,wallH,l)
     box(g,incaStone,w/2,wallH/2,0,t,wallH,l)
     // Interior shadow floor
     box(g,incaDark,0,0.18,0,w-t,0.38,l-t)
     // Authentic pointed stone gable walls on ends (iconic Machu Picchu look!)
     if(gabled){
       for(const s of [-1,1]){
         const gb=mesh(g,new T.ConeGeometry(w*0.56,wallH*0.85,4),incaStone,0,wallH+wallH*0.36,s*(l/2))
         gb.rotation.y=Math.PI/4;gb.scale.set(1.0,1.0,0.18)
       }
     }
     m.add(g)
   }
   // Stepped emerald-green central Main Plaza running down the saddle
   for(let j=0;j<7;j++){
     const pz=-68+j*15,py=h(-4,pz)-m.position.y
     box(m,lawn,-4,py+0.15,pz,26,1.8,17)
   }
   // ZONE 1 (West / left foreground): DENSE cluster of ~42 packed Inca stone houses & stepped terraces
   for(let row=0;row<7;row++){
     for(let col=0;col<6;col++){
       const hx=-58+col*7.2+(row%2)*1.6+rng()*1.2
       const hz=-28+row*10.4+rng()*1.4
       if(hx>-20)continue
       const w=4.6+rng()*2.1,l=6.8+rng()*2.6,wh=2.6+rng()*1.6
       incaHouse(hx,hz,w,l,wh,-0.12+(rng()-0.5)*0.12,(row+col)%3!==0)
     }
   }
   // Stepped agricultural green terraces flanking lower western slope
   for(let i=0;i<5;i++)for(let j=0;j<6;j++){
     const tx=-78+i*5.2,tz=-24+j*12
     const ty=h(tx,tz)-m.position.y
     box(m,incaStone,tx,ty-1.8,tz,1.6,5.2,12.4)
     box(m,lawn,tx-2.3,ty+0.65,tz,4.8,0.5,12.2)
   }
   // ZONE 2 (East / right middle ground & north end): DENSE cluster of ~44 packed Inca stone houses
   for(let row=0;row<8;row++){
     for(let col=0;col<6;col++){
       const hx=11+col*7.0+(row%2)*1.5+rng()*1.2
       const hz=-68+row*11.2+rng()*1.5
       const w=4.5+rng()*2.2,l=6.6+rng()*2.9,wh=2.5+rng()*1.7
       incaHouse(hx,hz,w,l,wh,0.08+(rng()-0.5)*0.14,(row+col)%2===0)
     }
   }
   // North-end plaza buildings framing the foot of Huayna Picchu
   for(let col=0;col<5;col++){
     incaHouse(-16+col*7.8,-82+(col%2)*4,5.4,7.8,3.2,0.05,col%2===0)
   }
   // Iconic Huayna Picchu & Huchuy Picchu twin granite peaks rising behind the citadel (ZONE 3)
   if(!study&&prepareModel){
     prepareModel('huaynaPicchu')?.then(geo=>{
       if(parent.userData.closed)return
       const maps=pbrMaps('granite',0.15)
       const peak=new T.Mesh(geo,finish(new T.MeshStandardMaterial({color:0xffffff,bumpMap:maps.bumpMap,bumpScale:.45,roughnessMap:maps.roughnessMap,vertexColors:true,side:T.DoubleSide,roughness:.94,metalness:0}),'monolith'))
       peak.castShadow=peak.receiveShadow=true
       m.add(peak);parent.userData.version++
     }).catch(e=>console.warn('huaynaPicchu 未載入',e))
   }
   high=8;break
 case 'petra':
   m.rotation.y=1.45;block(0,16,0,30,44,13,dark)
   for(let j=0;j<2;j++){
     for(let x=-13;x<=13;x+=5.2)tower(x,8,1.5,17*j,16)
     block(0,16+17*j,8,33,3,6)
   }
   for(let x=-13;x<=13;x+=5.2)for(const y of [1,15,18,32])tower(x,8,1.94,y,.82)
   block(0,7,6.7,5.6,12,1,dark);tower(0,9,4.4,19,14,3)
   tower(0,7,6,33,6,1);high=40;break
 }
 batchBoxes(m)
 return m.position.y+high
}
