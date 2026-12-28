import {workCloth} from './workwear.js'
import {textile} from './reflected-light.js'
import weave from './assets/materials/weave.jpg'
import * as T from 'three'
import {mesh,box} from './jet.js'
import {binary,meshUrl} from './stream.js'
import {finish} from './finish.js'
import skin from './assets/materials/crew-skin.jpg'
const fabric=color=>new T.MeshStandardMaterial({color,roughness:.87})
const graphite=fabric(0x202832),silver=fabric(0xd1dad3),rubber=fabric(0x13181d)
const visor=finish(fabric(0x10181d),'vehicleGlass')
let portrait
function faceGeometry(){
 return portrait??=binary(meshUrl('crewFace')).then(bytes=>{
   const view=new DataView(bytes.buffer,bytes.byteOffset),n=view.getUint32(0,true),g=new T.BufferGeometry()
   const offset=bytes.byteOffset+8
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes.buffer,offset,n*3),3))
   g.setAttribute('uv',new T.BufferAttribute(new Float32Array(bytes.buffer,offset+n*12,n*2),2))
   g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,offset+20*n,view.getUint32(4,true)),1))
   g.computeVertexNormals()
   return g
 }).catch(e=>{portrait=null;throw e})
}
function oval(p,m,x,y,z,a,b,c){
 const o=mesh(p,new T.SphereGeometry(1,22,14),m,x,y,z);o.scale.set(a,b,c);return o
}
// The torso bends at the belt. Reflective tape follows the same tailored
// mesh as the vest, including its arm openings, seams and waist creases.
function vest(parent,role){
 const v=[],ix=[]
 const profile=[[-.068,.179,.126],[0,.184,.134],[.09,.175,.126],[.21,.169,.118],[.34,.196,.138],[.415,.218,.126],[.472,.203,.098],[.513,.095,.078]]
 const orange=role==='lift',rows=76,bays=80
 for(let j=0;j<=rows;j++){
   const h=-.068+.581*j/rows,k=Math.max(1,profile.findIndex(r=>r[0]>=h-1e-6))
   const [a,b,c]=profile[k-1],[d,e,f]=profile[k],t=(h-a)/(d-a)
   for(let i=0;i<bays;i++){
     const r=i*Math.PI*2/bays,s=Math.sin(r),q=Math.cos(r)
     const fold=.004*Math.sin(r*11+h*6)+.003*Math.cos(h*79+5*s)+.004*Math.sin(h*51-r*3)
     const x=(b+(e-b)*t+fold)*s,z=(c+(f-c)*t+fold)*q
     v.push(x,h,z)
     if(j){const u=j*bays+i,w=j*bays+(i+1)%bays;ix.push(u-bays,w-bays,u,u,w-bays,w)}
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setIndex(ix);g.computeVertexNormals()
 const coat=fabric(orange?0xe86718:0xc4db22)
 coat.side=T.DoubleSide
 // Evaluate the piping on the folded surface so its edge stays sharp up close.
 coat.onBeforeCompile=shader=>{
   shader.uniforms.weaveMap={value:textile(weave)}
   shader.vertexShader='varying vec3 clothP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n clothP=position;')
   shader.fragmentShader='uniform sampler2D weaveMap;varying vec3 clothP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float x=abs(clothP.x), h=clothP.y;
    float aa=max(.001,fwidth(x)+fwidth(h));
    float stripe=abs(x-(clothP.z>0.? .11:abs(.3-h)*.62))-.023;
    float tape=min(min(abs(h-.11)-.024,abs(h-.029)-.013),max(stripe,.12-h));
    float gap=clothP.z>0.? .352+x*1.67-h : .49-h;
    gap=min(gap,max(abs(clothP.z)-.045,.22-h));
    vec3 dye=diffuseColor.rgb;
    dye=mix(dye,vec3(.75,.78,.72),1.-smoothstep(-aa,aa,tape));
    if(clothP.z>0. && x<.008) dye=vec3(.063+.09*step(.5,fract(h*195.)));
    dye=mix(vec3(.012,.026,.046),dye,smoothstep(-aa,aa,gap));
    if(abs(gap)<.004) dye*=.6;
    float weave=sin(clothP.x*1800.)*sin(h*1800.);
    float fibers=texture2D(weaveMap,vec2(clothP.x+.35*clothP.z,h)*1.63).r;
    float stitch=abs(abs(tape)-.003);
    dye*=clamp(1.+(fibers-.265)*2.7,.63,1.24);
    dye*=1.-.28*(1.-smoothstep(.0005,.0025+aa,stitch));
    diffuseColor.rgb=dye*(.96+.04*weave*(1.-smoothstep(.001,.004,aa))+.033*sin(h*87.+clothP.x*25.));
   `)
 }
 mesh(parent,g,coat)
}
export function uniform(body,role){
 vest(body,role)
 oval(body,graphite,0,-.025,0,.179,.101,.124)
 box(body,rubber,-.108,.299,.133,.069,.116,.036)
 box(body,silver,-.108,.339,.155,.052,.021,.009)
 box(body,rubber,-.13,.41,.132,.008,.135,.009)
 const pivot=new T.Group(),head=new T.Group()
 body.add(pivot);pivot.position.y=.545;pivot.add(head);head.position.y=-.545
 oval(body,graphite,0,.503,-.007,.114,.056,.095)
 oval(body,fabric(0xac785b),0,.546,-.014,.064,.055,.06)
 const hat=workCloth(role==='bags'?0x982d1c:role==='lift'?0xe5e7db:0xe6ae24,true)
 const emergency=oval(head,fabric(0xc2845e),0,.675,0,.084,.116,.094)
 const tex=new T.TextureLoader().load(skin,()=>window.dispatchEvent(new Event('alien-air-mesh')))
 tex.flipY=true;tex.colorSpace=T.SRGBColorSpace
 const face=mesh(head,new T.BufferGeometry(),new T.MeshStandardMaterial({map:tex,roughness:.7,color:role==='fuel'?0xd3aa8e:0xf8eddf}))
 face.scale.set(role==='signal'?.97:1,1,role==='bags'?1.03:1)
 face.name='Crew face';face.visible=false
 body.userData.ready=faceGeometry().then(g=>{
   face.geometry=g;face.visible=true;emergency.visible=false
   window.dispatchEvent(new Event('alien-air-mesh'))
 }).catch(e=>console.warn('地勤頭部未載入',e))
 oval(head,hat,0,.773,-.008,.103,.074,.121)
 oval(head,hat,0,.766,.092,.094,.008,.083)
 oval(head,graphite,0,.762,.092,.091,.006,.081)
 box(head,silver,0,.788,.11,.067,.016,.006)
 for(const side of [-1,1]){
   oval(head,rubber,side*.095,.685,.002,.027,.052,.042)
   oval(head,hat,side*.114,.687,.002,.016,.043,.037)
   box(head,graphite,side*.105,.744,0,.019,.066,.018)
   oval(head,rubber,side*.036,.702,.093,.041,.023,.012).rotation.y=.26*side
   const lens=oval(head,visor,side*.036,.702,.096,.038,.02,.011)
   lens.rotation.y=.26*side
   box(head,graphite,side*.073,.705,.057,.009,.011,.084).rotation.y=-side*.22
 }
 box(head,graphite,0,.702,.098,.039,.009,.01)
 for(const side of [-1,1]){
   for(let j=0;j<3;j++)box(head,graphite,side*.129,.679+j*.007,.001,.004,.002,.029)
   oval(head,silver,side*.105,.732,0,.005,.006,.006)
 }
 const band=mesh(head,new T.TorusGeometry(.109,.009,7,24,Math.PI),graphite,0,.742,-.008)
 band.scale.y=1.04
 return {head,pivot}
}
