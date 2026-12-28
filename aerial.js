// Project the same north-up imagery on ground, concrete and roofs.
// All patches use metres relative to the region origin. No extra GPU copies.
export function project(shader,u){
 Object.assign(shader.uniforms,{aerial:u.closeUp,aerialBounds:u.closeRect,localPhoto:u.inset,localBounds:u.insetRect})
 shader.vertexShader='varying vec2 groundPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n groundPoint=(modelMatrix*vec4(position,1.)).xz;')
 shader.fragmentShader=`
 varying vec2 groundPoint;
 uniform sampler2D aerial,localPhoto;
 uniform vec3 aerialBounds,localBounds;
 vec4 patchColor(sampler2D tex,vec3 bounds){
   vec2 q=(groundPoint-bounds.xy)/max(bounds.z,1.);
   float edge=max(abs(q.x-.5),abs(q.y-.5));
   if(bounds.z<=1.||edge>=.5)return vec4(0.);
   return vec4(texture2D(tex,q).rgb,1.-smoothstep(.38,.5,edge));
 }
 vec3 ortho(vec3 fallback){
   vec4 broad=patchColor(aerial,aerialBounds),fine=patchColor(localPhoto,localBounds);
   return mix(mix(fallback,broad.rgb,broad.a),fine.rgb,fine.a);
 }
 `+shader.fragmentShader
}
export function metalRoof(mat,u){
 mat.onBeforeCompile=shader=>{
   project(shader,u)
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     vec2 m=groundPoint;
     vec3 local=ortho(vec3(.56));
     vec2 grid=m/vec2(12.,26.);
     vec2 seam=abs(fract(grid+.5)-.5);
     float rib=sin(m.x*7.85)*.055*(1.-smoothstep(.12,.8,fwidth(m.x)));
     float joint=(1.-smoothstep(.002,.016+length(fwidth(grid)),min(seam.x,seam.y)))*.29;
     float tile=fract(sin(dot(floor(grid),vec2(3.56,17.4)))*431.7);
     vec3 reflectance=clamp(pow(local,vec3(1.85))+.08,.12,.84);
     diffuseColor.rgb=mix(diffuseColor.rgb,reflectance,localBounds.z>1.?.81:.58)
       *(.89+.11*tile+rib-joint);
   `)
 }
}
