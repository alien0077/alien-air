export function antiquities(id,{near,box,oval,shaft,beam}){
 const stone=0xd3ad79,sand=0xeac592,shadow=0x5f4738,white=0xe8dfc9
 if(['giza','khafre','menkaure'].includes(id)){
   const [side,h]=id==='giza'?[230.3,139]:id==='khafre'?[215,136]:[103,65]
   const n=near?Math.round(h/.86):8
   const size=i=>side/Math.SQRT2*(1-i/n*(id==='giza'?.957:.998))
   for(let j=0;j<n;j++){
     const cap=id==='khafre'&&j>n*.78
     const tone=cap?white:id==='menkaure'&&j<n*.21?0x996d59:[stone,0xd5b382,0xc8a16c,sand][j*17%4]
     const t=shaft(tone,0,h*(j+.5)/n,0,size(j),size(j+(cap||!near?1:.4)),h/n+.015,4)
     t.rotation.y=Math.PI/4
   }
   box(0x97724b,0,-1.5,0,side+6,3,side+6)
 }else if(id==='sphinx'){
   const buff=0xc8a472,light=0xd8be90,dark=0x9e7c50
   box(0xc9b086,0,-.55,1.5,24.5,1.15,74)
   box(light,0,-.22,25,18.2,.52,25)
   // Recumbent lion body with tapered waist and broad haunches
   oval(buff,0,4.2,-10,7.9,5.4,21)
   oval(light,0,4.8,8,7.4,5.4,9)
   for(const d of [-1,1]){
     oval(buff,d*5.6,3.8,-22,4.4,5.1,8.5)
     oval(light,d*5.35,2.2,22,2.7,2.4,13)
     box(light,d*5.35,.32,35.2,6.05,.72,6)
     for(let j=0;j<4;j++)oval(buff,d*5.35+(j-1.5)*1.38,.88,36.6,.6,.74,1.95)
     // Wide flared Nemes lappets draping onto chest
     box(buff,d*3.65,11.2,12.1,2.6,6.1,1.6)
   }
   // Curled tail wrapping around right haunch
   oval(buff,8.3,1.8,-22,1.2,1.1,6.5)
   // Dream Stele between forepaws
   box(0x8a5d47,0,2.2,19.4,2.35,3.4,.48)
   // Eroded neck & wide flat-topped Nemes royal headdress
   shaft(0xba9563,0,10.6,10.5,4.6,2.85,4.8)
   oval(buff,0,15.9,10.5,6.25,4.0,3.8)
   oval(light,0,15.5,12.0,2.65,2.95,2.6)
   box(0xb58f5e,0,17.85,13.15,4.9,.46,.95)
   oval(0xb08957,0,18.25,13.55,.42,.62,.42)
   for(const d of [-1,1]){
     oval(dark,d*.98,16.18,14.5,.48,.12,.14)
     oval(buff,d*2.82,15.72,11.65,.32,1.12,.58)
   }
   // Subtle serene lips (flat broken nose — no protruding cone)
   oval(dark,0,14.07,14.48,.9,.1,.14)
 }else if(id==='athens'){
   for(let j=0;j<3;j++)box(white,0,j*.43,0,33-j*.65,.48,73-j*.75)
   function pillar(x,z){
     shaft(white,x,6.32,z,.98,.74,10.55,near?20:8)
     box(white,x,11.62,z,2.03,.62,2.03)
     if(near)for(let k=1;k<=8;k++)shaft(0xbfae92,x,1.1+1.15*k,z,1-k*.028,1-k*.028,.038)
   }
   for(const d of [-1,1]){
     for(let j=0;j<17;j++)pillar(14.4*d,(j-8)*4.22)
     for(let j=1;j<7;j++)pillar((j-3.5)*4.11,d*33.76)
     box(white,d*14.4,12.9,0,2.2,2.4,70)
     box(white,0,12.9,d*33.76,30,2.5,2.4)
     box(0xcabfa9,d*9.4,5,-9,1.1,9,35)
     for(let k=0;k<9;k++)box(white,0,14+k*.35,d*33.8,31-3.5*k,.4,1.7)
   }
 }else if(id==='henge'){
   for(let i=0;i<30;i++){
     const a=i*Math.PI/15
     if([3,4,5,9,13,17,18,23,26].includes(i))continue
     const h=3.56+.8*Math.sin(i*7.45)**2
     const stone=box(0x998f7f,15*Math.sin(a),h/2,15*Math.cos(a),2.16,h,1.32)
     stone.rotation.y=a;stone.rotation.z=.067*Math.cos(i)
     const b=a+Math.PI/30
     if([0,1,6,7,10,11,14,15,19,20,21,27,28].includes(i))box(0xaea38e,15*Math.sin(b),4.3,15*Math.cos(b),3.27,1,1.33).rotation.y=b
   }
   for(let i=-2;i<=2;i++){
     const a=i*1.16,h=6.7-Math.abs(i)*.68
     for(const d of [-1,1])box(0x736e63,7*Math.sin(a)+d*1.32*Math.cos(a),h/2,7*Math.cos(a)-d*1.32*Math.sin(a),2.12,h,1.53).rotation.y=a
     if(i!==1)box(0x999384,7*Math.sin(a),h+.46,7*Math.cos(a),4.8,1.13,1.65).rotation.y=a
   }
 }else if(id==='abusimbel'){
   box(stone,0,14,-5,42,32,14)
   box(shadow,0,5,2,4.1,10,1)
   for(const x of [-16,-6,6,16]){
     box(stone,x,2,5,7,4,9)
     for(const s of [-1,1]){
       box(sand,x+s*1.2,4,8,2.15,8,2.63)
       oval(stone,x+s*1.2,1,10,1.42,1,2.44)
     }
     if(x===-6){oval(sand,-8,1.4,15,3,2,2.4);continue}
     shaft(sand,x,11,4.8,3.5,3.9,9)
     oval(sand,x,16.9,5.1,2.42,3.5,2.86)
     shaft(stone,x,20,5.1,2.43,1.75,3)
     for(const d of [-1,1])beam(stone,[x+d*3.1,13,5],[x+d*2.2,8.6,8],1.13,.84)
   }
   if(near)for(let i=-11;i<=11;i++)oval(0xad845e,i*1.7,29,2,.65,1.6,.6)
 }else if(id==='angkor'){
   // Authentic weathered dark moss-grey Khmer sandstone (replaces bright yellow cake)
   const khmer=0x6f6c61,moss=0x55594c,shade=0x34342e,cause=0x7c7669
   // Outer gallery base & grand west sandstone causeway
   box(cause,0,1.2,118,14,2.8,74)
   for(let j=0;j<3;j++){
     const r=92-j*31,y=j*6.2
     box(j===2?khmer:moss,0,y+2.5,0,r*2,5.4,r*2)
     for(const d of [-1,1]){
       box(shade,d*r,y+6.8,0,5.2,6.8,r*2-4);box(shade,0,y+6.8,d*r,r*2-4,6.8,5.2)
       box(khmer,0,y+10.5,d*r,r*2+1,1.9,7.6);box(khmer,d*r,y+10.5,0,7.6,1.9,r*2+1)
     }
     // Cruciform gallery entrance pavilions (gopuras)
     for(const d of [-1,1]){
       box(khmer,d*r,y+9.5,0,12,12,16)
       box(khmer,0,y+9.5,d*r,16,12,12)
     }
   }
   // Iconic 5 curved stepped lotus-bud prang towers (quincunx layout)
   for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1],[0,0]]){
     const x=a*29,z=b*29,h=a?34:54
     box(shade,x,22,z,14,10,14)
     box(khmer,x,27.5,z,16,2.2,16)
     for(let i=0;i<16;i++){
       const t=i/15
       // Curved lotus-bud taper: swells slightly then pinches gracefully to pointed spire
       const r=10.2*(1-t*0.86)*(0.88+0.20*Math.sin(t*Math.PI*1.15))
       shaft(i%2?0x636156:0x767264,x,28.5+i*(h-10)/16,z,r,r*.9,(h-10)/16+.18,8)
     }
     shaft(0x4f4e45,x,28.5+h-9,z,1.1,.18,5.5,8)
   }
 }
}
