// Exercise monitoring duties, callouts and weather without relying on speaker output.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {setup,briefing,groundStep,operate} from '../ops.js'
import {create,fleet,tick} from '../physics.js'
import {guide,pilot} from '../navigation.js'
import {atmos} from '../weather.js'
import {walkState,inspect} from '../inspection.js'
import {response,confirmPM} from '../pm.js'
import places from '../places.json' with {type:'json'}
const bundle=await build({entryPoints:['calls.js'],bundle:true,write:false,format:'esm',loader:{'.mp3':'empty','.jpg':'empty'},platform:'node'})
const {takeoffCalls,cabinDue,speeds}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const input={roll:0,pitch:0,yaw:0}
for(const idx of fleet.keys()){
 const s=create(places[1],idx,'takeoff')
 const o=setup(s,briefing(idx,5,idx%7,120,3000))
 operate(s,'read')
 let seen=0
 while(walkState(s)){inspect(s,'next');seen++;assert(seen<=14)}
 assert.equal(seen,idx>=7?14:12)
 for(let j=0;j<6000;j++)groundStep(s,1/60,input)
 assert.equal(s.fuel,o.b.fuel)
 assert.equal(o.service.cargo,o.b.freight)
 assert.equal(o.service.meals,o.b.pax)
 assert.equal(o.service.clear,0)
 o.exec=true
 for(let j=0;j<1000;j++)groundStep(s,1/60,input)
 assert(o.service.clear>=9)
 o.phase='hold';o.sw.landing=o.sw.strobe=true
 for(let j=0;j<1000;j++)groundStep(s,1/60,input)
 assert(response(s));assert.equal(s.brake,true);assert.equal(o.phase,'clear')
 confirmPM(s,false)
 for(let j=0;j<300;j++)groundStep(s,1/60,input)
 assert.equal(o.phase,'line')
 Object.assign(s,{m:o.b.weight,vr:o.b.vr,x:150*Math.sin(s.axis*Math.PI/180),z:-150*Math.cos(s.axis*Math.PI/180),hdg:s.axis,flap:1,flapPos:1})
 o.phase='roll';operate(s,'toga')
 let ack=0
 for(let j=0;j<10500&&!s.end;j++){
   atmos(s,1/60);guide(s)
   if(response(s)){confirmPM(s,false);ack++}
   tick(s,1/60,pilot(s,input),()=>22)
   takeoffCalls(s)
   if(cabinDue(s))break
 }
 assert(!s.end,s.end);assert.equal(ack,1);assert(cabinDue(s))
 o.announced=true;assert(!cabinDue(s))
 const items=s.takeoffLog
 for(const label of ['Thrust set','Eighty knots','V one','Rotate','V two','Positive rate','Gear up'])assert.equal(items.filter(m=>m.spoken===label).length,1,label)
 for(const [i,name] of ['V one','Rotate','V two'].entries())assert(Math.abs(items.find(v=>v.spoken===name).spd-speeds(s.vr,s.wx.id)[i])<.2)
 console.log(s.model,seen,speeds(s.vr,s.wx.id),'PASS')
}
