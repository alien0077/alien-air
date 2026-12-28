// Keep excavated outlines open. Cluster by location for culling and switch to
// one uninterrupted segment per edge at altitude instead of drawing each stone.
import * as T from 'three'
export function excavation(group,sphinx){
 const cells=new Map(),box=new T.BoxGeometry(),matrix=new T.Object3D()
 const mat=new T.MeshStandardMaterial({roughness:.95,color:0xe0c7a3})
 function edge(x,z,dx,dz,y,h){
   const len=Math.hypot(dx,dz)
   if(len<.7)return
   const u=x+dx/2,v=z+dz/2
   if(sphinx&&Math.hypot(u-sphinx.x,v-sphinx.z)<55)return
   const key=Math.floor(u/268)+':'+Math.floor(v/268)
   if(!cells.has(key))cells.set(key,{x:(Math.floor(u/268)+.5)*268,z:(Math.floor(v/268)+.5)*268,edges:[]})
   cells.get(key).edges.push({x,z,dx,dz,y,h,len})
 }
 function build(cell,detail){
   const count=len=>detail?Math.ceil(len/4.7):1
   const out=new T.InstancedMesh(box,mat,cell.edges.reduce((s,e)=>s+count(e.len),0))
   const tint=new T.Color()
   let index=0
   for(const {x,z,dx,dz,y,h,len} of cell.edges){
     const n=count(len)
     for(let i=0;i<n;i++){
       const t=(i+.5)/n,u=x+t*dx,v=z+t*dz
       const noise=Math.abs(Math.sin(u*27.11+v*15.31))
       const rise=h*(detail?.33+.57*noise:.69)
       matrix.position.set(u,y(u,v)+(rise-1)*.5,v)
       matrix.rotation.set(0,Math.atan2(dx,dz),detail?(noise-.5)*.11:0)
       matrix.scale.set(Math.min(2.7,.86+len*.054),rise+1,len/n+.04)
       matrix.updateMatrix()
       out.setMatrixAt(index,matrix.matrix)
       out.setColorAt(index++,tint.setScalar(.61+.27*noise))
     }
   }
   out.computeBoundingSphere();group.add(out)
   return out
 }
 function update(cam){
   for(const cell of cells.values()){
     const d=Math.hypot(cam.x-cell.x,cam.z-cell.z,cam.y*.72)
     const fine=d<(cell.near?.visible?416:380)
     if(fine&&!cell.near)cell.near=build(cell,true)
     if(!fine&&!cell.far)cell.far=build(cell,false)
     if(cell.near)cell.near.visible=fine
     if(cell.far)cell.far.visible=!fine&&d<4150
   }
 }
 return {edge,update}
}
