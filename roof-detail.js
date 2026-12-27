// Inferred roof profiles on simple map footprints. Do not bridge courtyards.
export function ridge(ring,base,y,h,color,buf,key){
 if(ring.length!==4||h>12||['giza','dubai','angkor'].includes(key))return false
 const a=ring[0],b=ring[1],c=ring[2],d=ring[3]
 const w=a.distanceTo(b),l=b.distanceTo(c)
 if(Math.min(w,l)<4||Math.max(w,l)>29||Math.abs(w-c.distanceTo(d))+Math.abs(l-d.distanceTo(a))>2)return false
 const dot=(b.x-a.x)*(c.x-b.x)+(b.y-a.y)*(c.y-b.y)
 if(Math.abs(dot)>.16*w*l||Math.abs(a.x*17+a.y*7)%10>6)return false
 const {v,uv,rgb,ix}=buf,t=v.length/3,k=w<l?0:1
 const i=j=>base+((k+j)%4)
 const rise=Math.min(3.1,Math.min(w,l)*.26)
 for(const j of [0,2]){
   const p=ring[j+k],q=ring[(j+k+1)%4],x=(p.x+q.x)/2,z=(p.y+q.y)/2
   v.push(x,y+rise,z);uv.push(x/18-2048,z/18)
   rgb.push(color.r*1.06,color.g*1.06,color.b*1.06)
 }
 ix.push(i(0),t,i(1),i(1),t,t+1,i(1),t+1,i(2),i(2),t+1,i(3),i(3),t+1,t,i(3),t,i(0))
 return true
}
// Small rooftop mechanical bays enter the same spatial batch as the roof.
export function equipment(ring,y,buf,h){
 if(h<13||ring.length!==4)return
 const [a,b,c,d]=ring,w=a.distanceTo(b),l=b.distanceTo(c)
 if(Math.min(w,l)<13||Math.abs(w-c.distanceTo(d))+Math.abs(l-d.distanceTo(a))>4)return
 const {v,uv,rgb,ix}=buf,t=v.length/3
 const x=(a.x+c.x)/2,z=(a.y+c.y)/2
 for(const j of [0,1])for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const q=x+sx*2.8,r=z+sz*1.7
   v.push(q,y+j*2,r);uv.push(q/18-2048,r/18)
   rgb.push(j?.44:.092,j?.44:.1,j?.42:.11)
 }
 for(let i=0;i<4;i++){
   const a=t+i,b=t+(i+1)%4
   ix.push(a,a+4,b,b,a+4,b+4)
 }
 ix.push(t+4,t+6,t+5,t+4,t+7,t+6)
}
