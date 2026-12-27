import * as T from 'three'
// Terminal 1 follows the curved perimeter of the mapped Osaka island concourse.
// Fit ribs to the two measured footprint intersections of each transverse slice.
export function kansaiRoof(parent,row,p,elev){
 const a=row[6]*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
 const plan=p.map(([x,z])=>[s*x-c*z,c*x+s*z])
 const v=[],ix=[],colors=[]
 function slice(u){
   const cuts=[]
   for(let i=1;i<plan.length;i++){
     const [x,y]=plan[i-1],[X,Y]=plan[i]
     if((x>u)!==(X>u))cuts.push(y+(Y-y)*(u-x)/(X-x))
   }
   if(cuts.length<2)return
   const rear=Math.min(...cuts)-3,front=Math.max(...cuts)+3
   const arch=Math.min(1,(front-rear)/165)
   const start=v.length/3
   for(let j=0;j<=24;j++){
     const f=j/24,w=rear+f*(front-rear)
     const y=elev+1.4+Math.sin(Math.PI*f)*arch*17.8+(1-f)*4*arch
     v.push(s*u+c*w,y,-c*u+s*w)
     const tint=j%6===0?.51:.72
     colors.push(tint*.9,tint*.96,tint)
     const n=start+j
     if(start&&j)ix.push(n-26,n-25,n,n-26,n,n-1)
   }
 }
 for(let u=1440;u<3172;u+=4)slice(u)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(ix);g.computeVertexNormals()
 const obj=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.3,side:T.DoubleSide}))
 parent.add(obj)
}
// Approximate bridge lengths only where a stand terminates at T1.
export function kansaiBridges(data){
 const t=data.find(d=>d[0]==='terminal'&&d[4].length>200)?.[4]
 if(!t)return []
 const bridges=[]
 for(const [kind,ref,,,pts] of data){
   if(kind!=='parking_position')continue
   const [x,z]=pts.at(-1),[X,Z]=pts[0],length=Math.hypot(x-X,z-Z)
   if(length<50||length>180)continue
   let nearest=50,start
   for(let i=1;i<t.length;i++){
     const [a,b]=t[i-1],u=t[i][0]-a,v=t[i][1]-b
     const f=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
     const r=a+f*u,h=b+f*v,d=Math.hypot(r-x,h-z)
     if(d<nearest){nearest=d;start=[r,h]}
   }
   if(!start||nearest<9||bridges.some(b=>Math.hypot(b[4][0][0]-start[0],b[4][0][1]-start[1])<24))continue
   bridges.push(['jet_bridge',ref,0,0,[start,[x-6*(z-Z)/length,z+6*(x-X)/length]]])
 }
 return bridges
}
