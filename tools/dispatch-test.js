import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {services,hubs,suitable} from '../navigation.js'
const out=await build({stdin:{contents:"export {dispatch} from './stations.js';export {routeMenu} from './nav-ui.js'",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',target:'es2021',format:'esm',loader:{'.mp3':'dataurl','.bin':'binary','.jpg':'dataurl'}})
globalThis.Image=class{}
const nodes={}
const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})})
globalThis.document={querySelector:k=>nodes[k]??={value:'07:30',checkValidity:()=>true,getContext:()=>ctx}}
const {dispatch,routeMenu}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
const $=document.querySelector
let count=0
for(let idx=0;idx<9;idx++){
 let n=0
 const s={idx,model:'test'},btn=k=>String(k)
 let receipt,actions,started
 dispatch(s,()=>{},b=>receipt=b)
 for(const [origin] of hubs){
   $('#pickOrigin').value=origin
   $('#pickOrigin').oninput()
   const options=Array.from($('#pickDest').innerHTML.matchAll(/value="(\d+)"/g),m=>Number(m[1]))
   assert.equal(options.length,origin==='tpe'?9:3)
   routeMenu(s,(_,html,a)=>{actions=a},btn,i=>started=i)
   actions['hub'+origin]()
   for(const i of options){
     $('#pickDest').value=i
     $('#dispatch').oninput()
     const valid=suitable(i,idx)
     assert.equal(services[i].from[0],origin)
     assert.equal($('#accept').disabled,!valid)
     if(!valid)continue
     actions[i]();actions.start()
     assert.equal(started,i)
     $('#accept').onclick()
     assert.equal(receipt.n.from[0],origin)
     assert.equal(receipt.n.row[0],services[i].row[0])
     n++
   }
 }
 count+=n;console.log(idx,n,'dispatch / map selectors OK')
}
assert.equal(count,151)
