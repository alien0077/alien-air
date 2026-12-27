import * as T from 'three'
// Copper folds sweep diagonally from shoulder to hip. The folds use phase
// offsets across the body to avoid the radial symmetry of a turned cone.
export function robe({add,box,oval,beam,shaft}){
 const rows=[[47,8.2,6.4,0],[49,8.1,6.2,.2],[52,7.54,5.67,.55],[57,6.48,4.68,.9],[61,5.76,4.2,.8],[64,5.84,4.55,.43],[65,5.68,4.62,.12],[66.8,5.18,4.21,0],[69.5,5.72,4.28,-.47],[71.8,6.27,3.87,-.61],[73,5.28,3.21,-.68],[73.64,2.33,2.51,-.24],[74.12,1.95,1.91,-.11]]
 const pts=[],ix=[],n=114
 for(let i=0;i<=(rows.length-1)*4;i++){
   const j=Math.min(rows.length-2,Math.floor(i/4)),f=i/4-j
   const [y,w,r,x]=rows[j].map((a,k)=>a+(rows[j+1][k]-a)*f)
   for(let k=0;k<n;k++){
     const a=k*2*Math.PI/n
     const drape=Math.sin(a*13+y*.139+Math.sin(a*3+y*.26))*.29+.16*Math.sin(a*24-y*.16)
     const fold=Math.sin(y*3.44+Math.sin(a)*6.7+Math.cos(a)*2.3)
     const weight=1/(1+Math.exp(62-y))
     const d=(drape*(1-.55*weight)+weight*fold*.21)*(y>73?.35:1)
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
 for(const side of [-1,1]){
   oval(0x4f766b,side*1.05,76.77,2.52,.49,.145,.21)
   beam(0x8bb29c,[side*.3,77.17,2.7],[side*1.73,77.03,2.1],.158,.212)
   for(let i=0;i<6;i++){
     const a=.86+i*.4
     oval(0x477866,Math.sin(a)*side*2.25,76.11,Math.cos(a)*2.66,.51,1.88,.68)
   }
 }
 oval(0x476659,0,74.94,2.61,.69,.099,.16)
 for(let i=0;i<26;i++){
   const a=i*2*Math.PI/26
   box(0x264238,3.04*Math.sin(a),78.34,3.04*Math.cos(a),.37,.56,.12).rotation.y=a
 }
 for(let j=0;j<4;j++)oval(0x8ab797,-8.39,84.15+j*.55,2.32,.82,.29,.51)
 for(let j=0;j<10;j++){
   const a=j*Math.PI/5
   beam(0x7eaa91,[-8.8+Math.sin(a)*1.81,87.6,1.5+Math.cos(a)*1.81],[-8.8+Math.sin(a)*2.35,89.69,1.5+Math.cos(a)*2.35],.12)
 }
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   for(let j=-4;j<=4;j++)box(0x948272,Math.sin(a)*9.46+j*2.04*Math.cos(a),29,Math.cos(a)*9.46-j*2.04*Math.sin(a),.55,14,.79).rotation.y=a
 }
 for(const y of [12,14,19,23,36,39,45,47]){
   const r=y<15?19:y<24?16:y<40?13.6:11.6
   shaft(0xd6c4a7,0,y,0,r,r,.47,4).rotation.y=Math.PI/4
 }
 const points=[]
 for(let i=0;i<22;i++){
   const a=i*Math.PI/11,r=i%2?33:48
   points.push(new T.Vector2(r*Math.cos(a),r*Math.sin(a)))
 }
 const star=new T.ExtrudeGeometry(new T.Shape(points),{depth:5,bevelEnabled:false})
 star.rotateX(-Math.PI/2);add(star,0x897862,0,-1,0)
}
