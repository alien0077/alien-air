import * as T from 'three'
// Copper folds sweep diagonally from shoulder to hip. The folds use phase
// offsets across the body to avoid the radial symmetry of a turned cone.
export function robe({add,box,oval,beam,shaft}){
 const rows=[[47,8.2,6.4,0],[49,8.1,6.2,.2],[52,7.54,5.67,.55],[57,6.48,4.68,.9],[61,5.76,4.2,.8],[64,5.84,4.55,.43],[65,5.68,4.62,.12],[66.8,5.18,4.21,0],[69.5,5.72,4.28,-.47],[71.8,6.27,3.87,-.61],[73,5.28,3.21,-.68],[73.64,2.33,2.51,-.24],[74.12,1.95,1.91,-.11]]
 const pts=[],ix=[],n=114
 for(let i=0;i<=(rows.length-1)*10;i++){
   const j=Math.min(rows.length-2,Math.floor(i/10)),f=i/10-j
   const [y,w,r,x]=rows[j].map((a,k)=>a+(rows[j+1][k]-a)*f)
   for(let k=0;k<n;k++){
     const a=k*2*Math.PI/n
     const drape=Math.sin(a*13+y*.139+Math.sin(a*3+y*.26))*.29+.16*Math.sin(a*24-y*.16)
     const across=Math.sin(a),front=Math.max(0,Math.cos(a))
     const line=y-66-4.9*across-1.8*across*across
     const sash=Math.exp(-((line/1.63)**2))*(.58+.39*Math.cos(line*5))
     const gather=Math.sin(2.24*(y-3.8*across*across+1.4*across)+.36*Math.cos(a*5))
     const weight=1/(1+Math.exp(61-y))
     const d=(drape*(1-.54*weight)+weight*(.19*gather+front*sash+.18*front*Math.cos(16*a+y*.51)))*(y>73?.35:1)
     pts.push(x+(w+d)*Math.sin(a),y,(r+d)*Math.cos(a))
     if(i){
       const b=i*n+k,c=i*n+(k+1)%n
       ix.push(b-n,c-n,b,c-n,c,b)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
 add(g,0x629884,0,0,0)
 // Swooping folds run around the sleeve and fall below the elbow.
 const sleeve=[],faces=[],segments=64
 for(let j=0;j<=60;j++){
   const t=Math.min(56,j)/56,lip=Math.max(0,j-56)/4
   for(let i=0;i<segments;i++){
     const a=i*Math.PI*2/segments,c=Math.cos(a),v=Math.sin(a)
     const ridge=.26*Math.sin(t*23+1.5*c+.6*Math.sin(3*a))+.1*Math.cos(t*42+1.7*c)
     const r=2.87-.71*t+ridge+.11*Math.cos(8*a)-1.18*lip*lip
     const x=-4.35-2.99*t+r*c
     const y=70.8+5.96*t+(1-lip)*(1.47*c+.33*Math.sin(2*a))-1.7*(1-c*c)*(1-t)+.15*Math.sin(lip*Math.PI)-.25*lip
     sleeve.push(x,y,r*v+.19*t)
     if(j){
       const p=j*segments+i,q=j*segments+(i+1)%segments
       faces.push(p-segments,q-segments,p,q-segments,q,p)
     }
   }
 }
 const cuff=new T.BufferGeometry()
 cuff.setAttribute('position',new T.Float32BufferAttribute(sleeve,3))
 cuff.setIndex(faces);cuff.computeVertexNormals()
 add(cuff,0x699986,0,0,0)
 for(let j=0;j<4;j++){
   oval(0x79aa92,-8.59,84.04+j*.55,2.33,.94,.3,.51)
   oval(0x689c88,-9.29,84.04+j*.55,1.96,.51,.29,.67)
   oval(0x79aa92,5.78+j*.06,66.62+j*.44,4.04,.79,.24,.31)
 }
 beam(0x79aa92,[-7.97,84.3,2.21],[-8.89,85.96,2.37],.4,.27)
 // Vertical ribs beneath the gallery, turned collars and a two-tier railing.
 for(const [y,r,t,h] of [[82.76,.26,.79,.89],[83.25,.86,.85,.22],[86.91,1.01,1.04,.2],
      [87.49,.96,1.95,.99],[88.06,2.19,2.2,.23],[88.37,1.16,1.26,.47],[89.02,1.19,1.61,.93],[89.55,1.67,1.62,.2]]){
   shaft(0x689c88,-8.8,y,1.5,r,t,h,32)
 }
 for(let i=0;i<24;i++){
   const a=i*Math.PI/12,x=Math.sin(a),z=Math.cos(a)
   beam(0x79aa92,[-8.8+x*.99,87,1.5+z*.99],[-8.8+x*1.94,87.95,1.5+z*1.94],.076,.096)
   beam(0x487566,[-8.8+x*2.03,88.14,1.5+z*2.03],[-8.8+x*2.03,89.39,1.5+z*2.03],.048)
 }
 for(const y of [88.59,89.37]){
   const rail=new T.TorusGeometry(2.03,.062,6,48)
   rail.rotateX(Math.PI/2);add(rail,0x487566,-8.8,y,1.5)
 }
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   for(let j=-4;j<=4;j++)box(0x948272,Math.sin(a)*8.13+j*1.87*Math.cos(a),29,Math.cos(a)*8.13-j*1.87*Math.sin(a),.55,14,.79).rotation.y=a
 }
 for(const y of [12,14,19,23,36,39,45,47]){
   const r=y<15?19:y<24?16:y<40?13.6:11.6
   shaft(0xd6c4a7,0,y,0,r,r,.47,4).rotation.y=Math.PI/4
 }
}

// Twisted ridges rise from the broad gold cup into a swept flame.
export function torchFlame(add,gold){
 const pts=[],ix=[],n=52
 for(let j=0;j<=32;j++){
   const t=j/32
   for(let i=0;i<n;i++){
     const a=i*Math.PI*2/n
     const groove=.14*Math.cos(7*a-5*t)+.055*Math.sin(13*a-9*t)
     const r=(1.25+.41*Math.sin(t*2*Math.PI)+groove)*(1-t)**.78+.014
     const y=89.77+3.55*t+.48*Math.sin(5*a-4*t)*Math.sin(Math.PI*t)
     pts.push(r*Math.sin(a)+.64*t-.31*Math.sin(t*6),y,r*Math.cos(a)+.2*Math.sin(4*t))
     if(j){
       const p=j*n+i,q=j*n+(i+1)%n
       ix.push(p-n,q-n,p,q-n,q,p)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setIndex(ix);g.computeVertexNormals()
 add(g,gold,-8.8,0,1.5)
}
