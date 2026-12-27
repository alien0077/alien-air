// Local metres, Y up. Geometry is original, simplified for the simulator.
import {finish} from './finish.js'
import {pbrMaps} from './pbr.js'
import * as T from 'three'
import {bakeAirframe} from './batch.js'
import {harbor} from './harbor-models.js'
import {antiquities} from './antiquities.js'
import cities from './assets/tour-sites.json' with {type:'json'}
export const districts=cities
export const localSights=[
 ['giza','giza','古夫金字塔',29.97923,31.1342,139,435,'吉薩三座大金字塔中最大的一座。從上方看四條斜稜，會發現底部近似正方形。'],
 ['sphinx','giza','獅身人面像',29.97528,31.1376,20,128,'獅身與人首由石灰岩雕出，前爪向東伸展。看向西面，可以找到哈夫拉的金字塔。'],
 ['khafre','giza','哈夫拉金字塔',29.9761,31.1308,136,410,'塔頂附近保留了一層較平滑的外殼。試著從空中分辨它和古夫金字塔。'],
 ['menkaure','giza','孟卡拉金字塔',29.9725,31.1283,65,258,'三大金字塔中位置最南、體積最小的一座。注意基座附近顏色較深的石材。'],
 ['dubai','dubai','杜拜塔',25.19719,55.27438,828,1240,'杜拜塔高 828 公尺。三翼平面隨高度逐段退縮，最後收束成一根細長尖塔。'],
 ['abusimbel','abusimbel','阿布辛貝大神殿',22.3372,31.6258,32,123,'神殿入口兩側有拉美西斯二世巨像。為避開水庫上升的水位，整座神殿曾被分塊遷移。'],
 ['athens','athens','帕德嫩神殿',37.97153,23.72671,17,137,'雅典衛城上的神殿。短邊與長邊的多立克柱列，圍成一圈長方形外廊。'],
 ['paris','paris','艾菲爾鐵塔',48.85826,2.29449,330,546,'巴黎塞納河畔的鐵塔。四支寬大的塔腳以弧線收攏，轉動模型觀察交叉桁架。'],
 ['henge','henge','巨石陣',51.17888,-1.82618,7,71,'英格蘭南部的史前石圈。兩塊立石撐起橫放的楣石，中央幾組高大的石門排成馬蹄形。'],
 ['angkor','angkor','吳哥窟',13.4125,103.867,65,420,'從空中辨認護城河與同心院落。中央尖塔四周另有四座角塔，俯瞰呈梅花形。'],
 ['opera','opera','雪梨歌劇院',-33.85678,151.2153,65,300,'貝尼朗岬上的白色屋頂像一組揚起的風帆。不同大小的殼體源自同一球面的幾何分割。'],
 ['bridge','opera','雪梨港灣大橋',-33.85232,151.21089,134,1070,'從米爾遜角跨向岩石區的鋼拱橋。看橋面如何透過垂直吊桿連到上方的拱架。'],
 ['liberty','liberty','自由女神像',40.68925,-74.0445,93,163,'紐約港自由島上的銅像，右手高舉火炬，左手抱著石板。銅表面逐漸形成今天的綠色。']
]
export const landmarks=localSights.map(([id,key,title,lat,lon,height,distance,info])=>{
 const [,city,country,,a,b]=districts.find(r=>r[0]===key)
 return {id,key,title,lat,lon,city,country,height,distance,info,x:(lon-b)*111195*Math.cos(a*Math.PI/180),z:(a-lat)*111195}
})
export function model(id,near=true,skipHead=false){
 const root=new T.Group(),paints=new Map()
 function add(geo,c,x,y,z){
   if(!paints.has(c))paints.set(c,new T.MeshStandardMaterial({color:c,roughness:.57,metalness:.12,side:T.DoubleSide}))
   const o=new T.Mesh(geo,paints.get(c));o.position.set(x,y,z);root.add(o);return o
 }
 const box=(c,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
 const shaft=(c,x,y,z,r,t,h,n=near?18:8)=>add(new T.CylinderGeometry(t,r,h,n),c,x,y,z)
 const oval=(c,x,y,z,w,h,d)=>{const o=add(new T.SphereGeometry(1,near?20:10,near?14:6),c,x,y,z);o.scale.set(w,h,d);return o}
 const beam=(c,a,b,r,t=r,n=near?8:5)=>{
   const p=new T.Vector3(...a),q=new T.Vector3(...b),m=p.clone().lerp(q,.5)
   const o=shaft(c,m.x,m.y,m.z,r,t,p.distanceTo(q),n)
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());return o
 }
 const tools={root,near,add,box,shaft,oval,beam}
 if(['opera','bridge','liberty'].includes(id))harbor(id,tools,skipHead)
 else if(id==='dubai'){
   const glass=0x6f939f,metal=0xd0d8d7
   shaft(glass,0,320,0,32,10,640,18)
   for(let j=0;j<21;j++){
     const h=31+j*30,a=j*Math.PI*2/3,r=72-j*3.1,w=19-j*.46
     const x=Math.sin(a),z=Math.cos(a)
     box(glass,r*x/2,h-15,r*z/2,w*2,32,r).rotation.y=a
     shaft(glass,r*x,h-15,r*z,w,w,32)
     for(const sign of [-1,1])shaft(metal,x*r+sign*z*w,h-15,z*r-sign*x*w,1,1,32,6)
     for(let k=0;k<(near?7:1);k++){
       const y=h-k*4.35
       shaft(metal,r*x,y,r*z,w+.5,w+.5,k?.53:1.75)
       box(metal,r*x/2,y,r*z/2,w*2+1,.75,r).rotation.y=a
     }
     if(j<20){
       for(let i=1;i<=2;i++){
         const b=a+i*Math.PI*2/3,l=r-3.1*i
         box(glass,Math.sin(b)*l*.5,h-15,Math.cos(b)*l*.5,w*2,32,l).rotation.y=b
         shaft(glass,Math.sin(b)*l,h-15,Math.cos(b)*l,w,w,32)
         shaft(metal,Math.sin(b)*l,h,Math.cos(b)*l,w+.56,w+.56,1.5)
       }
     }
   }
   for(let i=0;i<6;i++)shaft(metal,0,654+22*i,0,12-i*1.8,10.4-i*1.8,23)
   shaft(metal,0,801,0,2,.41,54)
 }else if(id==='paris'){
   const iron=0x805643
   const stands=[[0,59],[28,46],[57,32],[87,24],[115,18],[146,12],[184,8],[229,6],[277,5]]
   for(let i=1;i<stands.length;i++){
     const [y,r]=stands[i-1],[Y,R]=stands[i]
     for(const x of [-1,1])for(const z of [-1,1]){
       beam(iron,[x*r,y,z*r],[x*R,Y,z*R],r*.092+1,R*.092+1)
       if(near)for(const q of [-1,1]){
         beam(iron,[x*r,y,z*r],[x*q*R,Y,-z*q*R],.54)
       }
     }
   }
   for(const [y,r] of [[57,39],[115,23],[276,11]]){
     box(iron,0,y,0,r*2,4,r*2);box(0x57463e,0,y+3.4,0,r*1.85,3,r*1.85)
   }
   for(const j of [-1,1])for(let i=0;i<16;i++){
     const p=i=>[47*Math.cos(i*Math.PI/16),9+35*Math.sin(i*Math.PI/16)]
     const [x,y]=p(i),[X,Y]=p(i+1)
     beam(iron,[x,y,j*(55-y*.4)],[X,Y,j*(55-Y*.4)],1.6)
     beam(iron,[j*(55-y*.4),y,x],[j*(55-Y*.4),Y,X],1.6)
   }
   shaft(iron,0,286,0,9,4,15);shaft(0xddd9c8,0,311,0,2,.75,38)
 }else antiquities(id,tools)
 const historic=['giza','khafre','menkaure','athens','angkor','henge','abusimbel'].includes(id)
 for(const [color,m] of paints){
   if(id==='sphinx'){
     const maps=pbrMaps('limestone',3)
     m.map=maps.map;m.bumpMap=maps.bumpMap;m.bumpScale=.38;m.roughnessMap=maps.roughnessMap;m.roughness=.95;m.metalness=0
     finish(m,'monolith')
   }else if(historic){
     const maps=pbrMaps('limestone',2)
     m.map=maps.map;m.bumpMap=maps.bumpMap;m.bumpScale=.32;m.roughnessMap=maps.roughnessMap;m.roughness=.92;m.metalness=0
     finish(m,'stone')
   }else if(id==='dubai')finish(m,color===0x6f939f?'glass':'steel')
   else if(id==='paris')finish(m,'steel')
   else if(id==='opera'){
     if([0x274351,0x355563,0x193745,0x25414d,0x33464b].includes(color))finish(m,'glass')
     else if(color===0xf7f1df){
       const maps=pbrMaps('ceramic',3)
       m.map=maps.map;m.bumpMap=maps.bumpMap;m.bumpScale=.14;m.roughnessMap=maps.roughnessMap;m.roughness=.42;m.metalness=.06
       finish(m,'tile')
     }else{
       const maps=pbrMaps('granite',2)
       m.map=maps.map;m.bumpMap=maps.bumpMap;m.bumpScale=.28;m.roughnessMap=maps.roughnessMap;m.roughness=.86
       finish(m,'stone')
     }
   }else if(id==='bridge'){
     if([0xa29077,0xc1b196].includes(color)){
       const maps=pbrMaps('granite',3)
       m.map=maps.map;m.bumpMap=maps.bumpMap;m.bumpScale=.34;m.roughnessMap=maps.roughnessMap;m.roughness=.88
       finish(m,'stone')
     }else finish(m,'steel')
   }else if(id==='liberty'){
     if([0x699f8e,0x528b7b,0x88b6a0].includes(color)){
       const maps=pbrMaps('copper',2)
       m.map=maps.map;m.bumpMap=maps.bumpMap;m.bumpScale=.26;m.roughnessMap=maps.roughnessMap;m.roughness=.62;m.metalness=.36
       finish(m,'patina')
     }else if(color===0xb39b82){
       const maps=pbrMaps('granite',2)
       m.map=maps.map;m.bumpMap=maps.bumpMap;m.bumpScale=.32;m.roughnessMap=maps.roughnessMap;m.roughness=.88
       finish(m,'stone')
     }else if(color===0xe8b63a){
       m.metalness=.92;m.roughness=.18;finish(m,'steel')
     }else finish(m,'paint')
   }
 }
 bakeAirframe(root,[])
 root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=near})
 return root
}
export function installSights(group,key,height,prepareModel){
 const list=landmarks.filter(m=>m.key===key)
 if(!list.length)return
 const installed=[]
 for(const m of list){
   const lod=new T.LOD(),y=['opera','bridge'].includes(m.id)?0:height(m.x,m.z)
   lod.position.set(m.x,y,m.z)
   lod.rotation.y=({sphinx:Math.PI/2,bridge:-.23,opera:-.28,liberty:1.02,athens:1.34,abusimbel:1.98})[m.id]||0
   const close=model(m.id,true,m.id==='liberty'&&!!prepareModel)
   if(m.id==='sphinx'){
     if(prepareModel){
       prepareModel('limestone')?.then(geo=>{
         if(group.userData.closed)return
         close.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});close.clear()
         const maps=pbrMaps('limestone',0.28)
         const mat=finish(new T.MeshStandardMaterial({color:0xfff6e5,bumpMap:maps.bumpMap,bumpScale:.48,roughnessMap:maps.roughnessMap,vertexColors:true,side:T.DoubleSide,roughness:.92,metalness:0}),'monolith')
         const sculpture=new T.Mesh(geo,mat)
         sculpture.castShadow=sculpture.receiveShadow=true
         close.add(sculpture);group.userData.version++
       }).catch(e=>console.warn('石雕模型未載入',e))
     }
   }else if(m.id==='abusimbel'&&prepareModel){
     prepareModel('abuSimbel')?.then(geo=>{
       if(group.userData.closed)return
       close.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});close.clear()
       const maps=pbrMaps('limestone',0.32)
       const temple=new T.Mesh(geo,finish(new T.MeshStandardMaterial({color:0xfff2dc,bumpMap:maps.bumpMap,bumpScale:.42,roughnessMap:maps.roughnessMap,vertexColors:true,side:T.DoubleSide,roughness:.92,metalness:0}),'monolith'))
       temple.castShadow=temple.receiveShadow=true
       close.add(temple);group.userData.version++
     }).catch(e=>console.warn('阿布辛貝模型未載入',e))
   }else if(m.id==='liberty'&&prepareModel){
     prepareModel('libertyHead')?.then(geo=>{
       if(group.userData.closed)return
       const maps=pbrMaps('copper',1.5)
       const head=new T.Mesh(geo,finish(new T.MeshStandardMaterial({color:0xf4fff9,map:maps.map,bumpMap:maps.bumpMap,bumpScale:.18,roughnessMap:maps.roughnessMap,vertexColors:true,side:T.DoubleSide,roughness:.60,metalness:.34}),'patina'))
       head.position.set(0,76.3,0);head.castShadow=head.receiveShadow=true
       close.add(head);group.userData.version++
     }).catch(e=>console.warn('頭像模型未載入',e))
   }
   lod.addLevel(close,0);lod.addLevel(model(m.id,false),Math.max(1600,m.distance*3),.12)
   group.add(lod);installed.push({...m,y,lod})
 }
 group.userData.landmarks=installed
 return installed[0].y+installed[0].height
}
