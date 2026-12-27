import {build} from 'esbuild'
import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
const keys=[...JSON.parse(read('places.json')),...JSON.parse(read('airports.json'))].map(p=>p[0])
fs.writeFileSync('data.js',keys.map(k=>'import '+k+'Photo from "./assets/'+k+'.jpg";import '+k+'DEM from "./assets/'+k+'.bin";').join('\n')+
'\nexport const photos={'+keys.map(k=>k+':'+k+'Photo').join(',')+'},elevation={'+keys.map(k=>k+':'+k+'DEM').join(',')+'}')
const bundle=await build({entryPoints:['game.js'],bundle:true,minify:true,write:false,loader:{'.mp3':'dataurl','.jpg':'dataurl','.bin':'binary','.md':'text'},target:'es2021'})
const html=read('index.html').replace('<head>','<head><!--'+read('node_modules/three/LICENSE')+'-->').replace('/*style*/',()=>read('ui.css')+'\n'+read('systems.css')).replace('/*js*/',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync('Alien-Air.html',html)
