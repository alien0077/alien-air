import masonry from './assets/materials/facade-stone.jpg'
import * as T from 'three'
import {bayLayout} from './window-grid.js'

// Spatial index of wall segments and roof equipment. Only nearby projections
// use geometry. All dimensions below are metres, not pixels on the texture.
export function architecture(group,key){
 const shops=['taipei','kawagoe','kumamoto','tpe','khh','hnd','fuk','hkg'].includes(key)
 const cells=new Map(),side=200
 function add(item){
   const key=Math.floor(item.x/side)+','+Math.floor(item.z/side)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(item)
 }
 function wall(x,z,X,Z,low,top,levels,seedX,seedZ,terminal=false){
   const w=Math.hypot(X-x,Z-z)
   if(w<2.7||w>1200||top-low<2.6)return
   const {kind,bays}=terminal?{kind:6,bays:Math.max(1,Math.round(w/2.875))}:bayLayout(w,levels,seedX,seedZ)
   const dx=(X-x)/w,dz=(Z-z)/w
   // Split long concourses so a distant midpoint cannot hide nearby windows.
   for(let i=0;i<bays;i+=16){
     const n=Math.min(bays-i,16),mid=w*(i+n/2)/bays
     add({x:x+mid*dx,z:z+mid*dz,dx,dz,w:w*n/bays,low,top,levels,bays:n,kind})
   }
 }
 function roof(ring,y,holes){
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
   for(const p of ring){l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y)}
   if(r-l<11||b-t<10||r-l>450||b-t>450)return
   function inside(x,z,points){
     let yes=false
     for(let i=0,j=points.length-1;i<points.length;j=i++){
       const p=points[i],q=points[j]
       if((p.y>z)!==(q.y>z)&&x<(q.x-p.x)*(z-p.y)/(q.y-p.y)+p.x)yes=!yes
     }
     return yes
   }
   let count=0
   const seed=Math.abs(Math.floor(l*7+b*9))
   for(let x=l+6+(r-l-12)%20*.5;x<r-4;x+=20)for(let z=t+5+(b-t-10)%16*.5;z<b-3;z+=16){
     if(count>=8)return
     if(count&&Math.abs(Math.floor(x*11+z*7))%5<2)continue
     if(![[-4,-3],[4,3],[-4,3],[4,-3],[0,0]].every(([a,c])=>inside(x+a,z+c,ring)&&!holes.some(h=>inside(x+a,z+c,h))))continue
     add({x,z,top:y,equipment:1+(seed+count++)%3})
   }
 }
 const stone=new T.TextureLoader().load(masonry,()=>group.userData.version++)
 stone.wrapS=stone.wrapT=T.RepeatWrapping
 const material=new T.MeshLambertMaterial()
 material.userData.extra=stone
 material.onBeforeCompile=shader=>{
   shader.uniforms.stone={value:stone}
   shader.vertexShader='varying vec3 surfacePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n surfacePoint=(instanceMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader='uniform sampler2D stone; varying vec3 surfacePoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     vec2 q=vec2(surfacePoint.x+surfacePoint.z*.87,surfacePoint.y+surfacePoint.z*.14);
     float grain=texture2D(stone,q/vec2(6.,5.)).r;
     vec2 stoneUV=vec2(q.x,surfacePoint.y)/vec2(1.62,.86);
     vec2 seam=abs(fract(stoneUV+.5)-.5);
     float aa=length(fwidth(stoneUV));
     float joints=1.-smoothstep(.002,.011+aa,min(seam.x,seam.y));
     float tileValue=fract(sin(dot(floor(stoneUV),vec2(17.36,51.8)))*1756.);
     float streak=texture2D(stone,q/vec2(2.,23.)).r;
     float shade=1.+(grain-.209)*3.7+(streak-.209)*1.7+.12*(tileValue-.5)-.27*joints;
     diffuseColor.rgb*=mix(.98,clamp(shade,.46,1.26),1.-smoothstep(.04,.48,aa));
   `)
 }
 const max=20500,boxes=new T.InstancedMesh(new T.BoxGeometry(),material,max)
 boxes.name='Window reveals, balconies and rooftop plant'
 boxes.count=0;boxes.frustumCulled=false;group.add(boxes)
 const matrix=new T.Matrix4(),color=new T.Color()
 function block(x,y,z,w,h,d,dx,dz,tint){
   if(boxes.count>=max)return
   matrix.set(dx*w,0,-dz*d,x,0,h,0,y,dz*w,0,dx*d,z,0,0,0,1)
   boxes.setMatrixAt(boxes.count,matrix)
   boxes.setColorAt(boxes.count++,color.setHex(tint))
 }
 function plant({x,z,top:y,equipment:k},near){
   const box=(a,b,c,w,h,d,tint)=>block(x+a,y+b,z+c,w,h,d,1,0,tint)
   box(0,.15,0,7.7,.3,5.3,0x525961)
   if(k===1){
     box(-.9,1.68,0,5.4,3.1,4.8,0xbebdb5)
     box(-.9,3.3,0,5.8,.23,5.1,0xdeddd4)
     box(2.6,.8,0,1.35,1.2,3.6,0x777f83)
     if(near)box(.2,1.2,2.44,1.2,2.25,.1,0x52565a)
   }else{
     for(const i of [-1,1]){
       box(i*1.8,.99,0,2.86,1.44,3.9,0x98a1a2)
       box(i*1.8,1.76,0,2.26,.12,3.45,0x354047)
       if(near)for(let n=-4;n<=4;n++)box(i*1.8,1.84,n*.37,2.25,.065,.072,0xb4babe)
     }
     if(k===3)box(0,.76,2.14,5,.87,.68,0xc2cac7)
   }
 }
 function detail({x,z,w,dx,dz,low,top,bays,levels,kind},distance){
   const step=(top-low)/levels,span=w/bays
   const terminal=kind===6
   const box=(u,y,f,a,b,c,tint)=>block(x+dx*u+dz*f,y,z+dz*u-dx*f,a,b,c,dx,dz,tint)
   const trim=[0xd2c5aa,0xad8a76,0x6f8896,0xabaea9,0x998879,0x758594,0xb3c2c5][kind]
   const depth=terminal?.56:kind<2?.34:.24
   const pier=span*[.27,.155,.083,.145,.22,.132,.09][kind]
   const band=step*[.30,.18,.14,.56,.22,.31,.13][kind]
   // Glass is the back plane. Masonry encloses it on four sides, with a
   // thinner intermediate mullion and projecting sill in front of the reveal.
   for(let i=0;i<=bays;i++){
     const u=i*span-w/2
     box(u,low+step*levels/2,depth/2,pier,top-low,depth,trim)
     if(i<bays&&distance<175&&span>2.3)
       box(u+span*.5,(low+top)/2,.057,.098,top-low,.114,0x37434a)
   }
   const curb=low+1.12,seed=Math.abs(Math.round(11*x+37*z))
   if(terminal&&w>11){
     // Framed entrance, transverse canopy beams, recessed glazed double doors.
     const n=Math.max(2,Math.round(w/7))
     box(0,low+4.25,1.95,w,.33,4.1,0x7c909b)
     box(0,low+4.2,4,w,.48,.21,0xd8dedf)
     for(let i=0;i<=n;i++){
       const u=w*(i/n-.5)
       box(u,low+2.15,3.72,.27,4.3,.27,0xb1bec2)
       box(u,low+3.95,2.0,.18,.26,4.1,0x495863)
     }
     box(0,low+1.96,.57,4.48,3.6,.32,0x283e4c)
     for(const i of [-1,1])box(i*1.04,low+1.93,.762,1.94,3.1,.09,0x577485)
     for(const i of [-2,0,2])box(i,low+1.98,.84,.13,3.36,.12,0xc1cbd1)
     box(0,low+3.64,.83,4.42,.24,.15,0xe4e1d9)
   }else if(!terminal&&w>=4.8&&levels<=8&&distance<145&&seed%5){
     const awning=[0x35535c,0x7f4737,0x2e6872,0x385578,0x8e5434][seed%5]
     const cover=shops?1.85:1.22,h=curb+Math.min(3.15,step*.9)
     box(0,h,cover/2,w-.15,.18,cover,awning)
     box(0,h-.21,cover-.04,w-.15,.31,.11,awning)
     box(0,h-.36,cover-.04,w-.15,.055,.12,0xe7ddc4)
     box(0,(h+curb)*.5,.412,Math.min(3,w*.46),h-curb,.26,0x344850)
     for(const i of [-1,1])box(i*.46,curb+1.28,.56,.85,2.35,.066,0x627a80)
     if(shops&&levels>2){
       const u=w*.5-.36
       for(const y of [h+.9,h+3.92])box(u,y,.83,.1,.12,1.66,0x465254)
       box(u,h+2.45,1.51,.33,3.88,1.11,0xbeb7ac)
       box(u,h+2.45,1.51,.37,3.74,.98,awning)
       for(let i=0;i<4;i++)box(u,h+1.1+i*.83,1.51,.38,.13,.52,0xd6d2b8)
     }
   }
   for(let i=0;i<=levels;i++){
     const y=low+i*step
     box(0,y+(i===0?band/4:i===levels?-band/4:0),depth*.454,w,(i===0||i===levels)?.5*band:band,depth*.93,trim)
     if(i===levels)break
     box(0,y+band*.5,depth*.59,w,.13,depth*1.42,0xe2e1db)
     if(terminal){
       box(0,y+step-.34,.84,w,.22,1.68,0xbec5c3)
       continue
     }
     if(kind===1&&bays>=2&&i>0){
       const length=span*2-.36,u=(length-w)*.5+.17
       box(u,y+.13,.81,length,.22,1.62,0xded8cb)
       box(u,y+1.19,1.52,length,.08,.09,0x434d54)
       for(let j=0;j<=8;j++)box(u+length*(j/8-.5),y+.69,1.52,.056,.99,.056,0x67787b)
     }else if(kind===0&&i>0&&(i+Math.floor(x))%3===0){
       box(w*.5-.71,y+.02,.56,1.02,.64,.54,0xc9c8be)
       box(w*.5-.56,y+.02,.84,.54,.5,.04,0x485254)
       if(distance<68)for(let j=-2;j<=2;j++)box(w*.5-.56,y+.02+j*.095,.87,.52,.034,.026,0xb8c1bc)
     }
   }
 }
 const prev=new T.Vector3(Infinity,0,0)
 function update(cam){
   if(prev.distanceToSquared(cam)<(cam.y<120?6:16)**2)return
   prev.copy(cam)
   const close=[],roofs=[]
   for(let i=Math.floor((cam.x-1150)/side);i<=Math.floor((cam.x+1150)/side);i++)
    for(let j=Math.floor((cam.z-1150)/side);j<=Math.floor((cam.z+1150)/side);j++){
     const list=cells.get(i+','+j)
     if(!list)continue
     for(const a of list){
       const x=cam.x-a.x,z=cam.z-a.z
       if(a.equipment){
         const d=x*x+z*z+(cam.y-a.top)**2
         if(d<1080**2&&cam.y>a.top-6)roofs.push([d,a])
       }else if(x*a.dz-z*a.dx>0){
         const d=x*x+z*z+Math.max(0,cam.y-a.top,a.low-cam.y)**2
         if(d<(a.kind===6?510:330)**2)close.push([d,a])
       }
     }
   }
   boxes.count=0
   for(const [d,a] of close.sort((a,b)=>a[0]-b[0])){
     if(boxes.count>14500)break
     detail(a,Math.sqrt(d))
   }
   for(const [d,a] of roofs.sort((a,b)=>a[0]-b[0])){
     if(boxes.count>max-25)break
     plant(a,d<175**2)
   }
   boxes.instanceMatrix.needsUpdate=true
   if(boxes.instanceColor)boxes.instanceColor.needsUpdate=true
 }
 return {wall,roof,update}
}
