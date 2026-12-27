import config from './stream-config.js'
import {elevation} from './data.js'
import fields from './assets/fields.json'
import ports from './assets/thresholds.json'
const pending=new Map()
export function binary(url){
 if(!pending.has(url)){
   const promise=fetch(url).then(async r=>{
     if(!r.ok)throw Error('HTTP '+r.status+' '+url)
     const data=await r.arrayBuffer(),bytes=new Uint8Array(data)
     if(bytes[0]!==31||bytes[1]!==139)return bytes
     return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
   }).finally(()=>pending.delete(url))
   pending.set(url,promise)
 }
 return pending.get(url)
}
const json=async url=>JSON.parse(new TextDecoder().decode(await binary(url)))
const resident=new Map()
export function needsMap(key){
 return typeof elevation[key]==='string'||(config?.fieldMap[key]&&!fields[key])
}
export async function regionAssets(key){
 const src=elevation[key]
 const [dem,field]=await Promise.all([typeof src==='string'?binary(src):null,config?.fieldMap[key]&&!fields[key]?json(config.fieldMap[key]):null])
 if(dem){
   if(dem.byteLength!==513*513*2)throw Error('高程資料不完整')
   elevation[key]=dem;resident.set(key,src)
 }
 if(field)fields[key]=field
 if(resident.size>6){
   const [old,url]=resident.entries().next().value
   elevation[old]=url;resident.delete(old)
   if(config?.fieldMap[old])delete fields[old]
 }
}
export async function portIndex(){
 if(!ports.length&&config)ports.push(...await json(config.lookup))
}
export const meshUrl=name=>config?.modelMap[name]
