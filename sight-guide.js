import {statueMesh} from './sculpture.js'
import {model as landmarkModel} from './landmarks.js'
import {portraitMesh,portrait} from './giza.js'
import {prepareModel} from './models.js'
import * as T from 'three'
import {study} from './sight-models.js'
import {needsMap,regionAssets,meshUrl} from './stream.js'
import {nearest,sights} from './sights.js'

function viewer(canvas){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,2.14,.1,200000)
 const light=new T.DirectionalLight(0xffefd8,2.7)
 light.position.set(4,6,3);scene.add(light,new T.HemisphereLight(0xe5f4ff,0x917c77,1.7))
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(514,240,false)
 let model,angle=.52,tilt=.36,dist=1,drag
 const draw=()=>{
   if(!model)return
   const r=dist*Math.cos(tilt)
   camera.position.set(r*Math.sin(angle),dist*Math.sin(tilt),r*Math.cos(angle))
   camera.lookAt(0,0,0)
   renderer.render(scene,camera)
 }
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,tilt]
 }
 canvas.onpointermove=e=>{
   if(!drag)return
   angle=drag[2]-(e.clientX-drag[0])*.023
   tilt=Math.max(.02,Math.min(1.53,drag[3]+(e.clientY-drag[1])*.016));draw()
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')angle+=e.key==='ArrowRight'?-.25:.25
   else tilt=Math.min(1.53,Math.max(.02,tilt+(e.key==='ArrowDown'?-.16:.16)))
   draw()
 }
 let ticket=0
 return async id=>{
   const seq=++ticket
   canvas.dataset.sculpture='false'
   if(model){
     const materials=new Set()
     model.traverse(o=>{if(!o.userData.sharedGeometry)o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.material)materials.add(o.material)})
     for(const m of materials){m.map?.dispose();m.dispose()}
     scene.remove(model);model=null
   }
   if(!id)return
   const asset={sphinx:'gizaRoyal',rio:'christRio',liberty:'libertyHead',
     petra:'petraTreasury',taj:'tajMahal',abusimbel:'abuSimbel'}[id]
   if(asset&&meshUrl(asset)){
     renderer.clear()
     const sculpture=await (id==='sphinx'?portraitMesh(prepareModel):
       prepareModel(asset).then(g=>id==='liberty'||id==='rio'?statueMesh(id,g):
         new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide})))
     ).catch(()=>null)
     if(seq!==ticket){sculpture?.material.map?.dispose();sculpture?.material.dispose();return}
     if(sculpture){
       sculpture.userData.sharedGeometry=true
       model=id==='liberty'?landmarkModel(id,true,true):new T.Group()
       model.add(sculpture)
       canvas.dataset.sculpture='true'
     }
   }
   model??=study(id)
   const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3())
   model.position.sub(bounds.getCenter(new T.Vector3()))
   scene.add(model)
   const wide=['wall','inca','alps','fuji'].includes(id)
   angle=wide?.17:.52;tilt=wide?.43:size.y>size.x*1.7?.18:.37
   dist=Math.max(size.y*2.15+Math.max(size.z,size.x)*.66,Math.hypot(size.x,size.z)*(wide?1.03:1.22))
   if(id==='rio'&&canvas.dataset.sculpture==='true'){
     angle=.21;tilt=.045;dist=85;model.position.y=-19
   }
   if(id==='liberty'){angle=.22;tilt=.08;dist=210}
   if(id==='sphinx'){angle=.83;tilt=.12;dist=82;model.position.z-=5}
   camera.near=dist*.01;camera.far=dist*4;camera.updateProjectionMatrix()
   draw()
 }
}
export function sightseeing(inspect){
 const panel=document.createElement('aside')
 panel.id='sight';panel.hidden=true
 panel.innerHTML='<button id="sightCaption" aria-expanded="true"><small></small><strong></strong><span></span><b>−</b></button><section><canvas tabindex="0" aria-label="拖曳或使用方向鍵旋轉地標模型"></canvas><p></p><nav id="sightPlaces"></nav><small>3D 示意模型　·　拖曳旋轉</small></section>'
 document.getElementById('game').append(panel)
 const button=document.createElement('button')
 button.id='sightSwitch';button.title='飛越景點導覽'
 document.getElementById('lineSwitch').after(button)
 const find=selector=>panel.querySelector(selector),cap=find('button')
 const photoTools=document.createElement('div')
 photoTools.id='gizaTools';photoTools.hidden=true
 photoTools.innerHTML='<button id="gizaClose">人面特寫</button><button id="gizaWide">全景</button><button id="gizaPhoto">實景照</button>'
 const photo=document.createElement('img')
 photo.id='gizaReference';photo.hidden=true;photo.alt='吉薩獅身人面像頭部實景，攝影 turizm-art'
 find('canvas').after(photo,photoTools)
 function reference(on){
   if(on&&!photo.hasAttribute('src'))photo.src=portrait
   photo.hidden=!on;find('canvas').hidden=on
   find('#gizaPhoto').textContent=on?'3D 模型':'實景照'
   find('section small').textContent=on?'實景攝影 turizm-art · CC BY 3.0':'3D 示意模型　·　拖曳旋轉'
 }
 find('#gizaPhoto').onclick=()=>reference(photo.hidden)
 find('#gizaClose').onclick=()=>inspect(true)
 find('#gizaWide').onclick=()=>inspect(false)
 let active,flight,enabled=true,fold=false,show,last=0,shown,previousView,compact
 function layout(){
   panel.hidden=!enabled||!active
   button.setAttribute('aria-pressed',String(enabled));button.textContent='景點 '+(enabled?'ON':'OFF')
   find('section').hidden=fold
   cap.setAttribute('aria-expanded',String(!fold));find('b').textContent=fold?'＋':'−'
   if(panel.hidden||fold)return
   if(!show)show=viewer(find('canvas'))
   if(shown===active)return
   const site=shown=active
   reference(false)
   photoTools.hidden=!['sphinx','liberty','rio'].includes(site.id)
   find('#gizaPhoto').hidden=site.id!=='sphinx'
   find('#gizaClose').textContent=site.id==='sphinx'?'人面特寫':'雕像特寫'
   const caption=find('section small')
   const draw=()=>{
     if(shown!==site)return
     show(site.id)
     caption.textContent='3D 示意模型　·　拖曳旋轉'
   }
   if(['wall','inca','fuji','alps','rio'].includes(site.id)&&needsMap(site.id)){
     show(null)
     caption.textContent='載入地形中…'
     regionAssets(site.id).then(draw).catch(()=>{
       if(shown!==site)return
       caption.textContent='地形暫時無法載入，收合再展開即可重試'
       shown=null
     })
   }else draw()
 }
 button.onclick=()=>{enabled=!enabled;if(enabled)fold=false;layout()}
 cap.onclick=()=>{fold=!fold;layout()}
 layout()
 return (s,view,now,blocked)=>{
   const changed=s!==flight
   if(!changed&&view===previousView&&now-last<220&&!blocked&&!s.ops?.com)return
   flight=s;last=now
   const small=innerWidth<940||innerHeight<720
   const collapse=small&&compact!==small||view===1&&view!==previousView
   compact=small;previousView=view
   const match=enabled&&!blocked&&nearest(s,active)
   if(s.nav?.tour)s.trackingSight=match?.site?.id
   if(!match){
     if(!panel.hidden)panel.hidden=true
     if(active){active=null;shown=null;show?.(null)}
     return
   }
   const {site,distance,clock}=match
   if(active!==site||changed||panel.hidden||collapse){
     active=site;fold=innerWidth<940||innerHeight<720||view===1
     find('small').textContent=site.city+'　/　'+site.country
     find('strong').textContent=site.title
     find('p').textContent=site.info
     const local=site.key?sights.filter(q=>q.key===site.key):[]
     const chooser=find('nav');chooser.replaceChildren();chooser.hidden=local.length<2
     if(!chooser.hidden)for(const q of local){
       const el=document.createElement('button');el.dataset.point=q.id
       el.textContent=q.title.replace('金字塔','').replace('雪梨','')
       el.setAttribute('aria-pressed',q===site)
       el.onclick=()=>{s.focusSight=q.id;last=-Infinity}
       chooser.append(el)
     }
     layout()
   }
   const text=distance<100?'正在飛越':clock+' 點鐘方向　'+(distance/1000).toFixed(1)+' km'
   if(find('span').textContent!==text)find('span').textContent=text
 }
}
