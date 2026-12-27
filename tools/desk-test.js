// Validate DOM event handlers and Three.js transforms in Node. Does not check browser layout.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {create} from '../physics.js'
import {turnSelector,selectors} from '../selectors.js'
import places from '../places.json' with {type:'json'}
const byId=new Map()
class Element {
 constructor(id){
   this.style={cssText:''};this.children=[];this.dataset={};this.classList={toggle(){}}
   if(id)this.id=id
 }
 set id(name){byId.set(name,this);this.name=name}
 append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n)}}
 replaceChildren(){this.children=[]}
 setAttribute(key,value){this[key]=value}
 querySelector(key){
   if(key.startsWith('[data-desk='))return this.children.find(b=>b.dataset.desk===key.split('"')[1])
   return new Element()
 }
 close(){}
 getContext(){return {}}
 querySelectorAll(){return []}
 click(){this.onclick?.({detail:1})}
}
globalThis.innerWidth=1360
const displays=Array.from({length:5},()=>new Element())
globalThis.document={body:new Element(),getElementById:id=>byId.get(id),createElement:()=>new Element(),querySelectorAll:k=>k==='.display'?displays.slice(0,3):displays.slice(3)}
for(const k of ['frontGear','standbyAI','panel','flightdeck','cockpit','deckPhoto','sysOpen','modelPlate'])new Element(k)
const get=globalThis.document.getElementById
get('deckPhoto').getFallback=()=>''
const result=await build({entryPoints:['flightdesk.js'],bundle:true,write:false,platform:'node',target:'es2021',format:'esm',loader:{'.bin':'binary','.jpg':'empty'}})
const {front,readout,renderDesk}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
for(let i=0;i<9;i++){
 const s=create(places[1],i,'land')
 s.mapMode=0;s.fd=false;s.locScale=true
 s.mount=i===6?undefined:[45,34,5]
 get(i===6?'flightdeck':'panel').append(get('frontGear'),get('standbyAI'))
 front(s)
 const dial=name=>get('deckKeys').querySelector('[data-desk="'+name+'"]')
 assert(s.meshDeck&&s.knobs.length===6)
 assert(get('deckKeys').children.filter(b=>b.className==='bezel').length===20)
 const left=s.range;dial('key32').click();assert.equal(s.rightDisplay.range,Math.min(80,left*2));assert.equal(s.range,left)
 dial('key30').click();assert.equal(s.rightDisplay.mapMode,1)
 dial('key33').click();assert.deepEqual(s.rightDisplay,{})
 dial('key40').click();assert(s.rightDisplay.fd);dial('key42').click();assert(s.rightDisplay.fpv)
 dial('key43').click();assert.deepEqual(s.rightDisplay,{})
 assert(displays.every(el=>parseFloat(el.style.width)>10))
 for(const [j,[k,,,step,min,max,reset]] of selectors.entries()){
   turnSelector(s,j,20000);assert.equal(s[k],max)
   turnSelector(s,j,-20000);assert.equal(s[k],min)
   turnSelector(s,j,0);assert.equal(s[k],reset)
 }
 s.qnh=991;dial('STD').click();assert.equal(s.qnh,1013);dial('STD').click();assert.equal(s.qnh,991)
 dial('FPV').click();assert(s.fpv)
 dial('CHR').click();s.time+=15;dial('CHR').click();assert.equal(s.elapsed,15)
 dial('CHR').click();assert.equal(s.timer,null)
 for(let j=1;j<=4;j++){dial('BRK').click();assert.equal(s.autoBrake,j%4)}
 dial('VREF').click();assert(s.noVref)
 get('deckMode').click();assert(!s.meshDeck)
 get('deckMode').click();assert(s.meshDeck)
 let mesh
 const renderer={
   getSize:v=>v.set(1360,850),clearDepth(){},setViewport(x,y,w,h){this.height=h},
   render(scene,camera){scene.updateMatrixWorld();camera.updateMatrixWorld();mesh=scene.children.find(o=>o.isLOD).children[0]}
 }
 readout(s);renderDesk(renderer,s,.45)
 assert(mesh.geometry.attributes.position.count>15000)
 assert.equal(renderer.height,850);assert(renderer.autoClear)
 console.log(i,s.model,mesh.geometry.index.count/3,'triangles, selectors, flight display controls and mode switching OK')
}
