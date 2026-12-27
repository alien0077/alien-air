import {terminals} from './concourse.js'
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
const widths={motorway:21,trunk:18,primary:15,secondary:12,tertiary:10,minor:7,residential:7,service:4,rail:5}
const cache=new Map()
async function fetchMap(url,signal){
 if(cache.has(url))return cache.get(url)
 const r=await fetch(url,{referrerPolicy:'no-referrer',signal})
 if(!r.ok)throw Error('map '+r.status)
 const a=new Uint8Array(await r.arrayBuffer())
 if(a.length>6000000)throw Error('map size')
 if(cache.size>=36)cache.delete(cache.keys().next().value)
 cache.set(url,a);return a
}
export function vectorScene(lat,lon,runway){
 const rad=Math.PI/180,step=40030173.59*Math.cos(lat*rad)/16384
 const u=(lon+180)/360*16384,v=(1-Math.asinh(Math.tan(lat*rad))/Math.PI)*8192
 const gates=[],buildings=[],roads=[],water=[],trees=[],airport=[],seen=new Set()
 const tiles=[],a=(runway?.[3]||0)*rad
 const add=(x,z)=>{
   const i=Math.floor(u+x/step),j=Math.floor(v+z/step),key=i+','+j
   if(!seen.has(key)){seen.add(key);tiles.push([i,j])}
 }
 if(runway){
   for(let d=0;d<runway[5]+900;d+=step*.55)for(const c of [0,-1400,1400])add(d*Math.sin(a)+c*Math.cos(a),-d*Math.cos(a)+c*Math.sin(a))
   for(let d=0;d<7200;d+=step*.5)for(const c of [0,980,-980])add(-d*Math.sin(a)+c*Math.cos(a),d*Math.cos(a)+c*Math.sin(a))
 }else for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)add(step*x,step*y)
 function decode(bytes,x,y){
   const layers=new VectorTile(new PbfReader(bytes)).layers
   for(const layer of ['aeroway','water','waterway','landcover','transportation','building']){
     const l=layers[layer]
     if(!l)continue
     for(let i=0;i<l.length;i++){
       const f=l.feature(i),p=f.properties,k=p.class
       if(layer==='transportation'&&(!Object.hasOwn(widths,k)||p.brunnel==='tunnel'))continue
       if(layer==='landcover'&&!['wood','forest','orchard','trees','scrub'].includes(k))continue
       if(layer==='waterway'&&!['canal','river'].includes(k))continue
       if(layer==='building'&&buildings.length>=100000)break
       let owner
       for(const poly of f.loadGeometry()){
         if(runway&&layer==='aeroway'&&k==='gate'&&poly.length===1){
           const xx=(x+poly[0].x/f.extent-u)*step,zz=(y+poly[0].y/f.extent-v)*step
           const d=xx*Math.sin(a)-zz*Math.cos(a)
           if(Math.abs(xx*Math.cos(a)+zz*Math.sin(a))<2950&&d>-940&&d<runway[5]+650)gates.push([xx,zz])
         }
         if(poly.length<2)continue
         const pts=poly.map(q=>[Math.round(2*(x+q.x/f.extent-u)*step),Math.round(2*(y+q.y/f.extent-v)*step)])
         if(layer==='aeroway'){
           if(!runway||!['runway','taxiway','apron'].includes(k))continue
           const ref=String(p.ref||'')
           if(k==='runway'&&ref.split('/').includes(runway[0]))continue
           const coords=pts.map(([x,z])=>[x/2,z/2])
           if(!coords.some(([x,z])=>Math.abs(x*Math.cos(a)+z*Math.sin(a))<3100&&Math.abs(x*Math.sin(a)-z*Math.cos(a)-runway[5]/2)<runway[5]/2+800))continue
           if(k==='runway'&&coords.every(([x,z])=>Math.abs(x*Math.cos(a)+z*Math.sin(a))<35))continue
           airport.push([k,ref,k==='taxiway'?22:k==='runway'?45:0,0,coords])
         }else if(layer==='building'){
           if(pts.length<4)continue
           pts.pop()
           let area=0,cx=0,cz=0
           for(let i=0;i<pts.length;i++){
             const [xx,z]=pts[i],[X,Z]=pts[(i+1)%pts.length]
             area+=(xx*Z-X*z)/8;cx+=xx;cz+=z
           }
           cx/=pts.length;cz/=pts.length
           if(area<0){
             if(owner&&area<=-6)(owner.holes??=[]).push(pts.flat())
             continue
           }
           owner=null
           if(area<32||area>260000||Math.floor(u+cx/(step*2))!==x||Math.floor(v+cz/(step*2))!==y)continue
           const h=Math.min(900,Math.round(+p.render_height||5)),base=Math.max(0,Math.round(+p.render_min_height||0))
           if(base>=h)continue
           owner=[area**.55*(h+4),[h,base,...pts.flat()]];buildings.push(owner)
         }else if(layer==='water')water.push(pts.flat())
         else if(layer==='landcover')trees.push(pts.flat())
         else if(layer==='waterway')roads.push([k==='river'?17:7,2,...pts.flat()])
         else roads.push([widths[k],k==='rail'?1:0,...pts.flat()])
       }
     }
   }
 }
 function finish(){
   if(gates.length){
     const matched=terminals(gates,buildings,airport)
     for(let i=buildings.length-1;i>=0;i--)if(matched.has(buildings[i][1]))buildings.splice(i,1)
   }
   buildings.sort((a,b)=>b[0]-a[0])
   const outlines=[]
   for(const [,p] of buildings.slice(16500)){
     outlines.push(p.length/2-1,p[0])
     for(let j=2;j<p.length;j++)outlines.push(Math.round(p[j]/2)-(j>3?Math.round(p[j-2]/2):0))
   }
   const courts={},near=buildings.slice(0,16500)
   near.forEach((e,i)=>{if(e.holes)courts[i]=e.holes})
   return {courts,buildings:near.map(e=>e[1]),outlines,roads,water,trees,airport}
 }
 return {decode,finish,tiles:tiles.slice(0,28)}
}
export async function vectors(lat,lon,runway,signal,progress){
 const scene=vectorScene(lat,lon,runway)
 const meta=await (await fetch('https://tiles.openfreemap.org/planet',{signal,referrerPolicy:'no-referrer'})).json()
 const pattern=meta.tiles[0]
 if(!pattern.startsWith('https://tiles.openfreemap.org/planet/'))throw Error('map source')
 const jobs=scene.tiles
 let done=0,ok=0,next=0
 async function worker(){
   while(next<jobs.length){
     const [x,y]=jobs[next++]
     try{
       const path=pattern.replace('{z}',14).replace('{x}',(x+16384)%16384).replace('{y}',y)
       scene.decode(await fetchMap(path,signal),x,y);ok++
     }catch(err){signal.throwIfAborted()}
     progress(++done,jobs.length)
   }
 }
 await Promise.all([worker(),worker(),worker()])
 signal.throwIfAborted()
 return {...scene.finish(),ok,count:jobs.length}
}
