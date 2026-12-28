import * as T from 'three'

// Reconstruct the visible surfaces in camera space. The shorter one-sided
// derivative avoids averaging the edge of a person with the distant apron.
const fragment=`
uniform sampler2D imageMap,depthMap;
uniform vec2 pixel,extent,clipRange;
varying vec2 screenUV;
vec3 pointAt(vec2 uv){
 float d=texture2D(depthMap,uv).r;
 float meters=clipRange.x/(1.-d*(1.-clipRange.x/clipRange.y));
 return vec3((uv*2.-1.)*extent,-1.)*meters;
}
vec3 tangentAt(vec3 p,vec2 offset){
 vec3 a=pointAt(screenUV+offset)-p,b=p-pointAt(screenUV-offset);
 return abs(a.z)<abs(b.z)?a:b;
}
void main(){
 vec3 p=pointAt(screenUV);
 vec3 color=texture2D(imageMap,screenUV).rgb;
 if(p.z> -2400.){
   vec3 n=normalize(cross(tangentAt(p,vec2(pixel.x,0.)),tangentAt(p,vec2(0.,pixel.y))));
   float metersPerPixel=-2.*pixel.y*extent.y*p.z;
   float radius=clamp(.32-.056*p.z,.33,46.);
   float range=min(38.,radius/metersPerPixel);
   // Offset spiral. The inner ring captures hems, handles and wheel wells.
   float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*1.45;
   vec2 axis=vec2(cos(phase),sin(phase));
   float sum=0.;
   for(int i=0;i<16;i++){
     float t=(float(i)+.5)/16.;
     vec2 uv=screenUV+axis*pixel*(1.4+range*t*t);
     vec3 delta=pointAt(uv)-p;
     float dist=max(length(delta),.0001);
     float horizon=max(0.,(dot(n,delta)-.22*metersPerPixel)/dist-.065);
     sum+=horizon*(1.-smoothstep(.19*radius,1.28*radius,dist));
     axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
   }
   float shade=1.-min(.59,sum*.166)*(1.-smoothstep(1100.,2400.,-p.z));
   color*=mix(vec3(.98,.994,1.),vec3(1.),shade)*shade;
 }
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}`
export function contactLight(renderer){
 const size=new T.Vector2()
 const uniforms={imageMap:{value:null},depthMap:{value:null},pixel:{value:new T.Vector2()},extent:{value:new T.Vector2()},clipRange:{value:new T.Vector2()}}
 const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms,depthTest:false,depthWrite:false,toneMapped:false,
   vertexShader:'varying vec2 screenUV;void main(){screenUV=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:fragment
 }))
 pass.frustumCulled=false;scene.add(pass)
 let target
 return (world,camera,enabled)=>{
   renderer.getDrawingBufferSize(size)
   const {x:w,y:h}=size
   if(!enabled||w*h>4200000||w<2||h<2){
     if(target){target.dispose();target=null}
     renderer.render(world,camera)
     return
   }
   if(!target||target.width!==w||target.height!==h){
     target?.dispose()
     target=new T.WebGLRenderTarget(w,h,{
       colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),
       samples:w*h<2150000?Math.min(renderer.capabilities.maxSamples,4):0
     })
     uniforms.imageMap.value=target.texture;uniforms.depthMap.value=target.depthTexture
     uniforms.pixel.value.set(1/w,1/h)
   }
   const projection=camera.projectionMatrix.elements
   uniforms.extent.value.set(1/projection[0],1/projection[5])
   uniforms.clipRange.value.set(camera.near,camera.far)
   renderer.setRenderTarget(target)
   try{renderer.render(world,camera)}finally{renderer.setRenderTarget(null)}
   const shadowUpdate=renderer.shadowMap.autoUpdate
   renderer.shadowMap.autoUpdate=false
   renderer.info.autoReset=false
   try{renderer.render(scene,eye)}finally{
     renderer.shadowMap.autoUpdate=shadowUpdate
     renderer.info.autoReset=true
   }
 }
}
