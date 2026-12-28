import {streets} from './streets.js'
import {architecture} from './architecture.js'
import {excavation} from './giza-ruins.js'
import {ridge} from './roof-detail.js'
import {binary} from './stream.js'
import {wallGrid,relief} from './window-grid.js'
import {paintWalls} from './facades.js'
import {neighborhoods,roofFinish} from './neighborhood.js'
import {batchBoxes} from './airside.js'
import {plant} from './forest.js'
import * as T from 'three'
import {atlas} from './atlas.js'
import {finals} from './finals.js'
import grass from './assets/materials/turf.jpg'
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const repeating=t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function walls(){
 const c=canvas(2048,576),lit=canvas(2048,576)
 paintWalls(c,lit)
 const map=repeating(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace
 const material=new T.MeshLambertMaterial({map,vertexColors:true})
 material.emissiveMap=repeating(new T.CanvasTexture(lit))
 material.emissiveMap.colorSpace=T.SRGBColorSpace
 material.emissive.set(0xffe7c8)
 material.userData.extra=material.emissiveMap
 return material
}
function scenery(group,key,{buildings,roads,water,trees,outlines=[],courts={}},height,rand,u){
 const span=['kawagoe','kumamoto','rome','rio'].includes(key)?10800:24000
 const c=canvas(3072),g=c.getContext('2d')
 const pixels=c.width/span
 g.translate(c.width/2,c.height/2);g.scale(pixels,pixels)
 function trace(p,i=0){
   g.beginPath();g.moveTo(p[i]/2,p[i+1]/2)
   for(i+=2;i<p.length;i+=2)g.lineTo(p[i]/2,p[i+1]/2)
 }
 const forest=[]
 g.fillStyle='#1a351b67'
 for(const t of trees){
   trace(t);g.fill()
   if(forest.length>=10000)continue
   let l=Infinity,r=-Infinity,b=r,a=l
   for(let j=0;j<t.length;j+=2){l=Math.min(l,t[j]/2);r=Math.max(r,t[j]/2);a=Math.min(a,t[j+1]/2);b=Math.max(b,t[j+1]/2)}
   for(let j=0;j<Math.min(260,(r-l)*(b-a)/230);j++){
     const x=l+rand()*(r-l),z=a+rand()*(b-a)
     if(g.isPointInPath(c.width/2+x*pixels,c.width/2+z*pixels))forest.push([x,z,height(x,z)])
   }
 }
 // Overlapping vector tiles must not accumulate multiple coats of water.
 g.save()
 if(key==='kix'){
   // Fade the local water overlay well inside the common Osaka Bay coverage.
   const fade=g.createRadialGradient(430,-200,1250,430,-200,2650)
   fade.addColorStop(0,'#25485990');fade.addColorStop(1,'#25485900')
   g.fillStyle=fade
 }else g.fillStyle=key==='online'?'#22445653':'#254859b3'
 g.beginPath()
 for(const p of water){
   g.moveTo(p[0]/2,p[1]/2)
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i]/2,p[i+1]/2)
   g.closePath()
 }
 g.fill();g.restore()
 g.lineJoin=g.lineCap='round'
 for(const p of roads){
   const [w,k]=p;trace(p,2)
   g.strokeStyle=k===2?'#284c60be':k?'#463e32ba':'#34332fa6';g.lineWidth=w+3;g.stroke()
   g.strokeStyle=k===2?'#436479':k?'#867969':'#9d9c97';g.lineWidth=w;g.stroke()
   if(!k&&w>10){g.lineWidth=1.5;g.strokeStyle='#e3d5aa';g.stroke()}
 }
 const ruins=new T.Group(),ruin=new T.MeshLambertMaterial({color:0x968b75})
 const site=key==='giza'?excavation(group,group.userData.landmarks?.find(o=>o.id==='sphinx')):null
 const batches=new Map(),mat=walls()
 roofFinish(mat,u)
 const details=group.userData.architecture
 const nearby=neighborhoods(group,g,outlines,height,mat,key==='rio'?135:0)
 // Ground coordinates in the packed source use half metres.
 for(let bi=0;bi<buildings.length;bi++){
   const p=buildings[bi]
   const [,min]=p,x=p[2]/2,z=p[3]/2
   if(group.userData.onAirfield?.(p))continue
   // The necropolis contains mapped tombs and low ruins, not apartment blocks.
   const ruinsZone=key==='giza'&&Math.hypot(x,z)<1130&&x<560
   const h=ruinsZone?Math.max(min+.75,1.2+Math.abs(x*13+z*17)%32*.077):p[0]
   if(group.userData.landmarks?.some(site=>{
     const d=Math.hypot(x-site.x,z-site.z)
     if(site.id==='bridge')return false
     if(site.id==='opera'&&d<245){
       let l=x,r=x,t=z,b=z
       for(let j=4;j<p.length;j+=2){
         l=Math.min(l,p[j]*.5);r=Math.max(r,p[j]*.5)
         t=Math.min(t,p[j+1]*.5);b=Math.max(b,p[j+1]*.5)
       }
       if(l<43&&r>-43&&t<86&&b>-86)return true
     }
     if(site.id==='dubai')return h>130&&d<185
     return d<({opera:108,liberty:44,giza:178,khafre:165,menkaure:85,sphinx:74,angkor:125,athens:95,paris:98}[site.id]||28)
   }))continue
   const tower=group.userData.tower101
   // Remove overlapping tall shell/parts only. Keep the mapped mall below.
   if(tower&&h>90&&Math.hypot(x-tower.at[0],z-tower.at[1])<155){
     let x0=x,x1=x,z0=z,z1=z
     for(let j=4;j<p.length;j+=2){
       x0=Math.min(x0,p[j]*.5);x1=Math.max(x1,p[j]*.5)
       z0=Math.min(z0,p[j+1]*.5);z1=Math.max(z1,p[j+1]*.5)
     }
     if(Math.hypot((x0+x1)*.5-tower.at[0],(z0+z1)*.5-tower.at[1])<56)continue
   }
   const clear={rome:118,taj:78,rio:135,maya:56,petra:52,wall:38}[key]
   if(clear){
     let left=x,right=x,north=z,south=z
     for(let q=4;q<p.length;q+=2){
       left=Math.min(left,p[q]*.5);right=Math.max(right,p[q]*.5)
       north=Math.min(north,p[q+1]*.5);south=Math.max(south,p[q+1]*.5)
     }
     if(left<clear&&right>-clear&&north<clear&&south>-clear)continue
   }
   if(ruinsZone){
     // Reuse the surveyed perimeter, leaving a broken parapet instead of
     // covering an excavated court with a uniform residential roof.
     for(let a=2;a<p.length;a+=2){
       const b=a+2===p.length?2:a+2,A=p[a]/2,B=p[a+1]/2
       site.edge(A,B,p[b]/2-A,p[b+1]/2-B,height,h)
     }
     continue
   }
   if(key==='inca'&&Math.hypot(x,z)<510){
     for(let q=2;q<p.length;q+=2){
       const end=q+2===p.length?2:q+2
       const sx=p[q]/2,sz=p[q+1]/2,dx=p[end]/2-sx,dz=p[end+1]/2-sz
       const len=Math.hypot(dx,dz),n=Math.ceil(len/3.5)
       for(let i=0;i<n;i++){
         const xx=sx+dx*(i+.5)/n,zz=sz+dz*(i+.5)/n
         const wall=new T.Mesh(new T.BoxGeometry(.65,3+rand()*2,len/n+.23),ruin)
         wall.position.set(xx,height(xx,zz)-.36,zz);wall.rotation.y=Math.atan2(dx,dz)
         ruins.add(wall)
       }
     }
     continue
   }
   const cell=1650,i=Math.floor(x/cell),j=Math.floor(z/cell),k=i+':'+j+':'+(h>18)
   if(!batches.has(k))batches.set(k,{v:[],uv:[],rgb:[],ix:[],ends:[],x:(i+.5)*cell,z:(j+.5)*cell,range:h>18?11800:4900})
   const {v,uv,rgb,ix,ends}=batches.get(k),ring=[]
   let low=Infinity,top=-Infinity
   for(let a=2;a<p.length;a+=2){
     const x=p[a]/2,z=p[a+1]/2,y=height(x,z)
     low=Math.min(low,y);top=Math.max(top,y);ring.push(new T.Vector2(x,z))
   }
   const base=v.length/3,y=top+h
   const shade=.73+rand()*.39
   const color=new T.Color([0x948e83,0x83909a,0xb3aea0,0x737478,0xb5b5ae,0x95786a][Math.floor(rand()*6)])
   const holes=(courts[bi]||[]).map(q=>{
     const pts=[]
     for(let n=0;n<q.length;n+=2)pts.push(new T.Vector2(q[n]/2,q[n+1]/2))
     return pts
   })
   const footprint=()=>{
     trace(p,2)
     for(const hole of holes){
       g.moveTo(hole[0].x,hole[0].y)
       for(const v of hole)g.lineTo(v.x,v.y)
       g.closePath()
     }
   }
   g.save()
   // Project the whole silhouette, including the gap between roof and base.
   const dx=-.64*h,dz=-.45*h
   if(h>12){
     g.beginPath()
     for(let i=0;i<ring.length;i++){
       const a=ring[i],b=ring[(i+1)%ring.length]
       if((b.y-a.y)*dx-(b.x-a.x)*dz<=0)continue
       g.moveTo(a.x,a.y);g.lineTo(a.x+dx,a.y+dz)
       g.lineTo(b.x+dx,b.y+dz);g.lineTo(b.x,b.y);g.closePath()
     }
     g.fillStyle='#10172675';g.fill()
   }
   g.translate(dx,dz);footprint()
   g.fillStyle='#0d172577';g.fill('evenodd');g.restore()
   footprint();g.fillStyle='#a09b90b0';g.fill('evenodd')
   const faces=T.ShapeUtils.triangulateShape(ring,holes)
   const loops=[ring,...holes]
   for(const loop of loops)for(const a of loop){v.push(a.x,y,a.y);uv.push(a.x/18-2048,a.y/18);rgb.push(color.r,color.g,color.b)}
   if(holes.length||!ridge(ring,base,y,h,color,batches.get(k),key)){
     for(const t of faces)ix.push(base+t[2],base+t[1],base+t[0])
     if(h>=7)details.roof(ring,y,holes)
   }
   // MVT interior rings have opposite winding, so their walls face the courtyard.
   for(const ring of loops)for(let a=0;a<ring.length;a++){
     const b=ring[a],d=ring[(a+1)%ring.length],l=b.distanceTo(d)
     const offset=v.length/3,down=low+min-(min?0:1.2)
     v.push(b.x,down,b.y,d.x,down,d.y,d.x,y,d.y,b.x,y,b.y)
     const levels=Math.max(1,Math.round((h-min)/(h>35?4.05:3.4)))
     const grid=wallGrid(uv,l,levels,x,z)
     if(!min)details.wall(b.x,b.y,d.x,d.y,down,y,levels,x,z)
     for(let f=0;f<4;f++){const tone=shade*(f<2?.58:1);rgb.push(tone,tone*.975,tone*.94)}
     ix.push(offset,offset+2,offset+1,offset,offset+3,offset+2)
     if(bi<850&&h>=10&&Math.abs(x)<1700&&Math.abs(z)<1700&&v.length<340000)
       relief(batches.get(k),b,d,low+min,y,levels,grid)
   }
   ends.push(ix.length)
 }
 if(ruins.children.length){batchBoxes(ruins);group.add(ruins)}
 const chunks=[]
 for(const {v,uv,rgb,ix,ends,x,z,range} of batches.values()){
   const geo=new T.BufferGeometry()
   for(const [attr,arr,n] of [['position',v,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(attr,new T.Float32BufferAttribute(arr,n))
   geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere()
   const obj=new T.Mesh(geo,mat);obj.userData.building=true;group.add(obj);chunks.push({obj,x,z,range,ends})
 }
 streets(group,roads,forest)
 if(forest.length)plant(group,forest,rand,chunks)
 group.userData.city=cam=>{
   nearby(cam);details.update(cam);site?.update(cam)
   mat.emissiveIntensity=.68*u.night.value
   for(const {obj,x,z,range,ends} of chunks){
     const d=Math.hypot(cam.x-x,cam.z-z,cam.y*.6)
     obj.visible=d<range
     if(ends&&obj.visible){
       // Descending footprint importance. Distant roof outlines persist in the surface overlay.
       const fraction=Math.max(.18,Math.min(1,(range===4900?2250:5800)/Math.max(d,1))**2)
       obj.geometry.setDrawRange(0,ends[Math.ceil(ends.length*fraction)-1])
     }
   }
 }
 const map=new T.CanvasTexture(c);map.flipY=false;map.anisotropy=4
 u.overlay.value=map;u.extent.value=span
}
export function addCity(group,key,height,rand,u){
 for(const name of ['overlay','detailMap','closeUp','pathMap','inset'])u[name]={value:null}
 for(const name of ['closeRect','pathRect','insetRect'])u[name]={value:new T.Vector3(0,0,1)}
 u.extent={value:0}
 const data=group.userData,entry=atlas[key];data.version=0
 if(entry||key==='online')data.architecture=architecture(group,key)
 if(!entry)return
 const load=(src,cb)=>{const t=new T.TextureLoader().load(src,()=>{cb?.();data.version++});t.flipY=false;t.anisotropy=4;return t}
 u.detailMap.value=repeating(load(grass))
 data.dispose=()=>{data.closed=true;for(const k of ['overlay','detailMap','closeUp','pathMap','inset'])u[k].value?.dispose()}
 data.ready=(async()=>{
   const region=key==='online'?entry[0]:typeof entry[0]==='string'?JSON.parse(new TextDecoder().decode(await binary(entry[0]))):await new Response(new Blob([entry[0]]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
   if(key==='online')await Promise.resolve()
   if(data.closed)return
   if(entry[1])u.closeUp.value=load(entry[1],()=>u.closeRect.value.fromArray(entry[2]||region.bounds))
   const path=entry[3]||finals[key]
   if(entry[4])u.inset.value=load(entry[4][0],()=>u.insetRect.value.fromArray(entry[4][1]))
   if(path)u.pathMap.value=load(path[0],()=>u.pathRect.value.fromArray(path[1]))
   scenery(group,key,region,height,rand,u);data.version++
 })().catch(e=>console.warn('區域細節未載入',key,e))
}
