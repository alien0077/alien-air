import {mergeAirport} from './scenery-pack.js'
import fs from 'node:fs'
import {build} from 'esbuild'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
const inspection=process.argv.includes('--inspect8')
const json=p=>JSON.parse(fs.readFileSync(p)),out=inspection?'/private/tmp/alien-air-inspect8/':'docs/'
fs.mkdirSync(out+'maps',{recursive:true})
const put=(name,bytes)=>{
 const hash=createHash('sha256').update(bytes).digest('hex').slice(0,10)
 const link='maps/'+name+'-'+hash+'.gz'
 if(!fs.existsSync(out+link))fs.writeFileSync(out+link,gzipSync(bytes,{level:6}))
 return link
}
const fields={...json('assets/fields.json'),...json('assets/tour-fields.json')}
const structures=json('assets/airport-structures.json')
const ortho=json('assets/city/airport-ortho.json'),insets=json('assets/city/us-ortho.json')
const fieldMap={}
for(const [key,data] of Object.entries(fields))fieldMap[key]=put('field-'+key,JSON.stringify(mergeAirport(data,structures[key])))
const parts=fs.readFileSync('assets/models/parts.bin'),info=json('assets/models/parts.json')
const modelMap={}
for(const [key,[offset,count,n]] of Object.entries(info)){
 const source=parts.subarray(offset,offset+16*count+2*n)
 modelMap[key]=put(key,source)
}
for(const key of Object.keys(json('assets/models/detail8.json')))modelMap[key]=put(key,fs.readFileSync('assets/models/'+key+'.bin'))
modelMap.crewFace=put('crew-face',fs.readFileSync('assets/models/crew-face.bin'))
const rows=['places.json','airports.json','assets/tour-sites.json','assets/tour-ports.json'].flatMap(json)
const meta=json('assets/terrain.json')
const elevation={},photos={},atlas={}
const putRaw=(name,src)=>{
 const bytes=fs.readFileSync(src),tag=createHash('sha256').update(bytes).digest('hex').slice(0,10)
 const path='maps/'+name+'-'+tag+'.'+src.split('.').at(-1)
 if(!fs.existsSync(out+path))fs.writeFileSync(out+path,bytes)
 return path
}
for(const [key] of rows){
 if(!meta[key])throw Error(key+' missing terrain metadata')
 elevation[key]=put('height-'+key,fs.readFileSync('assets/'+key+'.bin'))
 photos[key]=putRaw(key,'assets/'+key+'.jpg')
 const img='assets/city/'+key+'.jpg'
 const entry=atlas[key]=[putRaw('city-'+key,'assets/city/'+key+'.bin'),putRaw('ortho-'+key,img)]
 if(structures[key]){
   if(!ortho[key]||!ortho[key+'-path'])throw Error('Missing airport imagery bounds '+key)
   entry[2]=ortho[key]
   entry[3]=[putRaw('approach-'+key,'assets/city/'+key+'-path.jpg'),ortho[key+'-path']]
 }
 if(insets[key])entry[4]=[putRaw('aerial-'+key,'assets/city/'+key+'-aerial.jpg'),insets[key]]
}
const lookup=put('airports',fs.readFileSync('assets/thresholds.json'))
const manifest={photos,elevation,atlas,fieldMap,modelMap,lookup}
const readSource=p=>fs.readFileSync(p,'utf8')
const plugin={name:'pages-manifest',setup(b){
 if(inspection)b.onLoad({filter:/\/game\.js$/},()=>({contents:readSource('game.js')+'\n'+readSource('tools/scene8.txt')}))
 b.onLoad({filter:/\/(?:data|atlas)\.js$/},args=>args.path.startsWith(process.cwd()+'/node_modules/')?null:({contents:args.path.endsWith('/atlas.js')?'export const atlas='+JSON.stringify(atlas):'export const photos='+JSON.stringify(photos)+',elevation='+JSON.stringify(elevation)}))
 b.onLoad({filter:/\/assets\/(?:fields|tour-fields|thresholds)\.json$/},a=>({contents:a.path.endsWith('thresholds.json')?'[]':'{}',loader:'json'}))
 b.onLoad({filter:/\/assets\/models\/parts\.bin$/},()=>({contents:'export default null'}))
 b.onLoad({filter:/\/stream-config\.js$/},()=>({contents:'export default '+JSON.stringify({fieldMap,modelMap,lookup})}))
}}
const result=await build({entryPoints:['game.js'],bundle:true,minify:true,plugins:[plugin],loader:{'.webp':'file','.mp3':'file','.jpg':'file','.md':'text'},target:'es2021',outdir:out,entryNames:'sim',assetNames:'media/[name]-[hash]',metafile:true})
const read=p=>fs.readFileSync(p,'utf8')
const cache=p=>p+'?v='+createHash('sha256').update(read(out+p)).digest('hex').slice(0,10)
fs.writeFileSync(out+'flight.css',read('ui.css')+'\n'+read('systems.css'))
const html=read('index.html').replace('<style>/*style*/</style>','<link rel="stylesheet" href="'+cache('flight.css')+'">').replace('<script>/*js*/</script>','<script src="'+cache('sim.js')+'"></script>')
if(!html.includes('flight.css')||!html.includes('sim.js'))throw Error('missing bundle')
fs.writeFileSync(out+'index.html',html)
fs.writeFileSync(out+'.nojekyll','')
fs.writeFileSync(out+'LICENSES.txt',read('node_modules/three/LICENSE')+'\n'+read('assets/credits.md')+'\n'+read('assets/terrain-attribution.md'))
if(fs.existsSync('assets/glb')){
 fs.mkdirSync(out+'glb',{recursive:true})
 for(const f of fs.readdirSync('assets/glb'))if(f.endsWith('.glb'))fs.copyFileSync('assets/glb/'+f,out+'glb/'+f)
 if(fs.existsSync('assets/glb/landmarks')){
  fs.mkdirSync(out+'glb/landmarks',{recursive:true})
  for(const f of fs.readdirSync('assets/glb/landmarks'))if(f.endsWith('.glb'))fs.copyFileSync('assets/glb/landmarks/'+f,out+'glb/landmarks/'+f)
 }
}
console.log('regions',rows.length,'airfields',Object.keys(fieldMap).length,'meshes',Object.keys(modelMap).length)
for(const f of ['index.html','flight.css','sim.js']){
 const b=fs.readFileSync(out+f)
 console.log(f,b.length,'gzip estimate',gzipSync(b).length)
}
