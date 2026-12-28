import {probe} from './reflected-light.js'
import {wallGrid,glazing,wallColor,wallLight} from './window-grid.js'
import {project} from './aerial.js'
import * as T from 'three'
// Compact metre coordinates. Every location comes from the same vector source as the main skyline.
export function neighborhoods(group,ctx,data,height,material,clearance=0){
 const cells=new Map(),size=510
 const palette=['#a29c92bf','#919591cf','#847161b5','#b2aca4c9','#706e67bd','#828995c1']
 let i=0
 while(i<data.length){
   const start=i,n=data[i++],h=data[i++]
   let x=0,z=0
   if(clearance&&Math.abs(data[i])<clearance&&Math.abs(data[i+1])<clearance){
     i+=2*n
     continue
   }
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
     if(!cell.indexed&&h>6)group.userData.architecture.roof(ring,y,[])
     for(let j=0;j<ring.length;j++){
       const a=ring[j],b=ring[(j+1)%ring.length],offset=pts.length/3
       const w=a.distanceTo(b),f=Math.max(1,Math.round(h/3.3))
       pts.push(a.x,low-1,a.y,b.x,low-1,b.y,b.x,y,b.y,a.x,y,a.y)
       wallGrid(uv,w,f,ring[0].x,ring[0].y)
       if(!cell.indexed)group.userData.architecture.wall(a.x,a.y,b.x,b.y,low-1,y,f,ring[0].x,ring[0].y)
       rgb.push(.32,.31,.29,.32,.31,.29,.8,.79,.78,.8,.79,.78)
       ix.push(offset,offset+2,offset+1,offset,offset+3,offset+2)
     }
   }
   cell.indexed=true
   const g=new T.BufferGeometry()
   for(const [key,arr,d] of [['position',pts,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,d))
   g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
   cell.mesh=new T.Mesh(g,material);cell.mesh.userData.building=true;group.add(cell.mesh)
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
export function roofFinish(mat,regional){
 mat.onBeforeCompile=shader=>{
   project(shader,regional)
   probe(shader,'city')
   shader.fragmentShader=glazing+shader.fragmentShader
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     if(vMapUv.x < -7000.){
       diffuseColor.rgb*=.95;
     }else if(vMapUv.x<0.){
       vec3 local=ortho(vec3(.48));
       diffuseColor.rgb*=clamp((local-.46)*1.62+1.,.46,1.68);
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
       ${wallColor}
     }
   `).replace('#include <emissivemap_fragment>',wallLight)
 }
}
