import {ports,top,destinations,flyby,guideTour,charter} from '../journeys.js'
import {create,tick} from '../physics.js'
import {plan,pilot,guide,begin,suitable,leg} from '../navigation.js'
import {terrainHeight} from '../terrain-height.js'
import meta from '../assets/terrain.json' with {type:'json'}
import fs from 'node:fs'
import assert from 'node:assert/strict'
const controls={pitch:0,roll:0,yaw:0}
function height(row){
 const b=fs.readFileSync('assets/'+row[0]+'.bin')
 return terrainHeight(row,meta[row[0]],new Uint16Array(b.buffer,b.byteOffset,b.length/2),false)
}
for(const row of destinations){
 const h=height(row)
 let worst=Infinity
 for(let i=0;i<9;i++){
   const s=create(row,i,'tour');flyby(s,row)
   for(let j=0;j<1600&&!s.end;j++){
     guideTour(s)
     tick(s,.08,pilot(s,controls),h)
     worst=Math.min(worst,s.agl)
   }
   assert.equal(s.end,'觀光航線完成',row[0]+' '+i+' '+s.end)
 }
 console.log('flyby',row[0],9,Math.round(worst))
}
let count=0
for(const a of ports)for(const b of ports)if(a!==b){
 const n=charter(a[0],b[0])
 assert(n.total>0&&Number.isFinite(n.total)&&n.from===a&&n.row===b)
 assert(Array.from({length:9},(_,i)=>suitable(-1,i,n)).some(Boolean))
 count++
}
console.log('routes',count,ports.length)
for(const p of ports){
 const s=create(p,5,'land')
 s.ap=s.at=s.app=true
 for(let j=0;j<3400&&!s.end;j++){
   if(s.touch)s.brake=s.spoiler=true
   tick(s,.05,controls,()=>p[7])
 }
 console.log('landing',p[0],s.end)
 if(s.end!=='降落成功')process.exitCode=1
}
for(const [a,b] of [['cai','dxb'],['hnd','pek'],['cdg','lhr'],['jfk','atl']]){
 const n=charter(a,b),s=create(n.from,5,'takeoff')
 begin(s,-1,n)
 for(let j=0;j<250000&&!s.end;j++){
   guide(s);tick(s,s.mode==='ocean'?.2:1/60,pilot(s,controls),()=>s.mode==='ocean'?0:s.elev)
 }
 console.log(a,b,s.end,s.time,s.fuel)
 if(s.end!=='降落成功')process.exitCode=1
}
