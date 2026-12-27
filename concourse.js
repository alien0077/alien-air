// Associate mapped gate nodes with nearby large building outlines. We don't
// invent bridge bearings or parking centrelines when the source lacks them.
export function terminals(gates,buildings,airport){
 const matched=new Set(),candidates=[]
 for(const [priority,b] of buildings){
   const [h,base,...p]=b
   if(base||h>82||priority<34*(h+4))continue
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
   for(let i=0;i<p.length;i+=2){
     x0=Math.min(x0,p[i]/2);x1=Math.max(x1,p[i]/2)
     z0=Math.min(z0,p[i+1]/2);z1=Math.max(z1,p[i+1]/2)
   }
   candidates.push({b,p,x0,x1,z0,z1})
 }
 for(const [x,z] of gates){
   let pick=null,dist=24
   for(const c of candidates){
     if(x<c.x0-24||x>c.x1+24||z<c.z0-24||z>c.z1+24)continue
     const p=c.p
     for(let i=0;i<p.length;i+=2){
       const j=(i+2)%p.length,u=p[i]/2,v=p[i+1]/2,dx=p[j]/2-u,dz=p[j+1]/2-v
       const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
       const d=Math.hypot(x-u-t*dx,z-v-t*dz)
       if(d<dist){dist=d;pick=c}
     }
   }
   if(!pick||matched.has(pick.b))continue
   matched.add(pick.b)
   const ring=[]
   for(let i=0;i<pick.p.length;i+=2)ring.push([pick.p[i]/2,pick.p[i+1]/2])
   ring.push(ring[0])
   airport.push(['terminal','',0,pick.b[0]>6?pick.b[0]:15,ring])
 }
 return matched
}
