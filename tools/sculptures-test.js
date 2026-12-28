import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import catalog from '../assets/models/detail8.json' with {type:'json'}

const folder='preview/sculptures'
mkdirSync(folder,{recursive:true})
const urls={}
for(const key of ['christRio','libertyHead','gizaRoyal']){
 const [,n,m]=catalog[key],b=readFileSync('assets/models/'+key+'.bin')
 assert.equal(b.length,n*16+m*2)
 assert(n<65536&&m%3===0)
 for(let i=0;i<m;i++)assert(b.readUInt16LE(n*16+i*2)<n)
 urls[key]=key+'.bin'
 console.log(key,n,m/3)
}
const result=await build({bundle:true,write:false,loader:{'.jpg':'dataurl','.bin':'binary'},
 plugins:[{name:'sculpture-test',setup(b){
  b.onLoad({filter:/\/stream-config\.js$/},()=>({contents:'export default '+JSON.stringify({modelMap:urls})}))
  b.onLoad({filter:/\/(data\.js|parts\.bin)$/},()=>({contents:'export const elevation={};export default null'}))
 }}],
 stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {prepareModel} from './models.js'
import {model} from './landmarks.js'
import {statueMesh} from './sculpture.js'
import {portraitMesh} from './giza.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1.4,.1,500)
const light=new T.DirectionalLight(0xfff3dd,2.52)
light.position.set(-4,5,4)
scene.add(light,new T.HemisphereLight(0xe7f2ff,0xae998c,1.65))
scene.background=new T.Color(0x88aec9)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1008,720)
let obj,last
window.photo=async ([id,y,z,dist,angle,tilt,x=0])=>{
 if(last!==id){
   if(obj)scene.remove(obj)
   obj=id==='liberty'?model(id,true,true):new T.Group()
   obj.add(id==='sphinx'?await portraitMesh(prepareModel):statueMesh(id,await prepareModel(id==='rio'?'christRio':'libertyHead')))
   scene.add(obj);last=id
 }
 camera.position.set(x+dist*Math.cos(tilt)*Math.sin(angle),y+dist*Math.sin(tilt),z+dist*Math.cos(tilt)*Math.cos(angle))
 camera.lookAt(x,y,z)
 renderer.render(scene,camera)
 return [renderer.getContext().getError(),renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]]
}
`}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
 await p.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.slice(1)
   if(!name)return r.fulfill({body:'<html></html>',contentType:'text/html'})
   if(!Object.values(urls).includes(name))return r.abort()
   return r.fulfill({path:'assets/models/'+name})
 })
 await p.goto('http://localhost/')
 await p.addScriptTag({content:result.outputFiles[0].text})
 for(const [id,h,z,d,y,range] of [['rio',35.7,1,10,19,84],['liberty',78,0,25,45,232],['sphinx',15,12,24,9,119]]){
   const feature={liberty:[88.04,1.5,23,-.32,.04,-8.8],rio:[31.44,.2,11,.14,.09,11.15],sphinx:[4.1,20,32,.28,.25]}[id]
   for(const [name,...v] of [['feature',...feature],['front',h,z,d,0,-.07],['profile',h,z,d,.84,.08],['full',y,0,range,id==='sphinx'?1.02:.25,.13]]){
     const [err,pixels]=await p.evaluate(q=>window.photo(q),[id,...v])
     assert.equal(err,0)
     assert(pixels.length>15000)
     writeFileSync(folder+'/'+id+'-'+name+'.jpg',Buffer.from(pixels,'base64'))
   }
 }
 writeFileSync(folder+'/index.html',readFileSync('tools/sculpture-gallery.html'))
 if(['sphinx','rio','liberty'].every(id=>['Close','Wide'].every(view=>existsSync(folder+'/'+id+'-'+view+'.jpg')))){
 const gallery=await browser.newPage()
 gallery.on('pageerror',e=>errors.push(e.message))
 await gallery.goto(new URL('../preview/sculptures/index.html',import.meta.url).href)
 for(const width of [1440,390]){
   await gallery.setViewportSize({width,height:840})
   assert(await gallery.evaluate(async()=>{
     await Promise.all(Array.from(document.images,img=>img.decode()))
     return document.images.length===18&&document.documentElement.scrollWidth<=innerWidth
   }))
   console.log('gallery',width,'OK')
 }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
