import * as T from 'three'
import {textile} from './reflected-light.js'
import weave from './assets/materials/weave.jpg'

// Cloth is sampled in garment space so the weave follows moving joints.
export function workCloth(color,cap=false){
 const m=new T.MeshStandardMaterial({color,roughness:.86})
 m.customProgramCacheKey=()=>cap?'hat-panels':'work-cloth'
 m.onBeforeCompile=s=>{
   s.uniforms.twill={value:textile(weave)}
   s.vertexShader='varying vec3 panelPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panelPoint=position;')
   s.fragmentShader='uniform sampler2D twill;varying vec3 panelPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=panelPoint;
     float angle=atan(q.z,q.x)*.15915494;
     vec2 uv=${cap?'vec2(angle*2.,q.y*.54)':'vec2(angle,q.y*2.)'};
     float thread=texture2D(twill,uv).r;
     diffuseColor.rgb*=clamp(1.+(thread-.265)*2.7,.61,1.29);
     ${cap?`float seam=abs(fract(angle*6.+.5)-.5);
       diffuseColor.rgb*=.7+.3*smoothstep(.004,.025,seam);`:`
       float crease=sin(angle*13.+17.*q.y)*sin(29.*q.y-angle*5.);
       diffuseColor.rgb*=.96+.12*crease;
       float hem=abs(q.y+.177-.003*sin(angle*18.));
       if(length(q.xz)<.104)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.68,.64),1.-smoothstep(.014,.017,hem));`}
   `)
 }
 return m
}

export function staffPass(parent,role){
 const c=document.createElement('canvas')
 c.width=192;c.height=256
 const f=c.getContext('2d')
 f.fillStyle='#e8edeb';f.fillRect(0,0,192,256)
 f.fillStyle=role==='fuel'?'#b53020':'#115267';f.fillRect(0,0,192,63)
 f.fillStyle='white';f.font='bold 31px Arial';f.fillText('AIR SIDE',17,43)
 f.fillStyle='#94a7b3';f.fillRect(14,77,67,83)
 f.fillStyle='#39454f';f.beginPath();f.arc(47,106,19,0,2*Math.PI);f.fill()
 f.fillRect(23,132,49,27)
 f.fillStyle='#243644';f.font='bold 23px Arial';f.fillText('RAMP',93,104)
 f.font='bold 17px Arial';f.fillText(role.toUpperCase(),93,133)
 for(let i=0;i<38;i++)f.fillRect(17+4.2*i,181,(i*13)%3+1,41)
 f.fillStyle='#427885';f.fillRect(0,236,192,20)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 const pass=new T.Mesh(new T.PlaneGeometry(.068,.089),new T.MeshLambertMaterial({map:tex}))
 pass.position.set(.057,.327,.142)
 parent.add(pass)
}
