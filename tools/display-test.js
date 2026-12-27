// Exercise the PFD and navigation display drawing code without a browser.
import assert from 'node:assert/strict'
import {create,tick} from '../physics.js'
import {instruments} from '../instruments.js'
import {keyRows} from '../bezel.js'
import places from '../places.json' with {type:'json'}
const output=new Map()
const mock=id=>{
 const text=[]
 output.set(id,text)
 const ctx=new Proxy({fillText:(label)=>text.push(String(label))},{get:(o,k)=>o[k]??((...args)=>assert(!args.some(Number.isNaN),id+' '+String(k)))})
 return {getContext:()=>ctx,width:540,height:420}
}
const byId=new Map()
globalThis.document={
 getElementById:()=>null,
 querySelector(id){
  if(!byId.has(id))byId.set(id,mock(id))
  return byId.get(id)
 }
}
for(let idx=0;idx<9;idx++){
 const s=create(places[1],idx,'land')
 const w={texture:{},size:1}
 Object.assign(s,{fd:false,mapMode:0,meshDeck:true})
 const rows=keyRows(s)
 for(const [i,j] of [[3,0],[3,2],[4,0],[4,2]])rows[i][j][2]()
 tick(s,1/60,{roll:0,pitch:0,yaw:0},()=>s.elev)
 assert(Number.isFinite(s.fdPitch)&&Number.isFinite(s.fdBank))
 instruments(s,w,true)
 const lf=output.get('#pfd'),ln=output.get('#nd')
 const rf=output.get('#duplicates canvas:last-child'),rn=output.get('#duplicates canvas:first-child')
 assert(!lf.includes('FD')&&rf.includes('FD'))
 assert(ln.includes('5 NM')&&!ln.includes('NAV')&&rn.includes('10 NM')&&rn.includes('NAV'))
 assert(output.get('#eng').includes('N1 %'))
 rows[3][3][2]();rows[4][3][2]()
 assert.deepEqual(s.rightDisplay,{})
 console.log(s.model,'left 5 NM / right 10 NM NAV FD / relink OK')
 for(const lines of output.values())lines.length=0
}
