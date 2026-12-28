import {paintName} from './brand.js'
import * as T from 'three'
// Printed side panels, repeated within one ramp scene.
export function livery(root,kind,x,y,z,width,height){
 const c=document.createElement('canvas');c.width=768;c.height=192
 const f=c.getContext('2d'),fuel=kind==='JET A-1'
 f.fillStyle=fuel?'#f3f2e9':'#00595c';f.fillRect(0,0,768,192)
 if(!fuel){
   paintName(f,36,24,506,99,'light')
   f.fillStyle='#b6fff2';f.font='bold 26px Arial';f.fillText('C A T E R I N G    /    F L I G H T   K I T C H E N',41,163)
 }else{
   f.fillStyle='#213445';f.font='italic bold 112px Arial';f.fillText(kind,32,125)
   f.font='bold 31px monospace';f.fillText('AVIATION FUEL   •   1863',39,167)
   f.translate(647,96);f.rotate(Math.PI/4);f.fillStyle='#d23a1d';f.fillRect(-64,-64,128,128)
   f.strokeStyle='#fff';f.lineWidth=3;f.strokeRect(-58,-58,116,116)
   f.rotate(-Math.PI/4);f.fillStyle='#fff';f.font='bold 51px Arial';f.fillText('3',-14,22)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshStandardMaterial({map,roughness:.64})
 for(const j of [-1,1]){
   const sign=new T.Mesh(new T.PlaneGeometry(width,height),mat)
   sign.position.set(x,y,z*j);sign.rotation.y=j<0?Math.PI:0;root.add(sign)
 }
}
export function hoseMesh(hose,rubber,pts){
 const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
 const m=new T.Mesh(new T.TubeGeometry(curve,48,.061,10,false),rubber)
 hose.add(m)
}

// Match the visible wing surface after an asynchronous aircraft swap, rather
// than tying the coupling to the height of a particular fuselage.
export function fuelCoupling(jet,apron,hose,points,material){
 let version=-1
 return ()=>{
   if(jet.children.length===version)return
   version=jet.children.length
   jet.updateWorldMatrix(true,true)
   const skins=[]
   for(const obj of jet.children)if(obj!==apron&&obj.visible)obj.traverseVisible(o=>{if(o.isMesh)skins.push(o)})
   const ray=new T.Raycaster()
   const up=new T.Vector3(0,1,0).transformDirection(apron.matrixWorld)
   const point=new T.Vector3()
   let contact=null
   for(const z of [3.3,2.1,1.2,0,-1.4,-2.5]){
     point.set(1.5,1,z);hose.localToWorld(point)
     ray.set(point,up)
     const hit=ray.intersectObjects(skins,false).find(h=>h.distance>1.4&&h.distance<10)
     if(hit){contact=hose.worldToLocal(hit.point);break}
   }
   for(const m of [...hose.children]){m.geometry.dispose();m.removeFromParent()}
   hose.userData.connected=!!contact
   if(!contact)return
   const {x,y,z}=contact
   hoseMesh(hose,material,[...points.slice(0,-1),[x,y-.55,z],[x,y-.12,z]])
   for(const [radius,h,offset] of [[.106,.24,.16],[.171,.089,.047]]){
     const coupling=new T.Mesh(new T.CylinderGeometry(radius,radius,h,16),material)
     coupling.position.set(x,y-offset,z)
     hose.add(coupling)
   }
 }
}
