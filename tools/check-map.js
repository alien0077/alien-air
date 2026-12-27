import {vectorScene} from '../vectors.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import ports from '../assets/thresholds.json' with {type:'json'}
const port=ports.find(a=>a[0]==='RCTP'),r=port[4][0]
const scene=vectorScene(r[1],r[2],r)
for(const [x,y] of scene.tiles){
 const file='/private/tmp/alien-air-ref/atlas/'+x+'_'+y+'.pbf'
 if(fs.existsSync(file))scene.decode(fs.readFileSync(file),x,y)
}
const m=scene.finish()
console.log('from cached RCTP tiles',Object.entries(m).map(([k,v])=>[k,v.length]))
const terms=m.airport.filter(a=>a[0]==='terminal')
console.log('terminal footprints',terms.length)
assert(terms.length&&terms.every(k=>k[4].length>3&&k[3]>0))
assert(m.buildings.length>100&&m.airport.length>40&&m.roads.length>100)
for(const a of ports)for(const [id,lat,lon,hdg,h,l,w] of a[4]){
 assert(/^(0[1-9]|[12][0-9]|3[0-6])[LRC]?$/.test(id))
 assert(Math.abs(lat)<80&&Math.abs(lon)<=180&&hdg>=0&&hdg<=360&&h>=-500&&h<6000&&l>=1800&&w>=27)
}
console.log('thresholds OK',ports.length,ports.reduce((n,a)=>n+a[4].length,0))
