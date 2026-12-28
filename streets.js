import {vehicles} from './street-vehicles.js'
import * as T from 'three'

// Interpolate the two actual terrain triangles under a point, including the
// nonuniform grid near the landmark. The physics DEM can be several metres off.
export function surfaceSampler(positions,n){
 const stride=n+1,xx=[],zz=[]
 for(let i=0;i<=n;i++){xx.push(positions.getX(i));zz.push(positions.getZ(i*stride))}
 function lower(values,x){
   let lo=0,hi=n
   while(hi-lo>1){
     const k=(lo+hi)>>1
     if(values[k]>x)hi=k
     else lo=k
   }
   return lo
 }
 return (x,z)=>{
   const i=lower(xx,x),j=lower(zz,z),k=j*stride+i
   const u=(x-xx[i])/(xx[i+1]-xx[i]),v=(z-zz[j])/(zz[j+1]-zz[j])
   const b=positions.getY(k+1),c=positions.getY(k+stride)
   return u+v<=1?positions.getY(k)*(1-u-v)+u*b+v*c:
     positions.getY(k+stride+1)*(u+v-1)+(1-u)*c+(1-v)*b
 }
}

// Raised kerbs and pavements follow the road centreline. Only draw on
// reasonably level urban blocks. Keep airport movement areas clear.
export function streets(group,roads,forest){
 const surface=group.userData.surface
 if(!surface||group.userData.airfield)return
 const v=[],rgb=[],uv=[],ix=[],col=new T.Color()
 const cars=[],lights=[]
 const segments=new Set()
 for(const p of roads){
   const [width,type]=p
   if(type||width<6)continue
   for(let j=4;j<p.length;j+=2){
     let x=p[j-2]/2,z=p[j-1]/2
     const X=p[j]/2,Z=p[j+1]/2,len=Math.hypot(X-x,Z-z)
     if(len<2||len>950||Math.hypot(x,z)>2600||v.length>520000)continue
     const key=x+','+z+','+X+','+Z
     if(segments.has(key))continue
     segments.add(key)
     const y0=surface(x,z),y1=surface(X,Z)
     if(Math.abs(y1-y0)>len*.13||Math.min(y0,y1)<.75)continue
     const dx=(X-x)/len,dz=(Z-z)/len,w=width/2,walk=width>=10?2.25:1.32
     const n=Math.ceil(len/19),start=v.length/3
     const profile=[[-w-walk,.29,0x83817d],[-w,.29,0x918e86],[-w,.11,0x635f5b],
       [w,.11,0x635f5b],[w,.29,0x918e86],[w+walk,.29,0x83817d]]
     for(let k=0;k<=n;k++){
       const d=k*len/n
       for(const [u,h,tint] of profile){
         const a=x+dx*d+dz*u,b=z+dz*d-dx*u
         v.push(a,surface(a,b)+h,b)
         col.setHex(tint);rgb.push(col.r,col.g,col.b);uv.push(u,d)
       }
       if(!k)continue
       for(let i=start+(k-1)*6;i<start+(k-1)*6+5;i++)
         ix.push(i,i+6,i+1,i+1,i+6,i+7)
     }
     const a=Math.atan2(dx,dz)
     for(let d=12;d<len-9;d+=19){
       const seed=Math.abs(Math.floor((x+dx*d)*71+(z+dz*d)*37))
       const side=seed%2?-1:1
       const locate=offset=>{
         const u=x+d*dx+dz*side*offset,q=z+d*dz-dx*side*offset
         return [u,surface(u,q),q,a]
       }
       if(width>=10&&width<=15&&forest.length<13500&&seed%3){
         const [east,altitude,south]=locate(w+walk*.62)
         forest.push([east,south,altitude])
       }
       if(width>=10&&seed%4===1&&lights.length<1700)lights.push(locate(w+.38))
       if(width<16&&seed%5<2&&cars.length<1100)cars.push([...locate(w-1.42),seed])
     }
   }
 }
 if(!ix.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 metres;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n metres=uv;')
   shader.fragmentShader='varying vec2 metres;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     float px=fwidth(metres.x);
     float dash=step(.45,fract(metres.y/7.5));
     float line=(1.-smoothstep(.07,.14+px*.45,abs(metres.x)))*dash*(1.-smoothstep(.18,1.65,px));
     float stain=sin(metres.x*2.)*.073+.04*sin(metres.y*.79);
     diffuseColor.rgb=mix(diffuseColor.rgb*(1.+stain),vec3(.73,.682,.46),line);
   `)
 }
 group.add(new T.Mesh(g,m))
 const box=new T.BoxGeometry(),paint=new T.MeshLambertMaterial(),o=new T.Object3D()
 const layer=(points,w,h,l,y,color)=>{
   if(!points.length)return
   const objects=new T.InstancedMesh(box,paint,points.length)
   points.forEach(([x,b,z,a,seed],i)=>{
     o.rotation.y=a;o.position.set(x,b+y,z);o.scale.set(w,h,l);o.updateMatrix()
     objects.setMatrixAt(i,o.matrix)
     objects.setColorAt(i,col.setHex(Array.isArray(color)?color[seed%color.length]:color))
   })
   group.add(objects)
 }
 vehicles(group,cars.map(([x,y,z,a,seed])=>[x,y+.115,z,a,seed]))
 layer(lights,.16,7,.16,3.72,0x6d787a)
 layer(lights,1.28,.22,.45,7.17,0xbbbcb4)
}
