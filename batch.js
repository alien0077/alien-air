// One draw per paint finish. Preserve independent joints and Blender LODs.
import * as T from 'three'
export function bakeAirframe(root,moving,mapped=false){
 const joints=new Set(moving.map(p=>p.a))
 const byMaterial=new Map(),lines=[]
 root.updateMatrixWorld(true)
 function visit(group){
   for(const obj of group.children){
     if(joints.has(obj)||obj.isLOD)continue
     if(obj.isGroup){
       if(!moving.some(p=>p.strut===obj||p.door===obj))visit(obj)
     }else if(obj.isLine)lines.push(obj)
     else if(obj.isMesh&&(!obj.material.map||mapped&&obj.geometry.attributes.uv)&&obj.material.isMeshStandardMaterial){
       if(!byMaterial.has(obj.material))byMaterial.set(obj.material,[])
       byMaterial.get(obj.material).push(obj)
     }
   }
 }
 visit(root)
 for(const [mat,parts] of byMaterial){
   if(parts.length<2)continue
   const pts=[],normals=[],indices=[],uv=[]
   for(const part of parts){
     const g=part.geometry,base=pts.length/3
     g.applyMatrix4(part.matrixWorld)
     if(mat.map)for(const v of g.attributes.uv.array)uv.push(v)
     for(const v of g.attributes.position.array)pts.push(v)
     for(const v of g.attributes.normal.array)normals.push(v)
     for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)indices.push(base+(g.index?g.index.array[i]:i))
     part.removeFromParent();g.dispose()
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setIndex(indices)
   root.add(new T.Mesh(g,mat))
 }
 if(lines.length){
   const g=new T.BufferGeometry(),pts=[]
   for(const line of lines){
     pts.push(...line.geometry.attributes.position.array)
     line.removeFromParent();line.geometry.dispose()
     if(line!==lines[0])line.material.dispose()
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   const lod=new T.LOD()
   lod.addLevel(new T.LineSegments(g,lines[0].material),0)
   lod.addLevel(new T.Group(),170,.12)
   root.add(lod)
 }
}
