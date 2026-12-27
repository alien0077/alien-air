import {facadeUV} from './facades.js'
import * as T from 'three'
// Compact metre coordinates. Every location comes from the same vector source as the main skyline.
export function neighborhoods(group,ctx,data,height,material){
 const cells=new Map(),size=510
 const palette=['#a29c92bf','#919591cf','#847161b5','#b2aca4c9','#706e67bd','#828995c1']
 let i=0
 while(i<data.length){
   const start=i,n=data[i++],h=data[i++]
   let x=0,z=0
   const path=new Path2D()
   for(let j=0;j<n;j++){
     x+=data[i++];z+=data[i++]
     if(j===0){
       path.moveTo(x,z)
       const a=Math.floor(x/size),b=Math.floor(z/size),key=a+','+b
       if(!cells.has(key))cells.set(key,{x:a*size+size/2,z:b*size+size/2,starts:[]})
       cells.get(key).starts.push(start)
     }else path.lineTo(x,z)
   }
   path.closePath()
   const dx=-h*.55,dz=-h*.43
   ctx.translate(dx,dz);ctx.fillStyle='#17212a79';ctx.fill(path)
   ctx.translate(-dx,-dz)
   ctx.fillStyle=palette[Math.abs(13*x+17*z)%palette.length];ctx.fill(path)
 }
 function build(cell){
   const pts=[],uv=[],rgb=[],ix=[]
   for(let at of cell.starts){
     const n=data[at++],h=data[at++],base=pts.length/3
     let x=0,z=0,low=Infinity,top=-Infinity
     const ring=[]
     for(let j=0;j<n;j++){
       x+=data[at++];z+=data[at++]
       const y=height(x,z)
       low=Math.min(y,low);top=Math.max(y,top)
       ring.push(new T.Vector2(x,z))
     }
     const tone=.29+Math.abs(11*x+37*z)%21*.01,y=top+h
     for(const v of ring){
       pts.push(v.x,y,v.y);rgb.push(tone,tone*.96,tone*.9)
       uv.push(v.x/18-2048,v.y/18)
     }
     for(const t of T.ShapeUtils.triangulateShape(ring,[]))ix.push(base+t[2],base+t[1],base+t[0])
     for(let j=0;j<ring.length;j++){
       const a=ring[j],b=ring[(j+1)%ring.length],offset=pts.length/3
       const w=Math.max(.25,Math.round(a.distanceTo(b)/3)/4),f=Math.max(1,Math.round(h/3.3))
       pts.push(a.x,low-1,a.y,b.x,low-1,b.y,b.x,y,b.y,a.x,y,a.y)
       facadeUV(uv,w*4,f,ring[0].x,ring[0].y)
       rgb.push(.32,.31,.29,.32,.31,.29,.8,.79,.78,.8,.79,.78)
       ix.push(offset,offset+2,offset+1,offset,offset+3,offset+2)
     }
   }
   const g=new T.BufferGeometry()
   for(const [key,arr,d] of [['position',pts,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,d))
   g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
   cell.mesh=new T.Mesh(g,material);group.add(cell.mesh)
 }
 return cam=>{
   for(const cell of cells.values()){
     const d=Math.hypot(cam.x-cell.x,cam.z-cell.z,cam.y*.94)
     if(d<1360&&!cell.mesh)build(cell)
     if(cell.mesh&&d>1650){
       group.remove(cell.mesh);cell.mesh.geometry.dispose();cell.mesh=null
     }
   }
 }
}
export function roofFinish(mat){
 mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     if(vMapUv.x<0.){
       vec2 tile=fract(vMapUv);
       vec2 delta=abs(tile-.5);
       float strip=step(.42,delta.x)*.06;
       float hatch=step(.32,delta.y)*step(.29,delta.x)*.15;
       float seam=step(.92,fract(tile.y*6.))*.19;
       float amount=1.-smoothstep(.015,.18,length(fwidth(vMapUv)));
       float hv=step(.31,tile.x)*step(tile.x,.64)*step(.14,tile.y)*step(tile.y,.27);
       float shaft=step(.67,tile.x)*step(tile.x,.8)*step(.55,tile.y)*step(tile.y,.81);
       float vent=step(.28,abs(sin(tile.y*107.)));
       float tar=.12*fract(sin(dot(floor(vMapUv),vec2(8.31,3.73)))*3237.);
       diffuseColor.rgb*=mix(.85,1.-tar-strip-hatch-seam+hv*(.19+.35*vent)-shaft*.32,amount);
     }else{
       #include <map_fragment>
     }
   `).replace('#include <emissivemap_fragment>',`
     if(vMapUv.x<0.)totalEmissiveRadiance=vec3(0.);
     else{
       #include <emissivemap_fragment>
     }
   `)
 }
}
