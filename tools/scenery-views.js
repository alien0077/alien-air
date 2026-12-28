import {gunzipSync} from 'node:zlib'
import fs from 'node:fs'
import {mergeAirport} from './scenery-pack.js'
const structures=JSON.parse(fs.readFileSync('assets/airport-structures.json'))
function inside(p,x,z){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[i],[c,d]=p[j]
   if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))hit=!hit
 }
 return hit
}
function facadeView(shapes,airport,blockers=[]){
 const edges=[]
 for(const {p,h} of shapes){
   let area=0
   for(let i=0,j=p.length-1;i<p.length;j=i++)area+=p[j][0]*p[i][1]-p[j][1]*p[i][0]
   for(let i=0,j=p.length-1;i<p.length;j=i++){
     const [a,b]=p[j],[c,d]=p[i],x=(a+c)*.5,z=(b+d)*.5
     const length=Math.hypot(c-a,d-b)
     if(length<(airport?9:6))continue
     const norm=Math.sign(area)/length
     const score=Math.min(airport?128:36,length)+Math.min(airport?24:42,h)-Math.hypot(x,z)*(airport?.001:.021)
     edges.push({x,z,h,dx:(d-b)*norm,dz:(a-c)*norm,score})
   }
 }
 edges.sort((a,b)=>b.score-a.score)
 const all=blockers.length?shapes.concat(blockers):shapes
 const ts=[.05,.15,.25,.35,.45,.55,.65,.75,.85,.95,1.05]
 for(const {x,z,h,dx,dz} of edges.slice(0,500)){
   const distance=airport?68:38
   const u=distance*(dx+.37*dz),v=distance*(dz-.37*dx)
   if(all.some(({p})=>ts.some(t=>inside(p,x+u*t,z+v*t))))continue
   return {eye:[x+u,airport?Math.max(18,h+6):Math.min(40,h*.83+9),z+v],look:[x,Math.min(h*.47,34),z],kind:airport?'航廈外觀':'街區立面'}
 }
 // Fallback: check without blockers only if no unobstructed edge exists
 for(const {x,z,h,dx,dz} of edges.slice(0,200)){
   const distance=airport?68:38
   const u=distance*(dx+.37*dz),v=distance*(dz-.37*dx)
   if(shapes.some(({p})=>[.1,.3,.55,.8,1].some(t=>inside(p,x+u*t,z+v*t))))continue
   return {eye:[x+u,airport?Math.max(18,h+6):Math.min(40,h*.83+9),z+v],look:[x,Math.min(h*.47,34),z],kind:airport?'航廈外觀':'街區立面'}
 }
}
export function closeView(key,fields){
 if(fields){
   const merged=mergeAirport(fields,structures[key])
   const halls=merged.filter(r=>r[0]==='terminal').map(r=>({p:r[4],h:r[3]||23}))
   const others=merged.filter(r=>r[0]!=='terminal'&&r[4]?.length>=3&&r[0]!=='apron'&&r[0]!=='runway'&&r[0]!=='taxiway').map(r=>({p:r[4],h:r[3]||15}))
   const pts=halls.flatMap(h=>h.p)
   const cx=pts.reduce((s,a)=>s+a[0],0)/pts.length
   const cz=pts.reduce((s,a)=>s+a[1],0)/pts.length
   let cityBlocks=[]
   const binPath='assets/city/'+key+'.bin'
   if(fs.existsSync(binPath)){
     const {buildings}=JSON.parse(gunzipSync(fs.readFileSync(binPath)))
     cityBlocks=buildings.filter(([h,,x,z])=>h>=3&&Math.hypot(x*.5-cx,z*.5-cz)<2200).map(([h,,...q])=>({
       h,p:Array.from({length:q.length/2},(_,i)=>[q[i*2]*.5,q[i*2+1]*.5])
     }))
   }
   const result=facadeView(halls,true,others.concat(cityBlocks))
   if(!result)throw Error('Missing terminal camera '+key)
   return result
 }
 const {buildings}=JSON.parse(gunzipSync(fs.readFileSync('assets/city/'+key+'.bin')))
 if(['taipei','rome','dubai','paris','athens','opera','rio','kumamoto','kawagoe','taj'].includes(key)){
   const blocks=buildings.slice(0,2200).filter(([h,,x,z])=>h>=6&&Math.hypot(x,z)>370).map(([h,,...q])=>({
     h,p:Array.from({length:q.length/2},(_,i)=>[q[i*2]*.5,q[i*2+1]*.5])
   }))
   const result=facadeView(blocks,false)
   if(result)return result
 }
 if(key==='giza')return {eye:[210,120,340],look:[0,35,0],kind:'地景近觀'}
 if(key==='liberty')return {eye:[95,62,155],look:[0,45,0],kind:'地景近觀'}
 const d=({alps:660,fuji:590,inca:280,wall:290,petra:190,angkor:260,abusimbel:220})[key]||160
 return {eye:[d*.64,d*.61,d],look:[0,12,0],kind:'地景近觀'}
}
