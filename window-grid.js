// One facade UV unit is a structural bay or storey. Keep the window grid
// aligned with the physical fins even when a wall is many atlas widths long.
export function bayLayout(width,levels,x,z){
 const seed=Math.abs(Math.round(31*x+73*z))
 const office=levels>=9
 const kind=office?[2,4,5,2,5,4,0][seed%7]:levels<=2&&width>=31?3:seed%2
 const bays=Math.max(1,Math.round(width/(office?4.65:3.75)))
 return {bays,kind,seed}
}
export function wallGrid(uv,width,levels,x,z){
 const {bays,kind,seed}=bayLayout(width,levels,x,z)
 const a=kind*1024+seed%12,b=seed%11
 uv.push(a,b,a+bays,b,a+bays,b+levels,a,b+levels)
 return {bays,kind}
}

// Real projections for the nearest buildings. Each strip enters the existing
// indexed mesh and gets culled together with its parent, with no new draws.
export function relief(buf,b,d,base,top,levels,grid){
 const {bays,kind}=grid,dx=d.x-b.x,dz=d.y-b.y,w=Math.hypot(dx,dz)
 if(w<6||top-base<6||w>275||bays>70)return
 const nx=dz/w,nz=-dx/w
 const {v,uv,rgb,ix}=buf
 // A four-sided channel with a front and a sunlit top lip.
 function strip(l,r,y,h,depth,c){
   const offset=v.length/3
   for(const [k,t,f,s] of [[l,0,0,.46],[r,0,0,.46],[l,1,0,.88],[r,1,0,.88],[l,0,1,.76],[r,0,1,.76],[l,1,1,1],[r,1,1,1]]){
     v.push(b.x+dx*k+nx*depth*f,y+t*h,b.y+dz*k+nz*depth*f)
     uv.push(-8192,0);rgb.push(s*c,s*c*.99,s*c*.96)
   }
   for(const i of [4,6,5,5,6,7,2,3,6,6,3,7,0,2,4,4,2,6,1,5,3,3,5,7,0,4,1,1,4,5])ix.push(offset+i)
 }
 const height=top-base,step=height/levels
 if(levels>=5){
   const gap=kind===2?3:kind===4?2:4
   for(let i=0;i<=bays;i+=gap){
     const a=(kind===4?.23:.34)/w
     strip(Math.max(0,i/bays-a),Math.min(1,i/bays+a),base,height,.46,kind===5?.23:.43)
   }
   for(let i=4;i<levels;i+=kind===5?4:8)strip(0,1,base+i*step-.29,.54,.66,.56)
 }
 strip(0,1,top-.23,.59,.32,.61)
}

export const glazing=`
 float hashPane(vec2 p){
   vec3 t=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
   t+=dot(t,t.yzx+19.19);
   return fract((t.x+t.y)*t.z);
 }
 float boxPane(vec2 p,vec2 radius,vec2 aa){
   vec2 mask=1.-smoothstep(radius-aa,radius+aa,abs(p-.5));
   return mask.x*mask.y;
 }
`
export const wallColor=`
   vec2 unit=vMapUv;
   float style=floor(unit.x/1024.);
   unit.x-=style*1024.;
   bool glass=style==2.||style>=4.;
   float band=glass?2.:style;
   vec2 atlasUV=vec2((mod(unit.x,16.)+band*16.)/64.,unit.y/12.);
   vec2 dx=dFdx(unit)/vec2(64.,12.),dy=dFdy(unit)/vec2(64.,12.);
   vec3 baseMap=textureGrad(map,atlasUV,dx,dy).rgb;
   vec2 pixel=fwidth(unit),aa=clamp(pixel*.54,.006,.47);
   float visible=1.-smoothstep(.38,1.18,max(pixel.x,pixel.y));
   vec2 grid=fract(unit);
   vec2 cell=floor(unit);
   float rnd=hashPane(cell+floor(groundPoint*.0001)*18.);
   float stack=hashPane(vec2(cell.x,style+37.));
   float row=hashPane(vec2(cell.y,style));
   vec2 size=style==0.?vec2(.335,.322):style==1.?vec2(.405,.395):
      style==2.?vec2(.451,.407):style==3.?vec2(.408,.178):
      style==4.?vec2(.356,.37):vec2(.418,.316);
   float frame=boxPane(grid,size+.045,aa);
   float pane=boxPane(grid,size,aa);
   float bar=(1.-smoothstep(.013,.017+aa.x,abs(grid.x-.5)))*(1.-smoothstep(.04,.26,pixel.x));
   float blind=step(.73,rnd)*smoothstep(1.42-rnd,1.45-rnd,grid.y);
   float angle=abs(dot(normalize(vViewPosition),normalize(vNormal)));
   float sheen=pow(1.-angle,3.);
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(vNormal)),viewMatrix);
   float tower=hashPane(vec2(floor((ray.x+ray.z*.5)*31.),5.));
   float skyline=smoothstep(-.015,.025,ray.y-.34*tower+.12);
   float clouds=.5+.5*sin(ray.x*11.+ray.y*18.+sin(17.*ray.y)*1.3);
   vec3 reflected=mix(vec3(.042,.08,.112),vec3(.34,.51,.65),sheen);
   reflected=mix(reflected,mix(vec3(.024,.046,.052)+tower*.096,vec3(.21,.38,.51)+.19*clouds,skyline),.45);
   reflected*=.31+stack*.72+row*.45+.27*grid.y;
   if(style==4.)reflected*=vec3(.53,.74,.83);
   if(style==5.)reflected*=vec3(.73,.85,.94);
   float nearDetail=1.-smoothstep(.046,.28,max(pixel.x,pixel.y));
   if(nearDetail>0.){
     // Glass panels are not perfectly coplanar. The reflected scenery stays
     // continuous over a wall, with small changes at individual joints.
     vec3 r=normalize(ray+vec3(stack-.5,rnd-.5,row-.5)*.019);
     vec3 cityLight=ambientPhoto(r,clamp(log2(max(.004,pixel.x)*80.),.65,4.));
     reflected=mix(reflected,vec3(.022,.045,.06)+cityLight*(.94+.51*sheen),nearDetail*.90);
     vec3 eyeRay=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
     vec3 faceNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
     vec2 offset=vec2(dot(eyeRay,cross(vec3(0.,1.,0.),faceNormal)),eyeRay.y)/max(.28,angle);
     vec2 back=grid-offset*vec2(.36,.48);
     float inside=boxPane(back,vec2(.46,.45),aa);
     float lightBar=(1.-smoothstep(.016,.024+aa.y,abs(back.y-.795)))*step(.58,rnd);
     float office=step(.55,hashPane(vec2(floor(back.x*4.),rnd)));
     vec3 room=vec3(.045,.052,.06)+inside*(vec3(.105,.092,.078)*(.35+office*.65)+vec3(.51,.46,.35)*lightBar);
     reflected=mix(reflected,room,nearDetail*(1.-sheen)*(.17+.29*rnd));
   }
   float slats=sin(grid.y*153.)*(1.-smoothstep(.012,.048,pixel.y));
   vec3 interior=mix(reflected,vec3(.54,.51,.43)*(.88+.12*slats),blind*.75);
   interior=mix(interior,vec3(.125,.16,.184),bar);
   vec3 wall=style==2.?vec3(.21,.32,.39):style==4.?vec3(.48,.415,.369):
     style==5.?vec3(.43,.49,.52):style==1.?vec3(.69,.59,.47):vec3(.77,.755,.7);
   vec2 edge=abs(grid-.5)-size;
   float reveal=exp(-max(abs(edge.x),abs(edge.y))*.5)*exp(-abs(max(edge.x,edge.y))*14.);
   float runoff=(.5+.5*cos(unit.x*93.+sin(unit.x*41.)))*exp(-abs(edge.y)*6.);
   wall*=.85+.18*stack+.075*row-nearDetail*(reveal*.38+runoff*.071);
   vec3 bays=mix(wall,vec3(.09,.111,.13),frame);
   float transom=(1.-smoothstep(.006,.01+aa.y,abs(grid.y-.716)))*nearDetail;
   if(glass)interior*=1.-.58*transom;
   float seal=boxPane(grid,size-.018,aa);
   interior*=1.-nearDetail*(1.-seal)*.49;
   bays=mix(bays,interior,pane);
   bays=mix(bays,baseMap,.26*(1.-smoothstep(.065,.3,max(pixel.x,pixel.y))));
   vec3 distant=mix(wall,reflected,4.*size.x*size.y);
   diffuseColor.rgb*=mix(distant,bays,visible);
`
export const wallLight=`
   if(vMapUv.x<0.)totalEmissiveRadiance=vec3(0.);
   else{
     vec2 q=vMapUv;
     float type=floor(q.x/1024.);
     q.x-=1024.*type;
     vec2 tc=vec2((mod(q.x,16.)+min(type,2.)*16.)/64.,q.y/12.);
     if(type==3.)tc.x+=.25;
     totalEmissiveRadiance*=textureGrad(emissiveMap,tc,dFdx(q)/vec2(64.,12.),dFdy(q)/vec2(64.,12.)).rgb;
   }
`
