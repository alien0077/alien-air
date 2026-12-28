import {project} from './aerial.js'
import * as T from 'three'
import concrete from './assets/materials/worn-slab.jpg'
// Convert repeated painted boxes into one draw per surface.
export function batchBoxes(group){
 const buckets=new Map()
 for(const mesh of group.children){
   if(!mesh.isMesh||mesh.isInstancedMesh||mesh.geometry.type!=='BoxGeometry')continue
   if(!buckets.has(mesh.material))buckets.set(mesh.material,[])
   buckets.get(mesh.material).push(mesh)
 }
 for(const [mat,items] of buckets){
   if(items.length<3)continue
   const inst=new T.InstancedMesh(new T.BoxGeometry(),mat,items.length)
   items.forEach((obj,i)=>{
     const {width,height,depth}=obj.geometry.parameters
     obj.scale.multiply(new T.Vector3(width,height,depth));obj.updateMatrix()
     inst.setMatrixAt(i,obj.matrix)
     group.remove(obj);obj.geometry.dispose()
   })
   inst.computeBoundingSphere();group.add(inst)
 }
}
export function slab(group,mat,u){
 const map=new T.TextureLoader().load(concrete,()=>group.userData.version++)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 mat.userData.extra=map
 mat.onBeforeCompile=shader=>{
   project(shader,u)
   shader.uniforms.slab={value:map}
   shader.fragmentShader='uniform sampler2D slab;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 meters=vMapUv*11500.;
     vec2 tile=meters/5.;
     vec2 edge=abs(fract(tile+.5)-.5);
     float seam=1.-smoothstep(.001,.007+fwidth(tile.x)+fwidth(tile.y),min(edge.x,edge.y));
     float detail=1.-smoothstep(.03,.65,length(fwidth(tile)));
     float tone=fract(sin(dot(floor(tile),vec2(39.3,83.1)))*137.24);
     float coarse=texture2D(slab,meters/14.).r;
     float grit=texture2D(slab,vec2(meters.y,-meters.x)/3.6).r;
     float scuff=texture2D(slab,meters/63.).r;
     float grain=clamp(1.+1.85*(coarse-.46)+1.16*(grit-.46)+.96*(scuff-.46),.53,1.37);
     float joint=min(edge.x,edge.y);
     float water=exp(-joint*20.)*smoothstep(.38,.54,1.-coarse);
     float wear=1.-smoothstep(.018,.16,length(fwidth(tile)));
     vec3 photo=ortho(vec3(.49));
     float bare=1.-smoothstep(.03,.17,abs(diffuseColor.r-diffuseColor.b));
     float strength=localBounds.z>1.?.66:.36;
     vec3 paving=localBounds.z>1.?clamp(photo*photo,.062,.5):
       diffuseColor.rgb*clamp(.46+photo*1.14,.65,1.37);
     diffuseColor.rgb=mix(diffuseColor.rgb,paving,strength*bare);
     diffuseColor.rgb*=mix(.9,(.92+.14*tone-.35*seam-.16*water)*mix(1.,grain,wear),detail);
   `)
 }
}
export function rooftop(group,roof,glass,box,points,elev){
 const x=points.map(p=>p[0]),z=points.map(p=>p[1])
 const a=Math.min(...x),b=Math.max(...x),c=Math.min(...z),d=Math.max(...z)
 function inside(x,z){
   let yes=false
   for(let i=0,j=points.length-1;i<points.length;j=i++){
     const [u,v]=points[i],[U,V]=points[j]
     if((v>z)!==(V>z)&&x<(U-u)*(z-v)/(V-v)+u)yes=!yes
   }
   return yes
 }
 let count=0
 for(let i=a+12;i<b&&count<65;i+=27)for(let j=c+12;j<d&&count<65;j+=26){
   if(!inside(i-8,j-6)||!inside(i+8,j+6)||!inside(i-8,j+6)||!inside(i+8,j-6))continue
   if(count++%4===0){
     box(group,roof,i,elev+.7,j,9,1.6,3.6)
     for(let k=-1;k<=1;k++)box(group,glass,i+2.5*k,elev+1.55,j,1.9,.17,1.9)
   }else{
     for(let k=-1;k<=1;k++)box(group,glass,i,elev+.32,j+k*3.7,13,.64,2.9)
     box(group,roof,i,elev+.7,j,.2,.17,11)
   }
 }
}
export function parkingWing(side,tail=false){
 const a=tail?1:0,b=tail?7:17,z=tail?12:-4
 const pts=[[a,0,z],[b,1,z+(tail?5:9)],[b,1,z+(tail?6:10.6)],[a,0,z+(tail?4:8)]]
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([0,.37].flatMap(d=>pts.flatMap(([x,y,z])=>[side*x,y+d,z])),3))
 geo.setIndex([0,1,2,2,3,0,4,7,6,6,5,4,0,4,5,5,1,0,1,5,6,6,2,1,2,6,7,7,3,2,3,7,4,4,0,3])
 geo.computeVertexNormals();return geo
}
