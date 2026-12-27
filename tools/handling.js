import assert from 'node:assert/strict'
import {groundSpeed,KT,fleet,create,tick} from '../physics.js'
import {profiles,actuate} from '../controls.js'
import places from '../places.json' with {type:'json'}
for(const idx of fleet.keys()){
 const s=create(places[0],idx,'tour')
 s.bank=0;s.gear=true;s.flap=3
 for(let i=0;i<6;i++)tick(s,1/60,{pitch:0,roll:1,yaw:0},()=>0)
 const delta=s.bank
 assert.ok(delta>0&&delta<.15)
 const [,duration,up,down]=profiles[idx]
 assert.ok(s.gearPos>0&&s.gearPos<.02&&s.flapPos>0&&s.flapPos<.02)
 for(let i=6;i<down*60-1;i++)actuate(s,1/60)
 assert.ok(s.gearPos<1)
 actuate(s,2/60)
 assert.equal(s.gearPos,1)
 for(let i=down*60+1;i<duration*60-1;i++)actuate(s,1/60)
 assert.ok(s.flapPos<3);actuate(s,2/60);assert.equal(s.flapPos,3)
 s.gear=false
 for(let i=0;i<up*60+1;i++)actuate(s,1/60)
 assert.equal(s.gearPos,0)
 console.log(s.model,delta.toFixed(3),'°',duration,'s',up,'s',down,'s')
}

const gs={ground:true,wind:8,v:0,hdg:90,gamma:0}
assert.equal(groundSpeed(gs),0)
gs.v=6
assert.equal(groundSpeed(gs),6*KT)
gs.ground=false;gs.v=100
assert.equal(groundSpeed(gs),108*KT)
gs.gamma=60
assert.ok(Math.abs(groundSpeed(gs)-58*KT)<1e-6)
console.log('GS stationary, taxi, wind and climb PASS')
