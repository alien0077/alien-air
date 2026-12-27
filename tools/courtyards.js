// Local OpenFreeMap cache, © OpenStreetMap contributors, ODbL 1.0.
// Match by full rounded exterior ring so a different tile revision cannot
// accidentally perforate a neighbouring roof. Retain existing ordering/LOD.
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import {gzipSync,gunzipSync} from 'node:zlib'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {ShapeUtils,Vector2} from 'three'
const dir='/private/tmp/alien-air-ref/atlas/'
const index=JSON.parse(fs.readFileSync(dir+'index.json'))
let total=0,blocks=0
for(const [key,{origin:[u,v],step:d,tiles}] of Object.entries(index)){
 if(process.argv[3]&&!process.argv.slice(3).includes(key))continue
 const file='assets/city/'+key+'.bin'
 const region=JSON.parse(gunzipSync(fs.readFileSync(file)))
 const lookup=new Map(region.buildings.map((p,i)=>[p.slice(2).join(),i])),courts={}
 let count=0
 for(const [x,y] of tiles){
   const f=dir+x+'_'+y+'.pbf'
   if(!fs.existsSync(f))continue
   const layer=new VectorTile(new PbfReader(fs.readFileSync(f))).layers.building
   for(let j=0;j<(layer?.length||0);j++){
     const feature=layer.feature(j),rings=feature.loadGeometry()
     if(rings.length<2)continue
     let owner
     for(const ring of rings){
       const pts=ring.slice(0,-1).map(q=>new Vector2(Math.round(2*(x+q.x/feature.extent-u)*d),Math.round(2*(y+q.y/feature.extent-v)*d)))
       const area=ShapeUtils.area(pts)/4
       const flat=pts.flatMap(p=>[p.x||0,p.y||0])
       if(area>=0)owner=lookup.get(flat.join())
       else if(area<=-6&&owner!==undefined){
         const list=courts[owner]??=[]
         if(!list.some(p=>p.join()===flat.join())){list.push(flat);count++}
       }
     }
   }
 }
 const ring=a=>Array.from({length:a.length/2},(_,i)=>new Vector2(a[2*i],a[2*i+1]))
 for(const [i,list] of Object.entries(courts)){
   const outer=ring(region.buildings[i].slice(2)),holes=list.map(ring)
   const faces=ShapeUtils.triangulateShape(outer,holes),pts=outer.concat(...holes)
   const area=ShapeUtils.area(outer)+holes.reduce((s,h)=>s+ShapeUtils.area(h),0)
   const triangulated=faces.reduce((s,f)=>s+ShapeUtils.area(f.map(q=>pts[q])),0)
   if(area<=0||Math.abs(triangulated-area)>1){count-=list.length;delete courts[i]}
 }
 const n=Object.keys(courts).length
 console.log(key,n,count);blocks+=n;total+=count
 if(count&&process.argv.includes('--write')){
   region.courts=courts
   const buf=gzipSync(JSON.stringify(region))
   assert.deepEqual(JSON.parse(gunzipSync(buf)).courts,courts)
   fs.writeFileSync(file,buf)
 }
}
console.log('buildings',blocks,'courtyards',total)
