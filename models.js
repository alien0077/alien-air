import * as T from 'three'
import parts from './assets/models/parts.bin'
import {finish} from './finish.js'
import detail from './assets/models/detail8.json'
import info from './assets/models/parts.json'
import {binary,meshUrl} from './stream.js'
const loading=new Map()
function prepare(name){
 if(cache.has(name))return Promise.resolve(cache.get(name))
 if(!loading.has(name))loading.set(name,binary(meshUrl(name)).then(bytes=>decode(name,bytes)).finally(()=>loading.delete(name)))
 return loading.get(name)
}
export function prepareModel(name){if(meshUrl(name))return prepare(name)}
const cache=new Map()
function decode(name,chunk){
 const [start,count,length,scale=1]=detail[name]||info[name],g=new T.BufferGeometry()
 const bytes=chunk||parts,offset=chunk?0:start
 const source=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const pos=[],normal=[],color=[],uv=[],c=new T.Color()
 for(let i=0;i<count;i++){
   const p=offset+16*i
   for(let j=0;j<3;j++){
     pos.push(source.getInt16(p+2*j,true)*.001*scale)
     normal.push(source.getInt8(p+6+j)/127)
   }
   c.setRGB(bytes[p+9]/255,bytes[p+10]/255,bytes[p+11]/255,T.SRGBColorSpace)
   color.push(c.r,c.g,c.b)
   uv.push(.001*source.getInt16(p+12,true),.001*source.getInt16(p+14,true))
 }
 for(const [key,list,n] of [['position',pos,3],['normal',normal,3],['color',color,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(list,n))
 g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,bytes.byteOffset+offset+16*count,length),1))
 cache.set(name,g);return g
}
const precision=finish(new T.MeshStandardMaterial({vertexColors:true,metalness:.53,roughness:.3,side:T.DoubleSide}),'steel')
const front=finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.51,side:T.DoubleSide}),'panel')
const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.46,roughness:.4,side:T.DoubleSide})
const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,side:T.DoubleSide})
export function asset(parent,name,x=0,y=0,z=0,scale=1,range=140,low=null){
 const later=cache.has(name)?null:prepareModel(name)
 const obj=new T.Mesh(later?new T.BufferGeometry():cache.get(name)||decode(name),name.startsWith('deck')?front:detail[name]?precision:name==='bypass'||name.startsWith('fan')?metal:solid)
 if(later)later.then(g=>{obj.geometry=g;window.dispatchEvent(new Event('alien-air-mesh'))}).catch(e=>console.warn('模型未載入',name,e.message))
 obj.castShadow=obj.receiveShadow=true
 const lod=new T.LOD()
 lod.addLevel(obj,0);lod.addLevel(low||new T.Group(),range,.09)
 lod.name=name;lod.position.set(x,y,z);lod.scale.setScalar(scale);parent.add(lod)
 return lod
}
export function tyre(parent,x,y,z,r){
 const low=new T.Mesh(new T.CylinderGeometry(1,1,.72,12),new T.MeshLambertMaterial({color:0x24272a}))
 low.rotation.z=Math.PI/2
 return asset(parent,'wheel',x,y,z,r,98*r,low)
}
