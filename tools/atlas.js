// Derived vector datasets © OpenStreetMap contributors, ODbL 1.0. Tile schema © OpenMapTiles.
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import {gzipSync,gunzipSync} from 'node:zlib'
import fs from 'node:fs'
import fields from '../assets/fields.json' with {type:'json'}
const cache='/private/tmp/alien-air-ref/atlas/'
const idx=JSON.parse(fs.readFileSync(cache+'index.json'))
const widths={motorway:21,trunk:18,primary:15,secondary:12,tertiary:10,minor:7,residential:7,service:4,rail:5}
const tt=[]
const lines=[]
for(const [key,meta] of Object.entries(idx)){
 if(process.argv[2]&&!process.argv.slice(2).includes(key)){
   const jpg=fs.existsSync('assets/city/'+key+'.jpg')
   lines.push("import v"+key+" from './assets/city/"+key+".bin'"+(jpg?"\nimport p"+key+" from './assets/city/"+key+".jpg'":''))
   tt.push(key+":[v"+key+','+(jpg?'p'+key:'null')+']')
   continue
 }
 const buildings=[],roads=[],water=[],trees=[]
 const [u,v]=meta.origin,d=meta.step
 const seen=new Set()
 const exclude=(fields[key]||[]).filter(([k])=>['hangar','terminal'].includes(k)).map(f=>{
   const xx=f[4].map(p=>p[0]),zz=f[4].map(p=>p[1])
   return [Math.min(...xx),Math.min(...zz),Math.max(...xx),Math.max(...zz)]
 })
 for(const [x,y] of meta.tiles){
   const file=cache+x+'_'+y+'.pbf'
   if(!fs.existsSync(file))continue
   const tile=new VectorTile(new PbfReader(fs.readFileSync(file)))
   for(const layer of ['building','transportation','water','landcover','waterway']){
     const l=tile.layers[layer];if(!l)continue
     for(let i=0;i<l.length;i++){
       const f=l.feature(i),props=f.properties,k=props.class
       if(layer==='transportation'&&(!widths[k]||props.brunnel==='tunnel'))continue
       if(layer==='landcover'&&!['wood','forest','orchard','trees','scrub'].includes(k))continue
       if(layer==='waterway'&&!['river','canal'].includes(k))continue
       const g=f.loadGeometry(),outer=g[0]
       if(!outer?.length)continue
       const coords=p=>[Math.round(2*(x+p.x/f.extent-u)*d),Math.round(2*(y+p.y/f.extent-v)*d)]
       if(layer==='building'){
         for(const ring of g){
         const a=ring.map(coords)
         if(a.length<4)continue
         a.pop()
         const cx=a.reduce((h,p)=>h+p[0],0)/a.length,cz=a.reduce((h,p)=>h+p[1],0)/a.length
         const ox=cx/(d*2)+u-x,oy=cz/(d*2)+v-y
         if(ox<0||oy<0||ox>=1||oy>=1)continue
         if(exclude.some(([l,t,r,b])=>cx/2>l&&cx/2<r&&cz/2>t&&cz/2<b))continue
         const area=(a.reduce((s,[x,y],i)=>{let b=a[(i+1)%a.length];return s+x*b[1]-b[0]*y},0))/8
         if(area<28||area>72000)continue

         const h=Math.min(490,Math.round(+props.render_height||5)),min=Math.round(+props.render_min_height||0)
         if(min>=h)continue
         buildings.push([Math.round(area**.57*(h+5)/(1+Math.hypot(cx,cz)*.000034)),[h,min,...a.flat()]])
         }
         continue
       }
       for(const poly of g){
         const pts=poly.map(coords).flat()
         if(pts.length<4)continue
         if(layer==='transportation')roads.push([widths[k],k==='rail'?1:0,...pts])
         else if(layer==='landcover')trees.push(pts)
         else if(layer==='waterway')roads.push([k==='canal'?7:17,2,...pts])
         else water.push(pts)
       }
     }
   }
 }
 buildings.sort((a,b)=>b[0]-a[0])
 const b=buildings.slice(0,key==='kawagoe'?26000:14500).map(x=>x[1])
 const [x,y,n]=meta.bounds
 const bounds=[(x-u)*d,(y-v)*d,n*d]
 const file='assets/city/'+key+'.bin'
 // Encode remaining mapped buildings as metre-scale outlines for the surface LOD.
 // Keep the absolute first point, followed by signed increments.
 const outlines=[]
 for(const [,poly] of buildings.slice(b.length)){
   const n=poly.length/2-1
   outlines.push(n,Math.min(32,poly[0]))
   for(let i=2;i<poly.length;i++)outlines.push(Math.round(poly[i]*.5)-(i>=4?Math.round(poly[i-2]*.5):0))
 }
 const region={buildings:b,roads,water,trees,bounds}
 if(process.env.EXTEND_EXISTING){
   const old=JSON.parse(gunzipSync(fs.readFileSync(file)))
   delete old.outlines;delete old.courts
   if(JSON.stringify(old)!==JSON.stringify(region))throw Error('cache mismatch '+key)
 }
 if(!process.env.EXTEND_EXISTING||outlines.length)fs.writeFileSync(file,gzipSync(JSON.stringify({...region,outlines})))
 const jpg=fs.existsSync('assets/city/'+key+'.jpg')
 lines.push("import v"+key+" from './assets/city/"+key+".bin'"+(jpg?"\nimport p"+key+" from './assets/city/"+key+".jpg'":''))
 tt.push(key+":[v"+key+','+(jpg?'p'+key:'null')+']')
 console.log(key,buildings.length,b.length,b.filter(a=>a[0]!==5).length,roads.length,water.length,trees.length,fs.statSync(file).size)
}
fs.writeFileSync('atlas.js',lines.join('\n')+'\nexport const atlas={'+tt.join(',')+'}\n')
