import * as T from 'three'
import {finish} from './finish.js'

// The guide and flight renderer have independent contexts. Share immutable
// geometry, but create a separate material per instance.
export function statueMesh(id,geometry){
 const copper=id==='liberty'
 const material=finish(new T.MeshStandardMaterial({
   vertexColors:true,side:T.DoubleSide,roughness:copper?.68:.89,metalness:copper?.16:0
 }),copper?'patina':'soapstone')
 const mesh=new T.Mesh(geometry,material)
 mesh.name=copper?'Liberty portrait':'Cristo Redentor'
 if(copper)mesh.position.y=76.3
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
