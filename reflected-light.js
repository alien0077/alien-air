import * as T from 'three'
import towers from './assets/materials/skyline-light.jpg'
import street from './assets/materials/street-light.jpg'
import apron from './assets/materials/hangar-light.jpg'
import hall from './assets/materials/apron-light.jpg'

// Shared by all regions. Only request each environment on first use by a shader.
// The source images are light probes, never backgrounds or map overlays.
const probes=new Map()
const surfaces=new Map()
export function textile(url){
 if(!surfaces.has(url)){
   const map=new T.TextureLoader().load(url,()=>window.dispatchEvent(new Event('alien-air-mesh')))
   map.wrapS=map.wrapT=T.RepeatWrapping
   map.anisotropy=4
   surfaces.set(url,map)
 }
 return surfaces.get(url)
}
export const sunLevel={value:1}
function photo(url){
 if(!probes.has(url)){
   const texture=new T.TextureLoader().load(url,()=>window.dispatchEvent(new Event('alien-air-mesh')),undefined,()=>console.warn('反射環境圖未載入',url))
   texture.colorSpace=T.SRGBColorSpace
   texture.wrapS=T.RepeatWrapping
   probes.set(url,texture)
 }
 return probes.get(url)
}
export function photoStatus(){
 return [...probes,...surfaces].map(([url,texture])=>[url,texture.image?.width||0])
}
export function probe(shader,place){
 shader.uniforms.reflectionMap={value:photo({city:towers,street,apron}[place])}
 shader.uniforms.sunLevel=sunLevel
 shader.fragmentShader=`
   uniform float sunLevel;
   uniform sampler2D reflectionMap;
   vec2 pano(vec3 r){
     return vec2(.5+atan(r.z,r.x)*.15915494,.5+asin(clamp(r.y,-1.,1.))*.31830989);
   }
   vec3 ambientPhoto(vec3 direction,float blur){
     return textureLod(reflectionMap,pano(direction),blur).rgb*vec3(.84,.96,1.06);
   }
 `+shader.fragmentShader
}

// A layer behind the mullions, with a different viewing direction and
// parallax from the reflected ramp. Keep opaque cladding and seals intact.
export function concourse(material,curtain=false){
 material.customProgramCacheKey=()=>curtain?'concourse-glass':'concourse-skin'
 material.onBeforeCompile=s=>{
   probe(s,'apron')
   s.uniforms.concoursePhoto={value:photo(hall)}
   s.fragmentShader='uniform sampler2D concoursePhoto;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 incident=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
     vec3 wallN=inverseTransformDirection(normal,viewMatrix);
     vec3 wallP=cameraPosition+incident*length(vViewPosition);
     vec3 side=normalize(cross(vec3(0.,1.,0.),wallN)+vec3(.00001));
     float lateral=dot(side,wallP);
     vec2 span=vec2(lateral/1.55,wallP.y/3.9);
     vec2 rim=abs(fract(span)-.5);
     float frame=1.-smoothstep(.466,.491,rim.x)-smoothstep(.475,.499,rim.y);
     vec3 r=reflect(incident,wallN);
     r.y+=.006*sin(floor(span.x)*51.);
     vec3 outdoors=ambientPhoto(normalize(r),.9);
     float facing=max(.18,dot(-incident,wallN));
     vec3 beyond=normalize(vec3(dot(incident,side)/facing+.62*fract(lateral/17.)-.31,
                    incident.y/facing*.71+.08*(fract(span.y)-.5),1.));
     vec3 inside=texture2D(concoursePhoto,pano(beyond)).rgb;
     float glare=.26+.52*pow(1.-facing,3.);
     vec3 layers=mix(inside*vec3(.44,.48,.48)*(.58+.42*sunLevel),outdoors*sunLevel,glare);
     float glassMask=${curtain?'1.-smoothstep(.55,.92,abs(wallN.y))':'smoothstep(.016,.047,diffuseColor.b-diffuseColor.r)*(1.-smoothstep(.5,.9,diffuseColor.r))'};
     float detail=1.-smoothstep(.15,1.2,fwidth(span.x));
     outgoingLight=mix(outgoingLight,(outgoingLight*.21+layers)*mix(1.,.5+.5*max(frame,0.),detail),glassMask*mix(.12,.91,detail));
     #include <opaque_fragment>
   `)
 }
 return material
}
export function roadPaint(material,trim){
 material.customProgramCacheKey=()=>trim?'road-glass':'road-paint'
 material.onBeforeCompile=s=>{
   probe(s,'street')
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 v=normalize(vViewPosition);
     vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix);
     float spec=.12+.44*pow(1.-abs(dot(v,normal)),3.);
     float layer=${trim?'smoothstep(.014,.033,diffuseColor.b-diffuseColor.r)':'0.32'};
     outgoingLight+=ambientPhoto(r,1.2)*sunLevel*spec*layer;
     #include <opaque_fragment>
   `)
 }
 return material
}
