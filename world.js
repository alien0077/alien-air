import {surfaceSampler} from './streets.js'
import {quarryHeight,installGiza} from './giza.js'
import desertSurface from './assets/materials/desert.jpg'
import {prepareModel} from './models.js'
import {installSights,landmarks} from './landmarks.js'
import {installTower} from './taipei101.js'
import {terrainPatches} from "./terrain-patches.js"
import {terrainHeight} from './terrain-height.js'
import {batchBoxes} from './airside.js'
import asphalt from './assets/materials/asphalt.jpg'
import normal from './assets/materials/asphalt-normal.jpg'
import {addCity} from './city.js'
import {fieldLights} from './lighting.js'
import {fieldData,facilities} from './field.js'
import planet from './assets/earth.jpg'
import * as T from 'three'
import {box,mesh} from './jet.js'
import {clamp,strip,D,runway} from './physics.js'
import meta from './assets/terrain.json'
import {photos,elevation} from './data.js'
import {monument} from './wonders.js'
const uniform=value=>({value})
const noiseCode=`
 uniform sampler2D grain;
 float n(vec2 p){return texture2D(grain,p*.00390625).r;}
 float fbm(vec2 p){
  return .5*n(p)+.25*n(p*2.12)+.125*n(p*4.24)+.0625*n(p*8.21)+.03125*n(p*17.);
 }
 uniform vec3 sun;
 uniform float dusk,night,cloud,flash,mist,eye;
 uniform vec3 cell;
 uniform float clock;
 varying vec3 wp;
 vec3 horizon(vec3 d){
   float t=pow(max(0.,dot(d,sun)),4.);
   return mix(vec3(.79,.89,.94),vec3(1.,.894,.735),t*.86)-dusk*vec3(.06,.18,.23);
 }`
const vert=`varying vec3 wp;
 varying vec2 coords;
 varying vec3 norm;
 void main(){
   coords=uv;norm=normal;
   wp=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const skyFrag=noiseCode+`
 void main(){
   vec3 ray=normalize(wp-cameraPosition);
   float y=max(.001,ray.y),bright=max(0.,dot(sun,ray));
   vec3 sky=mix(horizon(ray),mix(vec3(.115,.41,.692),vec3(.149,.22,.48),dusk),1.-exp(-3.55*y));
   vec2 cloudCoord=ray.xz/(y+.032)*vec2(1.3,2.)+vec2(clock*.014,11.);
   float a=fbm(cloudCoord),b=fbm(cloudCoord*3.8);
   float wisps=fbm(cloudCoord*vec2(2.6,8.2)+b*.9);
   sky+=vec3(.12,.105,.094)*smoothstep(.52,.75,wisps)*smoothstep(.03,.34,y);
   a+=.13*(wisps-.47);
   float coverage=smoothstep(.505,.65,a*.76+b*.24)*smoothstep(.012,.099,y);
   vec3 cumulus=mix(vec3(1.,.985,.963),vec3(.64,.741,.84),smoothstep(.56,.82,a)*.84);
   sky=mix(sky,cumulus-dusk*vec3(0.,.16,.28),coverage*.95);
   sky+=pow(bright,15.)*vec3(.32,.22,.104)+pow(bright,300.)*.55+smoothstep(.9998,.9999,bright)*.63;
   sky=mix(sky,vec3(.25,.31,.38)+.28*(a-.45),cloud*.86);
   float stars=step(.997,n(floor(ray.xy*1200.+ray.z*245.)))*smoothstep(.03,.36,ray.y);
   sky=mix(sky,vec3(.012,.027,.069)+vec3(.05,.095,.135)*(1.-smoothstep(.0,.45,ray.y))+stars*.85*(1.-cloud),night);
   if(cell.z>.03){
     float edge=distance(normalize(ray.xz),cell.xy)/cell.z;
     float p=fbm(ray.xy*27.+ray.z*11.+clock*.018);
     float core=(1.-smoothstep(.55,1.32,edge+.38*(p-.5)));
     float crown=1.-smoothstep(.06,.15,ray.y-cell.z*(.36+.43*(p-.5)-.11*edge));
     sky=mix(sky,vec3(.24,.26,.31)*(p+.39)*(1.-night*.81),core*crown);
   }
   gl_FragColor=sRGBTransferEOTF(vec4(sky+flash,1.));
   #include <colorspace_fragment>

 }`
const landFrag=noiseCode+`
 uniform sampler2D sandMap; uniform sampler2D mosaic; uniform vec3 geoRef;
 uniform float sea,extent,arid;
 uniform vec3 threshold;
 uniform sampler2D overlay,detailMap,closeUp,pathMap,inset;
 uniform vec3 closeRect,pathRect,insetRect;
 vec3 regionColor(vec3 base,sampler2D photo,vec3 rect){
   if(rect.z<=1.)return base;
   vec2 tex=(wp.xz-rect.xy)/rect.z;
   float edge=max(abs(tex.x-.5),abs(tex.y-.5));
   return mix(base,texture2D(photo,tex).rgb,1.-smoothstep(.345,.5,edge));
 }
 varying vec2 coords;
 varying vec3 norm;
 void main(){
   vec3 d=wp-cameraPosition;
   float dist=length(d);
   d/=dist;
   vec3 col=texture2D(mosaic,coords).rgb;
   if(geoRef.z>.5){
     vec2 ll=geoRef.xy+vec2(wp.x/cos(radians(geoRef.y)),-wp.z)/111195.;
     col=texture2D(mosaic,vec2(.5+ll.x/360.,.5-ll.y/180.)).rgb;
     float f=fbm((wp.xz+geoRef.xy*vec2(105000.,-111195.))*.00028);
     col=mix(col*1.25,vec3(.91,.955,.99),smoothstep(.53,.69,f)*.93);
     if(eye>.5&&cell.z>.1){
       vec2 rel=wp.xz/85000.-cell.xy/cell.z;
       float radius=length(rel);
       float spiral=sin(4.*atan(rel.x,rel.y)-radius*24.+clock*.001);
       float band=smoothstep(.08,.22,radius)*(1.-smoothstep(.8,1.35,radius));
       col=mix(col,vec3(.78,.81,.85)+.14*spiral,band*(.78+.20*spiral));
     }
     col=mix(col,horizon(d),smoothstep(8000.,54000.,dist)*.94+.06);
     gl_FragColor=sRGBTransferEOTF(vec4(col*(1.-.92*night)*(1.-.6*cloud)+flash,1.));
   #include <colorspace_fragment>
   return;
   }
   col=regionColor(regionColor(col,pathMap,pathRect),closeUp,closeRect);
   col=regionColor(col,inset,insetRect);
   float lamps=0.;
   if(extent>0.){
     vec2 pixel=.5+wp.xz/extent;
     vec4 roads=texture2D(overlay,pixel);
     if(night>.01)lamps=roads.a*smoothstep(.48,.64,roads.r)*(.28+.72*n(floor(wp.xz/25.)));
     col=mix(col,roads.rgb,roads.a*(insetRect.z>1.?.52:.86)*(1.-smoothstep(.47,.5,max(abs(pixel.x-.5),abs(pixel.y-.5)))));
   }
   if(arid>.5){
     vec2 dirt=wp.xz*.19;
     float sand=.55*fbm(dirt)+.32*fbm(dirt*3.55)+.13*n(dirt*8.);
     float shade=smoothstep(.075,.35,col.r-col.b);
     col=mix(col,vec3(.80,.692,.55)*(.69+.54*sand+.23*(col.r-.5)),shade*.48);
     if(dist<1400.){
       vec3 fine=texture2D(sandMap,wp.xz*.066).rgb;
       vec3 broad=texture2D(sandMap,vec2(wp.x+wp.z,wp.z-wp.x)*.012).rgb;
       vec3 rock=(fine*.66+broad*.34)*vec3(1.42,1.36,1.26);
       col=mix(col,rock,(1.-smoothstep(80.,1400.,dist))*shade*.78);
     }
   }
   if(threshold.z>0.){
     vec2 field=vec2(dot(wp.xz,threshold.xy),dot(wp.xz,vec2(-threshold.y,threshold.x)));
     float margin=1.-smoothstep(78.,174.,abs(field.y));
     margin*=smoothstep(-240.,-60.,field.x)*(1.-smoothstep(threshold.z+60.,threshold.z+220.,field.x));
     float bands=step(.5,fract(field.y/23.));
     vec3 verge=mix(vec3(.335,.351,.21),vec3(.525,.48,.33),arid);
     verge*=.71+fbm(wp.xz*.075)*.57+bands*.076;
     col=mix(col,verge,margin*(insetRect.z>1.?.24:.52));
   }
   float light=dot(normalize(norm),sun);
   float detail=dist>2450.?.5:mix(fbm(wp.xz*.085),.5,smoothstep(200.,2400.,dist));
   float woods=step(col.r*1.09,col.g)*step(col.b*.91,col.g);
   col=mix(col,col*vec3(.89,.94,.81),woods);
   col=pow(col,vec3(1.045))*(.71+.32*light+.55*(detail-.5));
   if(dist<3400.){
     float blend=1.-smoothstep(80.,3400.,dist);
     float rough=n(wp.xz*1.79)+.65*n(wp.xz*6.7);
     col*=1.+(rough-.825)*blend*.14;
   }
   if(extent>0.&&dist<1300.){
     vec3 turf=texture2D(detailMap,wp.xz/6.).rgb;
     col*=1.+(turf.g-.38)*woods*.66*(1.-smoothstep(220.,1300.,dist));
   }
   col*=1.-smoothstep(.53,.71,fbm(wp.xz*.00032+clock*.001))*mix(.12,.41,cloud);
   col+=vec3(.09,.10,.065)*woods*(n(wp.xz*.23)-.45)*(1.-smoothstep(100.,1800.,dist));
   col=mix(col,vec3(.104,.184,.252),.09);
   float waterWeight=(1.-smoothstep(.3,9.,wp.y))*max(smoothstep(.025,.09,col.b-col.r),1.-smoothstep(.135,.22,max(col.r,col.g)));
   if(sea>.5 && waterWeight>.001){
     vec3 shore=col;
     float shallow=smoothstep(.118,.32,col.g);
     vec2 w=wp.xz*vec2(.074,.25);
     float wave=fbm(w+clock*.43)+.29*fbm(w*2.5-clock*.36);
     col=mix(vec3(.036,.152,.219),vec3(.081,.293,.341),shallow);
     col+=vec3(.29,.49,.62)*(wave-.61)*mix(.39,.11,smoothstep(50.,1550.,dist));
     vec3 spec=normalize(vec3((wave-.66)*.34,1.,(detail-.5)*.27));
     float glint=pow(max(0.,dot(reflect(d,spec),sun)),140.);

   float ripples=fbm(wp.xz*vec2(.48,1.33)-clock*.26);
   float fresnel=pow(1.-clamp(-dot(d,spec),0.,1.),4.);
   col=mix(col,vec3(.55,.679,.756),.63*fresnel);
   col+=vec3(.18,.24,.27)*(ripples-.5)*(1.-smoothstep(100.,2000.,dist));
     col+=vec3(1.,.89,.58)*glint*1.7;
  
     col=mix(shore,col,waterWeight);
   }
   col*=mix(vec3(1.),vec3(1.,.76,.6),dusk);
   float haze=1.-exp(-dist*mix(.000054,.000023,smoothstep(.15,.88,-d.y)));
   col=mix(col,mix(vec3(.43,.625,.773),horizon(d),smoothstep(3000.,23500.,dist)),haze);
   col=mix(col,horizon(d),smoothstep(14700.,21700.,dist));
   col*=1.-cloud*.43;
   col=mix(col,col*vec3(.075,.105,.19)+vec3(.004,.01,.022)+vec3(.89,.53,.21)*lamps*(1.-smoothstep(5500.,12500.,dist)),night);
   col=mix(col,mix(vec3(.52,.6,.66),vec3(.036,.064,.118),night),1.-exp(-dist*mist));
   gl_FragColor=sRGBTransferEOTF(vec4(col+flash,1.));
   #include <colorspace_fragment>

 }`
function airport(group,row,u){
 facilities(group,row,u);fieldLights(group,row)
 const code=row[3].split(' ').at(-1)
 const field=new T.Group();field.rotation.y= -row[6]*D;field.position.y=row[7]+.25;field.scale.set((row[9]||60)/60,1,(row[8]||3660)/3660);group.add(field)
 const mat=c=>new T.MeshLambertMaterial({color:c})
 function repeat(url,x,y,srgb=true){
   const t=new T.TextureLoader().load(url,()=>group.userData.version++)
   if(srgb)t.colorSpace=T.SRGBColorSpace
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=8;return t
 }
 const white=mat(0xd4d3c8)
 const grey=new T.MeshStandardMaterial({map:repeat(asphalt,6,366),normalMap:repeat(normal,6,366,false),roughness:.86,color:0xb9b9b7})
 grey.normalScale.set(.27,.27)
 const stain=document.createElement('canvas');stain.width=256;stain.height=1024
 const rubber=stain.getContext('2d')
 let seed=37
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<420;i++){
   const j=i%2?1:-1,x=128+j*(19+rand()*45),y=rand()*650
   const ramp=rubber.createLinearGradient(0,y,0,y+350)
   ramp.addColorStop(0,'#15141500');ramp.addColorStop(.28,'#17181935');ramp.addColorStop(1,'#15141500')
   rubber.fillStyle=ramp;rubber.fillRect(x,y,rand()*4,350)
 }
 const rubberMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(stain),transparent:true,depthWrite:false})
 for(const z of [-480,-3180])mesh(field,new T.PlaneGeometry(28,660),rubberMat,0,.162,z).rotation.x=-Math.PI/2
 const lamp=new T.MeshBasicMaterial({color:0xe2dbc4})
 box(field,grey,0,0,-1830,60,.12,3660)
 for(let i=0;i<3660;i+=60){
   if(i>=120&&i<3540)box(field,white,0,.098,-i-15,.95,.03,30)
   for(const j of [-1,1]){
     box(field,white,j*29,.1,-i-30,.56,.04,60)
     box(field,lamp,j*31,.2,-i,.28,.3,.28)
   }
 }
 const reverse=String((Number(code.slice(0,2))+17)%36+1).padStart(2,'0')+({L:'R',R:'L',C:'C'}[code[2]]||'')
 for(const end of [0,1]){
   const along=d=>end?d-3660:-d
   box(field,white,0,.1,along(2),59,.04,1.65)
   for(const j of [-1,1]){
     for(let k=0;k<7;k++)box(field,white,j*(3+k*3.7),.12,along(25),2,.04,32)
     box(field,white,j*13,.12,along(320),7,.04,47)
     for(const d of [150,450,600,750,900])for(let k=0;k<(d<300?3:d<700?2:1);k++){
       box(field,white,j*(11+2.7*k),.101,along(d),1.7,.04,22)
     }
   }
   const label=end?reverse:code
   const c=document.createElement('canvas');c.width=c.height=256
   const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 140px Arial';ctx.fillText(label.slice(0,2),128,128);ctx.font='bold 100px Arial';ctx.fillText(label.slice(2),128,231)
   const item=mesh(field,new T.PlaneGeometry(26,48),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true}),0,.18,along(84))
   item.rotation.x=-Math.PI/2;item.rotation.z=end*Math.PI
 }
 for(let i=0;i<24;i++)for(let j=-2;j<=2;j++)box(field,lamp,j,1,i*30,.32,.32,.32)
 batchBoxes(field)
}
export function makeWorld(row){
 const key=row[0],cruise=key==='ocean',group=new T.Group(),[size,ox,oz]=cruise?[118000,.5,.5]:meta[key],heights=cruise?null:new Uint16Array(elevation[key].buffer)
 const field=!!fieldData(key)
 const dem=terrainHeight(row,[size,ox,oz],heights,field)
 const height=key==='giza'?quarryHeight(dem,landmarks):dem
 const noise=new Uint8Array(256*256)
 let seed=38
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<noise.length;i++)noise[i]=rand()*255
 const grain=new T.DataTexture(noise,256,256,T.RedFormat);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=grain.minFilter=T.LinearFilter;grain.needsUpdate=true
 const texture=new T.TextureLoader().load(cruise?planet:photos[key])
 texture.wrapS=T.RepeatWrapping;texture.anisotropy=8;texture.flipY=false
 const uniforms={arid:uniform(['abs','giza','asw','cai','dubai','dxb','dwc','petra','abusimbel'].includes(key)?1:0),threshold:uniform(field?new T.Vector3(Math.sin(row[6]*D),-Math.cos(row[6]*D),row[8]):new T.Vector3()),cell:uniform(new T.Vector3()),eye:uniform(0),night:uniform(0),cloud:uniform(0),flash:uniform(0),mist:uniform(0),geoRef:uniform(new T.Vector3(0,0,cruise?1:0)),mosaic:uniform(texture),grain:uniform(grain),sun:uniform(new T.Vector3(-.84,.32,-.45).normalize()),dusk:uniform(0),clock:uniform(0),sea:uniform(['rio','tpe','sfo','lax','sin','syd','kix','khh','fuk','opera','liberty','dubai','online'].includes(key)?1:0)}
 uniforms.sandMap=uniform(grain)
 if(uniforms.arid.value){
   const sand=new T.TextureLoader().load(desertSurface,()=>{group.userData.version++})
   sand.wrapS=sand.wrapT=T.RepeatWrapping;sand.anisotropy=4
   uniforms.sandMap.value=sand;group.userData.sand=sand
 }
 const towerTop=installTower(group,row,height)
 addCity(group,key,height,rand,uniforms)
 const sky=mesh(group,new T.SphereGeometry(63000,32,20),new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:skyFrag,side:T.BackSide,depthWrite:false}))
 sky.renderOrder=100
 // Keep full DEM detail around the site, thin the lattice over the horizon.
 const packed=!cruise&&!field&&!['kumamoto','kawagoe'].includes(key)
 const resolution=cruise?2:256
 const warp=(t,origin)=>{
   const d=t-origin,edge=d<0?origin:1-origin
   const a=Math.abs(d)/edge
   // Resolve the narrow Corcovado summit without adding triangles.
   if(key==='rio')return origin+d*(.042+.958*a*a)
   return origin+d*(.5+.5*a*a)
 }
 const geo=new T.PlaneGeometry(size,size,resolution,resolution)
 geo.rotateX(-Math.PI/2);geo.translate((.5-ox)*size,0,(.5-oz)*size)
 const {position,uv}=geo.attributes
 for(let i=0;i<position.count;i++){
   const u=packed?warp(uv.getX(i),ox):uv.getX(i),v=packed?warp(1-uv.getY(i),oz):1-uv.getY(i)
   const x=(u-ox)*size,z=(v-oz)*size
   position.setXYZ(i,x,height(x,z),z);uv.setXY(i,u,v)
 }
 geo.computeVertexNormals()
 if(!cruise&&!field)group.userData.surface=surfaceSampler(position,resolution)
 terrainPatches(group,geo,resolution,new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:landFrag,side:T.DoubleSide}))
 const mark=towerTop??installSights(group,key,height,prepareModel,installGiza)??monument(group,key,height,false,prepareModel)
 if(group.userData.landmarks){
   const ground=new T.Group(),mat=new T.ShadowMaterial({opacity:.44,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
   for(const o of group.children){
     if(o.renderOrder!==90||o.geometry.boundingSphere.center.length()>o.geometry.boundingSphere.radius+1900)continue
     const receiver=new T.Mesh(o.geometry,mat)
     receiver.receiveShadow=true;ground.add(receiver)
   }
   group.userData.receivers=ground;group.add(ground)
 }
 if(field)airport(group,row,uniforms)
 return {group,sky,uniforms,height,mark,size,ox,oz,texture,center:cruise?null:row.slice(4,6),
   bounds:(x,z)=>Math.min(x+ox*size,(1-ox)*size-x,z+oz*size,(1-oz)*size-z)}
}

