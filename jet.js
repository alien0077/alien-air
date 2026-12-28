import sceneModels from './assets/scene-models.json' with {type:'json'}
import {paintName} from './brand.js'
import {wingFinish} from './wing-finish.js'
import {finish} from './finish.js'
import {meshUrl} from './stream.js'
import {exterior,cabin} from './exterior.js'
import {performanceData} from './performance.js'
import {bakeAirframe} from './batch.js'
import {flightWindows,tailplane,pylon} from './airframe.js'
import {asset} from './models.js'
import {wingSet,bogies} from './surfaces.js'
import * as T from 'three'
import {D} from './physics.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const glbLoader=new GLTFLoader()
const glbCache=new Map()
const GLB_FILES=sceneModels.fleet
export function mesh(parent,geo,mat,x=0,y=0,z=0){
 const obj=new T.Mesh(geo,mat)
 parent.add(obj);obj.position.set(x,y,z);return obj
}
export function box(parent,mat,x,y,z,w,h,l){
 return mesh(parent,new T.BoxGeometry(w,h,l),mat,x,y,z)
}
const paint=(color,metalness=.17,roughness=.42)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
function shell(parent,rings,mat,n=48){
 const g=new T.BufferGeometry(),p=[],uv=[],ix=[]
 rings.forEach(([z,r,y=0,stretch=1,u],j)=>{
   for(let i=0;i<=n;i++){
     const a=i/n*Math.PI*2
     p.push(Math.sin(a)*r,y+Math.cos(a)*r*(Math.cos(a)>0?stretch:1),z);uv.push(i/n,u??j/(rings.length-1))
     const k=p.length/3-1
     if(i&&j)ix.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
   }
 })
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 // UV split across the crown should not leave a specular seam.
 const normal=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
 for(let k=0;k<normal.count;k+=n+1){
   a.fromBufferAttribute(normal,k).add(b.fromBufferAttribute(normal,k+n)).normalize()
   for(const i of [k,k+n])normal.setXYZ(i,a.x,a.y,a.z)
 }
 return mesh(parent,g,mat)
}
function fuselageMaterial(s){
 const model=s.model
 const c=document.createElement('canvas');c.width=4096;c.height=1024
 const ctx=c.getContext('2d')
 for(const side of [-1,1]){
   ctx.save();ctx.translate(0,side===1?0:1024);ctx.scale(1,side)
   const coat=ctx.createLinearGradient(0,0,0,512)
   coat.addColorStop(0,'#fafafa');coat.addColorStop(.45,'#dce0e2');coat.addColorStop(.8,'#bbc4cd');coat.addColorStop(1,'#82939d')
   ctx.fillStyle=coat;ctx.fillRect(0,0,4096,512)
   for(let x=124;x<3900;x+=161){
     ctx.fillStyle='#44515e43';ctx.fillRect(x,0,1.35,512)
     for(let y=0;y<430;y+=5)ctx.fillRect(x+3,y,1.4,1.35)
   }
   for(let y=21;y<380;y+=72)ctx.fillRect(0,y,4096,1)
   for(const x of [1040,2690]){
     ctx.beginPath();ctx.lineWidth=2;ctx.strokeStyle='#344458aa';ctx.roundRect(x,294,178,89,6);ctx.stroke()
     ctx.fillStyle='#344458';ctx.fillRect(x+79,360,20,6)
   }
   ctx.fillStyle='#132f48';ctx.beginPath();ctx.moveTo(0,395);ctx.bezierCurveTo(3800,465,3100,210,3710,-10);ctx.lineTo(4096,-10);ctx.lineTo(4096,512);ctx.lineTo(0,512);ctx.fill()
   ctx.fillStyle='#068e95';ctx.beginPath();ctx.moveTo(250,392);ctx.bezierCurveTo(3250,430,3070,210,3550,-10);ctx.lineTo(3730,-10);ctx.bezierCurveTo(3130,180,3550,505,250,392);ctx.fill()
   ctx.save()
   // Account for the fuselage's unwrapped circumference and the upper cabin.
   const jumbo=s.idx===7,superJ=s.idx===8,upper=jumbo||superJ,narrow=s.width<4
   const x=jumbo?740:superJ?710:690
   const w=jumbo?560:superJ?620:narrow?705:748
   const y=jumbo?42:superJ?48:81
   const h=jumbo?104:superJ?96:113
   if(side<0){ctx.translate(2*x+w,0);ctx.scale(-1,1)}
   paintName(ctx,x,y,w,h)
   ctx.restore();ctx.save()
   if(side<0){ctx.translate(5660,0);ctx.scale(-1,1)}
   ctx.font='bold 31px Arial';ctx.fillText(model.toUpperCase(),2550,197)
   ctx.restore()
   cabin(ctx,s,side)
   ctx.restore()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 map.matrixAutoUpdate=false;map.matrix.set(0,1,0,1,0,0,0,0,1)
 return finish(new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.175,metalness:.12}),'skin')
}
export function makeJet(s){
 const jet=new T.Group(),moving=[],fans=[],lights=[]

 const data=performanceData[s.idx],body=exterior[s.idx]
 const L=s.length,B=s.span/2,r=s.width/2,airbus=s.idx<=2||s.idx===8,narrow=r<2.4
 const white=paint(0xe9f0f5,.14,.28),navy=paint(0x103450,.20,.26),aqua=paint(0x0b909a,.18,.27),dark=paint(0x10212f,.22,.48),steel=paint(0x8e9daa,.68,.24),chromeLip=finish(paint(0xcfd6dc,.88,.13),'steel'),exhaust=finish(paint(0x4b4e54,.72,.32),'steel'),tyre=paint(0x19212b,.04,.82),panel=paint(0xafc0ce,.24,.34)
 const rings=[],wing=wingFinish()
 function section(t){
   const f=Math.max(0,(t-body.taper)/(1-body.taper)),n=Math.max(0,1-t/body.nose)
   if(s.idx>=7){
     // Keep established 747-400 and A380-800 double-deck fuselage profiles
     return [(t-.5)*L,r*(1-.97*f**1.45)*Math.sqrt(1-n*n),r*(.59*f**1.8-.31*n**2),s.idx===7?1+.68*Math.min(1,t/.1)*Math.max(0,Math.min(1,(.405-t)/.125)):1.51,t]
   }
   // Matched to nose-profiles.json: lowered radome tip (-0.30*R) and sleek forward taper
   const fuller=Math.pow(Math.max(0,1-Math.pow(n,1.65)),.54)
   const yNose=-.24*Math.pow(n,1.5)
   return [(t-.5)*L,r*(1-.97*f**1.45)*fuller,r*(.59*f**1.8+yNose),1,t]
 }
 for(let i=0;i<=100;i++)rings.push(section(i/100))
 // Resolve the radome tip while preserving the 1% stations for window panes.
 const nose=Array.from({length:8},(_,i)=>section(.01*(i/8)**2))
 shell(jet,[...nose,...rings.slice(1)],fuselageMaterial(s),72)
 flightWindows(jet,s,rings)
 tailplane(jet,s,{navy,white,panel,aqua},moving)
 for(const side of [-1,1]){
   const lightPos=wingSet(jet,s,side,{white,navy,panel,steel,dark,wing},moving)
   for(const station of (s.idx>=7?[data.station,.635]:[data.station])){
   const outer=station>.5
   const eng=new T.Group();jet.add(eng);eng.position.set(B*station*side,-r*(outer?.57:s.idx>=7?.87:1.01),(outer?.073:-.061)*L)
   const e=body.radius*(s.idx===6?1.16:1)
   pylon(eng,e,steel)
   if(meshUrl('inlet')&&s.mode!=='tour')asset(eng,'inlet',0,0,0,e,68)
   shell(eng,[[-1.55,.93],[-1.1,1],[.3,.99],[.78,.89],[1,.82]].map(([z,x])=>[z*e,x*e]),navy)
   shell(eng,[[-1.34,.99],[-1.55,.96],[-1.61,.91],[-1.6,.83],[-1.48,.795]].map(([z,x])=>[z*e,x*e]),chromeLip,80)
   shell(eng,[[.76,.898],[.91,.861]].map(([z,x])=>[z*e,x*e]),aqua)
   shell(eng,[[e,.82*e],[1.05*e,.61*e],[1.52*e,.51*e]],exhaust)
   shell(eng,[[e*1.51,e*.52],[e*1.52,0]],dark)
   shell(eng,[[e*1.51,e*.26],[e*1.91,0]],exhaust)
   shell(eng,[[-1.56*e,.82*e],[-e,.8*e],[-e,0]],dark)
   const fan=new T.Group();eng.add(fan);fans.push(fan)
   const disk=new T.Mesh(new T.CircleGeometry(.78,32),paint(0x394047))
   disk.rotation.y=Math.PI
   asset(fan,body.fan,0,0,-1.12*e,e,135,disk)
   if(s.idx===6){
     const spin=mesh(fan,new T.ConeGeometry(e*.16,e*.38,16),white,0,0,-1.36*e)
     spin.rotation.x=-Math.PI/2
   }
   for(const z of [-.94,.27,.706]){
     mesh(eng,new T.TorusGeometry((z>.5?.915:z>0?.992:1.002)*e,.007*e,5,56),steel,0,0,z*e)
   }
   const cone=mesh(eng,new T.TorusGeometry(.785*e,.015*e,6,64),steel,0,0,-1.48*e)
   if(s.idx>=3&&s.idx<=6){
     if(meshUrl('chevronNozzle')&&s.mode!=='tour')asset(eng,'chevronNozzle',0,0,0,e,95)
     else{
       const trim=[]
       for(let k=0;k<18;k++){
       const p=(a,z,b)=>[Math.sin(a)*e*b,Math.cos(a)*e*b,z*e],a=k*Math.PI/9
         trim.push(...p(a,1,.82),...p(a+.175,1.22,.761),...p(a+.35,1,.82))
       }
       const g=new T.BufferGeometry()
       g.setAttribute('position',new T.Float32BufferAttribute(trim,3));g.computeVertexNormals();mesh(eng,g,navy)
     }
   }
   }
   // Signature Boeing 777-9 folding wingtip hinge fairing pod at ~89% span
   if(s.idx===6){
     const pod=mesh(jet,new T.CapsuleGeometry(.22,2.2,6,12),panel,side*B*.89,r*.36,.19*L)
     pod.rotation.x=Math.PI/2
   }
   // Signature Boeing 737 MAX AT split-scimitar lower winglet & A380 lower wingtip fence
   if(s.idx===3||s.idx===4||s.idx===8){
     const g=new T.BufferGeometry()
     const x0=side*B*.982,x1=side*B*.998,y0=r*(s.idx===8?.83:.83),y1=r*(s.idx===8?.42:.18),z0=.24*L,z1=.277*L,zt0=.274*L,zt1=.302*L
     g.setAttribute('position',new T.Float32BufferAttribute([
       x0,y0,z0, x0,y0,z1, x1,y1,zt0,
       x0,y0,z1, x1,y1,zt1, x1,y1,zt0
     ],3))
     g.computeVertexNormals()
     const lo=new T.Mesh(g,new T.MeshStandardMaterial({color:0x103450,roughness:.24,metalness:.25,side:T.DoubleSide}))
     jet.add(lo)
   }
   const light=mesh(jet,new T.SphereGeometry(.16),new T.MeshBasicMaterial({color:side>0?0x00ff9e:0xff3024}),...lightPos.toArray())
   lights.push(light)
 }
 // Blender sculpted SATCOM radome pod atop the crown
 if(meshUrl('satcomPod')&&s.mode!=='tour'){
   asset(jet,'satcomPod',0,r*(s.idx===8?1.51:1)-.06,L*.106,r*.34,160)
 }
 // Signature Airbus A321XLR Rear Center Tank (RCT) flush ventral belly fairing
 if(s.idx===1){
   const rct=mesh(jet,new T.BoxGeometry(r*1.56,r*.24,L*.16),panel,0,-r*.92,L*.08)
   rct.scale.set(1,1,1)
 }
 bogies(jet,s,{steel,tyre,dark,white},moving)
 const beacon=mesh(jet,new T.SphereGeometry(.23),new T.MeshBasicMaterial({color:0xff2d13}),0,r*(s.idx===8?1.55:1.04),.03*L)
 for(const m of [navy,white,panel,aqua])finish(m,'paint')
 finish(steel,'steel')
 bakeAirframe(jet,moving)
 jet.traverse(p=>{if(p.isMesh){p.castShadow=true;p.receiveShadow=true}})
 jet.userData={moving,fans,lights,beacon}
 const glbFile=GLB_FILES[s.idx]
 if(glbFile){
   const localMinY=new T.Box3().setFromObject(jet).min.y
   const attach=gltf=>{
     const model=gltf.scene.clone(true)
     const glbGear=[]
     model.traverse(o=>{
       if(o.isMesh){
         const isDecal=o.name.includes('Wordmark')||o.name.includes('TailLogo')
         if(o.name.includes('AlienAirLandingGear')||o.parent?.name?.includes('AlienAirLandingGear')){
           glbGear.push(o)
           o.visible=s.gearPos>.15
         }
         o.castShadow=!isDecal;o.receiveShadow=!isDecal
         const mats=Array.isArray(o.material)?o.material:[o.material]
         for(const m of mats)if(m){
           m.side=T.DoubleSide
           if(isDecal){
             m.transparent=true;m.depthWrite=false;m.alphaTest=.06
             m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2
             if(m.map){m.map.anisotropy=8;m.map.colorSpace=T.SRGBColorSpace}
           }
           m.needsUpdate=true
         }
       }
     })
     jet.userData.glbGear=glbGear
     // Hide all procedural tube airframe & gear meshes (keep lights/beacon intact)
     for(const c of [...jet.children])if(c!==beacon&&c!==jet.userData.apron?.root&&!lights.includes(c))c.visible=false
     // Align GLB wheel bottoms to local runway datum (measured at origin before world placement!)
     const glbBox=new T.Box3().setFromObject(model)
     model.position.y=localMinY-glbBox.min.y
     jet.add(model)
     window.dispatchEvent(new Event('alien-air-mesh'))
   }
   const cached=glbCache.get(glbFile)
   if(cached)attach(cached)
   else glbLoader.load('./glb/'+glbFile,gltf=>{glbCache.set(glbFile,gltf);attach(gltf)},undefined,e=>console.error('GLB_ERR',glbFile,e))
 }
 return jet
}
