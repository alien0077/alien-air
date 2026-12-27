import * as T from 'three'
// Keep the DEM samples and smooth normals on both sides of a patch border.
export function terrainPatches(parent,geo,res,material){
 const edge=Math.min(64,res)
 for(let j=0;j<res;j+=edge)for(let i=0;i<res;i+=edge){
   const patch=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(geo.attributes)){
     const n=attr.itemSize,buffer=new Float32Array(n*(edge+1)**2)
     for(let y=0;y<=edge;y++){
       const start=((j+y)*(res+1)+i)*n
       buffer.set(attr.array.subarray(start,start+(edge+1)*n),y*(edge+1)*n)
     }
     patch.setAttribute(name,new T.BufferAttribute(buffer,n))
   }
   const indices=new Uint16Array(edge*edge*6)
   let k=0
   for(let y=0;y<edge;y++)for(let x=0;x<edge;x++){
     const a=y*(edge+1)+x,b=a+edge+1
     indices[k++]=a;indices[k++]=b;indices[k++]=a+1
     indices[k++]=b;indices[k++]=b+1;indices[k++]=a+1
   }
   patch.setIndex(new T.BufferAttribute(indices,1))
   patch.computeBoundingSphere()
   const tile=new T.Mesh(patch,material)
   tile.renderOrder=90
   parent.add(tile)
 }
 geo.dispose()
}
