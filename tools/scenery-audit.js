import {ports,destinations} from '../journeys.js'
import {mergeAirport} from './scenery-pack.js'
import {surfaceSampler,streets} from '../streets.js'
import {cabinStrip,remoteStands} from '../apron-detail.js'
import * as T from 'three'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read('assets/'+f+'.json'))
const fields={...json('fields'),...json('tour-fields')},extra=json('airport-structures')
const patches=json('city/airport-ortho'),us=json('city/us-ortho'),modern=json('city/sentinel')
const sim=read('docs/sim.js').toString()
const rows=[]
const check=(file,ext,source)=>{
 const name=sim.match(new RegExp('maps/'+file+'-[a-f0-9]{10}\\.'+ext))?.[0]
 assert(name,'Missing '+file)
 const data=read('docs/'+name)
 if(source)assert(data.equals(read(source)),file+' stale')
 return data
}
for(const [key,name,country,ref,,,axis,,length] of destinations.concat(ports)){
 const city=JSON.parse(gunzipSync(check('city-'+key,'bin','assets/city/'+key+'.bin')))
 check('ortho-'+key,'jpg','assets/city/'+key+'.jpg')
 check(key,'jpg','assets/'+key+'.jpg')
 assert.equal(gunzipSync(check('height-'+key,'gz')).length,513*513*2)
 if(us[key])check('aerial-'+key,'jpg','assets/city/'+key+'-aerial.jpg')
 const source=us[key]?'USGS 航照與衛星圖':modern[key]?'Sentinel-2 · 2025':'EOxCloudless · 2016'
 const info={key,name,country,ref,source,buildings:city.buildings.length,roads:city.roads.length}
 const rect=patches[key]||city.bounds
 assert(rect?.length===3&&rect[2]>0,key)
 if(fields[key]){
   const data=JSON.parse(gunzipSync(check('field-'+key,'gz')))
   assert(JSON.stringify(data)===JSON.stringify(mergeAirport(fields[key],extra[key])),key)
   const simulated=remoteStands(key,data)
   const positions=data.concat(simulated).filter(a=>a[0]==='parking_position')
   assert(positions.length>0,key+' missing stand markings')
   info.simulatedParking=simulated.length>0
   if(info.simulatedParking){
     assert(positions.length===5)
     const boundary=data.find(([type,,,,p])=>type==='apron'&&p.length===10)[4]
     const area=new T.Shape(boundary.map(([x,y])=>new T.Vector2(x,y)))
     const triangles=T.ShapeUtils.triangulateShape(area.getPoints(),[])
     for(const row of positions)for(const [x,z] of row[4]){
       assert(triangles.some(ids=>new T.Triangle(...ids.map(i=>new T.Vector3(...boundary[i],0))).containsPoint(new T.Vector3(x,z,0))))
     }
   }
   info.terminal=data.filter(a=>a[0]==='terminal').length
   info.bridges=data.filter(a=>['jet_bridge','aerobridge'].includes(a[0])).length
   assert(info.terminal>0&&data.some(f=>f[0]==='runway'),key)
   if(extra[key]){
     check('approach-'+key,'jpg','assets/city/'+key+'-path.jpg')
     for(const [d,[x,z,size]] of [[0,rect],[length,rect],[-4700,patches[key+'-path']]]){
       const u=d*Math.sin(axis*Math.PI/180)-x,v=-d*Math.cos(axis*Math.PI/180)-z
       assert(u>=0&&u<size&&v>=0&&v<size,key+' outside patch')
     }
   }else assert(sim.includes('media/'+key+'-path-'),key)
 }
 rows.push(info)
}
const face=gunzipSync(check('crew-face','gz'))
assert(face.equals(read('assets/models/crew-face.bin')))
const vertices=face.readUInt32LE(0),indices=face.readUInt32LE(4)
assert(vertices>6000&&indices%3===0&&face.length===8+20*vertices+indices*2)
for(let i=0;i<vertices;i++){
 const x=face.readFloatLE(8+i*12),y=face.readFloatLE(12+i*12),z=face.readFloatLE(16+i*12)
 assert(Number.isFinite(x+y+z))
 if(y<.533)assert(Math.abs(x)<.089&&Math.abs(z)<.085,'Neck outside collar')
}
for(let i=0;i<indices;i++)assert(face.readUInt16LE(8+vertices*20+2*i)<vertices)
assert.equal(rows.length,54)
assert.equal(rows.filter(o=>o.terminal).length,33)
assert.equal(Object.keys(us).length,8)
const g=cabinStrip()
assert(g.index.array.every(i=>i<g.attributes.position.count))
assert(g.attributes.position.array.every(Number.isFinite))
const sampler=surfaceSampler(new T.Float32BufferAttribute([0,5,0,100,15,0,0,5,100,100,15,100],3),1)
assert.equal(sampler(25,20),7.5)
assert(Math.abs(sampler(75,90)-12.5)<1e-9)
const group=new T.Group(),forest=[]
group.userData.surface=sampler
streets(group,[[12,0,2,100,198,100]],forest)
assert(forest.length)
for(const [x,z,y] of forest)assert.equal(y,sampler(x,z))
fs.mkdirSync('preview/scenery',{recursive:true})
fs.writeFileSync('preview/scenery/audit.json',JSON.stringify(rows,null,1))
console.log('Verified',rows.length,'regions,',ports.length,'airfields,',Object.keys(modern).length,'2025 mosaics,',Object.keys(us).length,'USGS insets. Ground and cabin geometry OK.')
