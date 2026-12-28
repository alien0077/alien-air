import wear from './assets/materials/worn-slab.jpg'
import {textile} from './reflected-light.js'
import {probe} from './reflected-light.js'
// Fresnel sky / ramp reflection and microfinish in object space.
// Keep the renderer on a single forward pass, including on integrated GPUs.
export function finish(material,style){
 if(material.userData.finish)return material
 material.userData.finish=style
 material.customProgramCacheKey=()=>style
 material.onBeforeCompile=s=>{
  const equipment=style==='vehicleGlass'||style==='fleet'
  if(equipment)probe(s,'apron')
  if(style==='fleet'){
    s.uniforms.wearMap={value:textile(wear)}
    s.fragmentShader='uniform sampler2D wearMap;\n'+s.fragmentShader
  }
  const soapstone=style==='soapstone',steel=style==='steel',glass=style==='glass',stone=style==='stone',monolith=style==='monolith',marble=style==='marble',patina=style==='patina',tile=style==='tile',skin=style==='skin',panel=style==='panel'
  s.vertexShader='varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localP=position;')
  s.fragmentShader='varying vec3 localP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 p8=localP;
   float speck=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
   ${style==='fleet'?`
    // Streaks and accumulated road dust anchored to the painted surface.
    vec2 surfaceUV=vec2(p8.x+.83*p8.z,p8.y+.41*p8.z);
    float patina=texture2D(wearMap,surfaceUV*.7).r;
    float u=p8.x+.83*p8.z;
    float wash=sin(u*58.+.32*sin(p8.y*9.))*cos(u*16.+p8.y*2.);
    float grime=1.-smoothstep(-.55,.13,p8.y+.054*wash);
    float grit=fract(sin(dot(floor(p8*210.),vec3(31.7,41.3,17.1)))*4932.);
    float fleck=(grit-.5)*(1.-smoothstep(.003,.012,length(fwidth(p8))));
    diffuseColor.rgb*=clamp(1.+(patina-.46)*1.41+.05*wash+.11*fleck+.046*speck,.54,1.24);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.079,.064),grime*(.22+.065*wash+.13*fleck));
   `:marble?`
    float vein=sin(p8.x*.85+p8.y*1.4+1.6*sin(p8.z*.55+p8.y*.7))*sin(p8.z*.9-p8.y*1.1);
    float fine=sin(p8.x*4.2+p8.y*5.1)*0.5+0.5;
    float panelG=1.-smoothstep(.008,.02+fwidth(p8.x*.35),min(abs(fract(p8.x*.35)-.5),abs(fract(p8.y*.42)-.5)));
    diffuseColor.rgb*=mix(vec3(.96,.94,.90),vec3(.84,.80,.75),smoothstep(.45,.95,abs(vein))*.38+panelG*.09)*(.96+.04*fine+.025*speck);
   `:soapstone?`
    // Irregular triangular soapstone tesserae fade into a quiet grey at distance.
    vec2 p=vec2(p8.x+.61*p8.z,p8.y+.32*p8.z)*23.;
    vec2 a=vec2(p.x-.5*p.y,p.y);
    float grout=min(min(fract(a.x),fract(a.y)),abs(fract(a.x)+fract(a.y)-1.));
    float cell=fract(sin(dot(floor(a),vec2(17.1,63.13))+step(1.,fract(a.x)+fract(a.y)))*43758.);
    float visible=1.-smoothstep(.2,1.1,length(fwidth(a)));
    diffuseColor.rgb*=.986+.025*speck+visible*((cell-.5)*.1-.12*(1.-smoothstep(.01,.07,grout)));
   `:patina?`
    float streak=sin(p8.x*2.4+p8.z*2.1+.4*sin(p8.y*.65))*sin(p8.x*5.7-p8.z*4.8);
    float rain=smoothstep(-.2,.85,streak)*smoothstep(0.,1.,fract(p8.y*.08));
    diffuseColor.rgb*=mix(vec3(.92,1.02,.96),vec3(.68,.84,.76),rain*.28)*(.95+.07*sin(p8.y*.9)+.035*speck);
   `:tile?`
    vec2 tc=vec2(p8.x+p8.z,p8.y)*2.1;
    float seam=1.-smoothstep(.015,.04+fwidth(tc.x),min(abs(fract(tc.x)-.5),abs(fract(tc.y)-.5)));
    float warm=fract(sin(dot(floor(tc),vec2(12.989,78.233)))*43758.5);
    diffuseColor.rgb*=mix(vec3(.96,.94,.89),vec3(1.02,1.01,.98),warm)*(.97+.025*speck-.045*seam);
   `:monolith?`
    float s1=sin(p8.y*1.65+.22*sin(p8.z*.19+p8.x*.17));
    float s2=sin(p8.y*4.3+.35*cos(p8.x*.31-p8.z*.21));
    float s3=sin(p8.y*10.5+.5*sin(p8.x*.75+p8.z*.55));
    float strata=.095*s1+.055*s2+.028*s3;
    float pit=sin(p8.x*2.9+p8.z*2.3)*sin(p8.y*3.7-p8.z*1.7);
    float lower=smoothstep(6.2,0.5,p8.y);
    vec2 cut=vec2(p8.x+p8.z,p8.y);
    float row=floor(cut.y*1.05);
    float seg=(cut.x+.42*sin(row*29.7))*.48;
    float block=fract(sin(dot(vec2(floor(seg),row),vec2(6.13,9.17)))*1743.);
    float joint=(1.-smoothstep(.008,.018+fwidth(seg),abs(fract(seg)-.5)))*(1.-smoothstep(.05,.55,fwidth(seg)));
    float repair=lower*smoothstep(10.,-6.,p8.z)*.38;
    float headWarm=smoothstep(10.5,16.5,p8.y);
    vec3 tint=mix(vec3(.93,.87,.78),vec3(.99,.94,.85),headWarm);
    float shade=.94+strata+.032*pit+.045*speck+repair*(.14*(block-.5)-.18*joint);
    diffuseColor.rgb*=tint*clamp(shade,.68,1.18);
   `:stone?`
    vec2 cut=vec2(p8.x+p8.z,p8.y);
    float row=floor(cut.y*1.16);
    float seg=(cut.x+.47*sin(row*41.17))*.59;
    float block=fract(sin(dot(vec2(floor(seg),row),vec2(5.71,8.33)))*1987.);
    float grit=sin(cut.x*1.9+sin(cut.y*.7))*sin(cut.y*2.4+sin(cut.x));
    float joint=(1.-smoothstep(.006,.012+fwidth(seg),abs(fract(seg)-.5)))*(1.-smoothstep(.05,.63,fwidth(seg)));
    diffuseColor.rgb*=vec3(.91,.89,.86)*(.94+.23*(block-.5)+.084*grit+.12*speck-.3*joint);
   `:panel?`
    diffuseColor.rgb*=.77+.062*speck+.23*smoothstep(-.24,.4,localP.y);
   `:`
    diffuseColor.rgb*=1.+speck*${steel?'.046':'.019'};
    ${skin?'diffuseColor.rgb*=1.-.17*exp(-abs(p8.y+1.)*.95)*(1.-smoothstep(5.,18.,abs(p8.z)));':''}
   `}
  `).replace('#include <opaque_fragment>',`
    ${soapstone||stone||monolith||panel?'':`
      vec3 v8=normalize(vViewPosition);
      vec3 reflected=inverseTransformDirection(reflect(-v8,normal),viewMatrix);
      float grazing=pow(1.-max(0.,dot(normal,v8)),3.);
      float horizon=smoothstep(-.036,.042,reflected.y);
      vec3 mirror=mix(vec3(.14,.125,.108),mix(vec3(1.28,1.52,1.68),vec3(.15,.36,.68),smoothstep(.0,.78,reflected.y)),horizon);
      ${equipment?`reflected.y*=.39;
      mirror=mix(mirror,ambientPhoto(normalize(reflected),${style==='vehicleGlass'?'0.7':'2.4'})*1.35,.85);`:''}
      mirror+=vec3(.78,.75,.68)*pow(max(0.,1.-abs(reflected.y)),24.);
      float lit=clamp(length(ambientLightColor)*.12+length(reflectedLight.indirectDiffuse)*2.5+length(reflectedLight.directDiffuse)*.62,.04,1.);
      outgoingLight+=mirror*lit*(${style==='vehicleGlass'?'.51+.41':style==='fleet'?'.073+.29':glass?'.19+.54':steel?'.18+.44':skin?'.055+.30':marble?'.06+.18':tile?'.05+.15':patina?'.04+.16':'.032+.18'}*grazing);
    `}
    #include <opaque_fragment>
  `)
 }
 return material
}
