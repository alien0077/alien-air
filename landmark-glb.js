import sceneModels from './assets/scene-models.json' with {type:'json'}
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

const loader=new GLTFLoader()
const cache=new Map()
const LM_FILES=new Set(sceneModels.landmarks)

export function hasLandmarkGlb(id){return LM_FILES.has(id)}

export function loadLandmarkGlb(id,target,parent,onReplace){
 if(!LM_FILES.has(id))return false
 const attach=gltf=>{
   if(parent?.userData?.closed)return
   const root=gltf.scene.clone(true)
   root.traverse(o=>{
     if(o.isMesh){
       o.castShadow=o.receiveShadow=true
       const mats=Array.isArray(o.material)?o.material:[o.material]
       for(const m of mats)if(m){m.side=T.DoubleSide;m.needsUpdate=true}
     }
   })
   const box=new T.Box3().setFromObject(root)
   root.position.y=-box.min.y
   onReplace?.()
   target.add(root)
   if(parent?.userData)parent.userData.version=(parent.userData.version||0)+1
   window.dispatchEvent(new Event('alien-air-mesh'))
 }
 const cached=cache.get(id)
 if(cached)attach(cached)
 else loader.load('./glb/landmarks/'+id+'.glb',gltf=>{cache.set(id,gltf);attach(gltf)},undefined,e=>console.warn('Landmark GLB load failed',id,e))
 return true
}
