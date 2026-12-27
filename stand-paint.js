import * as T from 'three'
// One metric overlay for the active parking bay. The airport-wide mask has
// too few pixels to represent hold lines, stop bars or lettering at eye level.
export function paintStand(group,{park,stand},height){
 const end=park.at(-1),prev=park.at(-2)
 const root=new T.Group()
 root.position.set(end[0],height+.109,end[1])
 root.rotation.y=Math.atan2(prev[0]-end[0],prev[1]-end[1])
 const c=document.createElement('canvas')
 c.width=1024;c.height=1536
 const ctx=c.getContext('2d')
 ctx.scale(12,12);ctx.translate(42.6667,14)
 const line=(color,width,pts)=>{
   ctx.beginPath()
   for(const [i,[x,y]] of pts.entries())i?ctx.lineTo(x,y):ctx.moveTo(x,y)
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 const white='#e0dfcf',yellow='#e0ae29',rubber='#342e26'
 for(const side of [-1,1]){
   const x=side*37
   for(const [offset,col] of [[0,white],[.31,'#ad3931'],[.62,white]])line(col,.18,[[x+offset,82],[x+offset,-8],[0,-8]])
   ctx.setLineDash([1.7,1.3])
   line(white,.2,[[side*28,80],[side*28,56],[x,56]])
   ctx.setLineDash([])
   for(let j=0;j<7;j++)line(white,.19,[[x,58+j*3],[side*28,61+j*3]])
   for(let j=0;j<8;j++)line('#30261c1c',.28,[[side*(4.2+j*.18),31],[side*(4.15+j*.18),68],[side*(4.26+j*.19),97]])
 }
 for(const [col,width] of [[rubber,.49],[yellow,.26]]){
   line(col,width,[[0,102],[0,-3]])
   for(const y of [-3,0,3,6,9])line(col,width,[[-2,y],[2,y]])
 }
 ctx.fillStyle=rubber;ctx.fillRect(-5,79,10,4.4)
 ctx.fillStyle=yellow;ctx.fillRect(-4.83,79.18,9.66,4.04)
 ctx.textAlign='center';ctx.font='bold 2.6px sans-serif';ctx.fillStyle=rubber;ctx.fillText(stand,0,82.18,9)
 const map=new T.CanvasTexture(c);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
 const m=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const plane=new T.Mesh(new T.PlaneGeometry(1024/12,128),m)
 plane.rotation.x=-Math.PI/2;plane.position.z=50;root.add(plane);group.add(root)
}
