// The weathering is lit in 3D. Only the portrait receives the reference photo.
// Coordinates are authored on the sculpture in tools/giza.py, never screen-space.
import * as T from 'three'
import portrait from './assets/materials/giza-portrait.jpg'
import gravel from './assets/materials/desert.jpg'
export {portrait}
export function quarryHeight(sample,sites){
 // The 50 m source lattice includes the pyramid roofs. Use apron samples at
 // the foot of each pyramid and blend back to the original DEM outside it.
 const forms=sites.filter(s=>s.key==='giza').map(({id,x,z})=>{
   const r={giza:115,khafre:108,menkaure:52,sphinx:0}[id]
   const ring=[]
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)if(j||k)
     ring.push(sample(x+j*(r+22),z+k*(r+22)))
   const y=r?ring.sort((a,b)=>a-b)[3]:sample(x,z)
   return {x,z,y,rx:r?r+65:103,rz:r?r+65:84}
 })
 return (u,v)=>{
   let best=93,y
   for(const f of forms){
     const d=Math.max(Math.abs(u-f.x)-f.rx,Math.abs(v-f.z)-f.rz)
     if(d<best){best=d;y=f.y}
   }
   return best<=0?y:best>=93?sample(u,v):T.MathUtils.lerp(y,sample(u,v),T.MathUtils.smoothstep(best,0,93))
 }
}
function carving(geo,image){
 const mat=new T.MeshStandardMaterial({map:image,side:T.DoubleSide,vertexColors:true,roughness:.96})
 mat.onBeforeCompile=program=>{
   program.vertexShader='varying vec3 rockP;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockP=position;')
   program.fragmentShader='varying vec3 rockP;\n'+program.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=rockP;
    float h=p.y+.062*sin(p.x*1.2+p.z*.43);
    float row=floor(h*2.1);
    float stepV=fract(h*2.1);
    float st=fract((p.x+p.z)*.72+sin(row*23.2));
    float line=1.-smoothstep(.005,.04+fwidth(h),min(abs(stepV-.5),abs(st-.5)));
    float wear=sin(h*5.4+sin(p.z*.5))*.053+sin(h*14.9+p.x*.37)*.026;
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
    diffuseColor.rgb*=(1.0+.067*grain+wear-.19*line*(1.-smoothstep(2.6,6.,p.y)));
    // Fine weathering from the masonry in the same photograph, in object space.
    vec2 lut=vec2(p.x+p.z*.89,h*1.46);
    vec2 crop=abs(fract(lut/vec2(15.,11.)+.03*sin(lut.yx*.9))-.5)*2.;
    float pores=texture2D(map,vec2(.387,.691)+crop*vec2(.235,.124)).g;
    float carve=1.-smoothstep(12.2,14.,p.y);
    float scuff=clamp(1.+(pores-.34)*.82,.65,1.27);
    diffuseColor.rgb*=mix(1.,scuff,.38+.62*carve);
    if(p.z>9.&&p.y>12.7){
      float mask=smoothstep(12.75,13.5,p.y)*(1.-smoothstep(19.3,20.,p.y));
      mask*=smoothstep(12.,14.5,p.z)*(1.-smoothstep(2.1,2.81,abs(p.x)));
      vec3 tint=texture2D(map,vMapUv).rgb;
      float luma=dot(tint,vec3(.28,.58,.14));
      float lift=1.+smoothstep(.4,1.95,p.x)*.48;
      diffuseColor.rgb*=mix(1.,clamp((luma+.065)*1.87*lift,.23,1.48),mask);
    }
   `)
 }
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Giza portrait';mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
let photo
export async function portraitMesh(prepare){
 const data=prepare('gizaRoyal')
 if(!data)return
 photo??=new T.TextureLoader().loadAsync(portrait).catch(()=>{photo=null;return null})
 const [geo,image]=await Promise.all([data,photo])
 if(!image)return distant(geo)
 image.colorSpace=T.SRGBColorSpace;image.anisotropy=8
 // Different WebGL contexts own the card and the world.
 const map=image.clone();map.needsUpdate=true
 return carving(geo,map)
}
function distant(geo){
 return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}))
}
function enclosure(){
 // Local reconstruction of the cut rock enclosure and fragmentary paving.
 const pos=[],uv=[],colors=[],indices=[]
 function wall(x,z,width,length,bottom,top,c){
   const k=pos.length/3
   for(let j=0;j<8;j++){
     const a=x+width*((j&1)-.5),b=z+length*(((j>>1)&1)-.5),h=j<4?bottom:top
     pos.push(a,h,b);uv.push((a+b)*.17,(h*1.8+a)*.17)
     const m=c*(j<4?.54:1)
     colors.push(m,m*.855,m*.69)
   }
   for(const t of [4,6,5,5,6,7,0,4,1,4,5,1,2,3,6,6,3,7,0,2,4,4,2,6,1,5,3,5,7,3])indices.push(k+t)
 }
 let seed=1108
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(const side of [-1,1]){
   for(let j=0;j<7;j++){
     let z=-47
     while(z<37-j*2){
       const l=1.5+rand()*3.8
       const border=side*(20.3+.055*(34-z)+j*.74+.56*Math.sin(z*.26)+rand()*.4)
       const h=.75*(j+1)+rand()*.32
       wall(border,z+l*.5,6+j*.4,l-.015,-1+j*.75,h,.8+rand()*.29)
       if(rand()>.48)wall(border-side*2.1,z+l*.5,1.9,l*.94,h-.6,h+.15+rand()*.35,.89+rand()*.24)
       z+=l
     }
   }
   for(let i=0;i<42;i++)wall(side*(13+rand()*3),rand()*78-40,1.1+rand(),1.35+rand(),-.28,rand()*.44,.79+.25*rand())
   for(let k=0;k<15;k++)wall(side*2.3,19.75+k*1.23,1.15,1.21,-.15,.48+rand()*.45,.84+rand()*.17)
 }
 for(let j=0;j<9;j++)for(let k=-7;k<=7;k++)wall(k*3.36,-41-j*.77,3.33,6,-.4+j*.75,.8+j*.75+rand()*.44,.85+rand()*.2)
 for(let i=0;i<18;i++)for(let j=-4;j<=4;j++)wall(j*1.83,19.6+i*1.38,1.81,1.36,-.14,.045+rand()*.04,.95+rand()*.2)
 const geo=new T.BufferGeometry()
 for(const [attr,list,n] of [['position',pos,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(attr,new T.Float32BufferAttribute(list,n))
 geo.setIndex(indices);geo.computeVertexNormals()
 const map=new T.TextureLoader().load(gravel,()=>window.dispatchEvent(new Event('alien-air-mesh')))
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 const mat=new T.MeshStandardMaterial({map,roughness:1,vertexColors:true,side:T.DoubleSide})
 mat.color.setRGB(1.45,1.47,1.42)
 const obj=new T.Mesh(geo,mat);obj.receiveShadow=obj.castShadow=true
 return obj
}
export function installGiza(group,lod,prepare){
 const far=new T.Group(),near=new T.Group()
 lod.addLevel(near,0);lod.addLevel(far,580,.12)
 near.add(enclosure())
 let loaded=false
 prepare('gizaFar').then(geo=>{
   if(group.userData.closed)return
   far.add(distant(geo))
   if(!loaded)near.add(distant(geo))
   group.userData.version++
 }).catch(e=>console.warn('吉薩遠景',e))
 portraitMesh(prepare).then(mesh=>{
   if(!mesh||group.userData.closed)return
   loaded=true
   for(const o of near.children.slice(1)){near.remove(o);o.material.dispose()}
   near.add(mesh);group.userData.version++
 }).catch(e=>console.warn('吉薩近景',e))
}
