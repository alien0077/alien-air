import {terrainHeight} from '../terrain-height.js'
import fs from 'node:fs'
import meta from '../assets/terrain.json' with {type:'json'}
import {coverage} from '../coverage.js'
import places from '../places.json' with {type:'json'}
import airports from '../airports.json' with {type:'json'}
const locate=coverage([...places,...airports])
const cache=new Map()
function surface(r){
 if(!process.env.RELIEF)return ()=>r[7]
 const k=r[0]
 if(!cache.has(k)){
   const data=fs.readFileSync('assets/'+k+'.bin')
   cache.set(k,terrainHeight(r,meta[k],new Uint16Array(data.buffer,data.byteOffset,data.length/2),k==='tpe'||airports.includes(r)))
 }
 return cache.get(k)
}
import assert from 'node:assert/strict'
import {create,tick} from '../physics.js'
import {guide,pilot,services,suitable} from '../navigation.js'
import {setup,briefing,instruction,groundStep,operate,capacity} from '../ops.js'
import {atmos,chooseDiversion} from '../weather.js'
const u={roll:0,pitch:0,yaw:0}
function run(idx,i,wx,choice){
 const s=create(services[i].from,idx,'takeoff');s.six=process.env.RIGID!=='0'
 const o=setup(s,briefing(idx,i,wx,Math.round(capacity[idx]*.78),Math.round(capacity[idx]*.02)*1000))
 const departure=surface(s.nav.from),arrival=surface(s.nav.row)
 let region=s.nav.from[0]
 const visited=new Set()
 const surfaceAt=(x,z)=>{
   if(s.mode!=='ocean')return (s.mode==='land'?arrival:departure)(x,z)
   if(!process.env.RELIEF)return 0
   const row=locate(s.lat,s.lon,region)
   region=row?.[0]
   if(!row)return 0
   visited.add(region)
   return surface(row)((s.lon-row[5])*111195*Math.cos(row[4]*Math.PI/180),(row[4]-s.lat)*111195)
 }
 let prev=''
 for(let j=0;!s.end&&s.time<63000&&j<550000;j++){
   const phase=o.phase
   if(o.read)o.checked=true
   if(o.pin&&o.elapsed>=4)o.pin=false
   if(phase!==prev){if(process.env.LOG)console.log(phase,s.time,s.v,s.h,s.x,s.z);prev=phase}
   if(o.com&&o.comTime>=7.8)o.confirmed=true
   if(phase!=='flight'){
     const [,next]=instruction(s)
     if(next.startsWith('entry')){o.values=o.b.entries.map(e=>e[2])}
     else if(next)operate(s,next)
   }
   const dt=s.mode==='ocean'?.2:1/60
   atmos(s,dt)
   if(s.wx.warn)chooseDiversion(s,choice)
   if(groundStep(s,dt,u))continue
   guide(s);tick(s,dt,pilot(s,u),surfaceAt)
 }
 console.log(idx,i,wx,choice,o.phase,s.end,s.time.toFixed(),s.wx.peak.toFixed(2),s.fuel.toFixed(),s.score,[...visited].join(","))
 if(s.end!=='航班完成'||s.fuel<=0||wx>=5&&(choice==='straight'?s.wx.peak<.1:s.wx.peak>.01))process.exitCode=1
 else assert(s.touch&&s.brake&&s.v===0&&o.phase==='park')
}
if(process.argv[2]==='climate'){
 for(let i=6;i<services.length;i++)for(let j=0;j<9;j++)for(let w=0;w<7;w++)run(j,i,w,(i+j+w)%2?'right':'left')
}else if(process.argv[2]==='hubs'){
 for(let i=6;i<services.length;i++)for(let j=0;j<9;j++)run(j,i,(i+j)%7,'right')
}else if(process.argv[2]==='regional'){
 for(let i=6;i<services.length;i++)for(let j=0;j<9;j++)run(j,i,0,'right')
}else if(process.argv[2]==='all'){
 for(let i=0;i<services.length;i++)for(let j=0;j<9;j++)if(suitable(i,j))run(j,i,(j+i)%7,'right')
}else for(const w of [0,1,2,3,4,5,6]){run(5,5,w,'left');if(w>=5)run(5,5,w,'straight')}
