import * as T from 'three'
// Two crossed sets of branches surround a small opaque crown. The crown
// stays visible from overhead, while the cutouts handle the uneven edge.
function branches(random){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')
 for(let i=0;i<132;i++){
   const a=random()*Math.PI*2,r=Math.sqrt(random())*97
   const x=128+r*Math.cos(a),y=128+r*Math.sin(a)
   g.strokeStyle='#665f4f';g.lineWidth=1.5
   g.beginPath();g.moveTo(128,166);g.lineTo(x,y);g.stroke()
   for(let j=0;j<65;j++){
     const b=random()*Math.PI*2,d=random()*28
     const light=Math.floor(114+random()*69+(238-y)*.28)
     g.fillStyle='rgb('+light+','+light+','+Math.floor(light*.86)+')'
     g.beginPath();g.ellipse(x+d*Math.sin(b),y+d*Math.cos(b),random()*5+1,random()*4+1,b,0,Math.PI*2);g.fill()
   }
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,alphaTest:.35})
}
export function plant(group,forest,rand,chunks){
 const mat=branches(rand),wood=new T.MeshLambertMaterial()
 const o=new T.Object3D(),col=new T.Color(),clusters=new Map()
 for(const p of forest){
   const x=Math.floor(p[0]/2400),z=Math.floor(p[1]/2400),key=x+':'+z
   if(!clusters.has(key))clusters.set(key,{x:(x+.5)*2400,z:(z+.5)*2400,points:[]})
   clusters.get(key).points.push(p)
 }
 const geo=new T.IcosahedronGeometry(1,0),card=new T.PlaneGeometry(2,2),pole=new T.CylinderGeometry(.14,.28,1,5)
 for(const {x,z,points} of clusters.values()){
   const add=(shape,material,n,range)=>{
     const obj=new T.InstancedMesh(shape,material,n);group.add(obj);chunks.push({obj,x,z,range});return obj
   }
   const n=points.length,crowns=add(geo,wood,n,7400),trunks=add(pole,wood,n,3950),leaves=add(card,mat,n*2,3750),tops=add(card,mat,n,4350)
   points.forEach(([px,pz,y],i)=>{
     const h=5+rand()*10,w=h*(.24+.21*rand()),a=rand()*Math.PI
     o.rotation.x=0;o.position.set(px,y+h*.18,pz);o.scale.set(1,h*.79,1);o.rotation.y=a;o.updateMatrix()
     trunks.setMatrixAt(i,o.matrix);trunks.setColorAt(i,col.set(0x473c32))
     o.position.y=y+h*.62;o.scale.set(w*.84,h*.33,w*.74);o.updateMatrix()
     col.setHSL(.21+rand()*.1,.23+rand()*.31,.13+rand()*.105)
     crowns.setMatrixAt(i,o.matrix);crowns.setColorAt(i,col)
     o.scale.set(w*1.27,h*.52,1);col.multiplyScalar(1.52)
     for(let j=0;j<2;j++){
       o.rotation.y=a+j*Math.PI/2;o.updateMatrix()
       leaves.setMatrixAt(i*2+j,o.matrix);leaves.setColorAt(i*2+j,col)
     }
     o.position.y=y+h*.81;o.scale.set(w*1.24,w*1.16,1)
     o.rotation.set(-Math.PI*.5,0,a);o.updateMatrix()
     tops.setMatrixAt(i,o.matrix);tops.setColorAt(i,col)
   })
 }
}
