import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
const site=process.env.ALIEN_AIR_SITE||'docs'
const records=[],errors=[],external=[]
let simulateOutage=false
const server=createServer(async(req,res)=>{
 const name=req.url.split('?')[0]
 if(!name.startsWith('/Flight/')||name.includes('..')){res.writeHead(404).end();return}
 const file=name.slice(8)||'index.html'
 if(simulateOutage&&file.startsWith('maps/height-fuji-')){
   simulateOutage=false
   res.writeHead(503).end()
   return
 }
 try{
   const bytes=await readFile(site+'/'+file)
   records.push([file,bytes.length])
   res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'})[extname(file)]||'application/octet-stream','Content-Length':bytes.length,'Cache-Control':'max-age=3600'});res.end(bytes)
 }catch{console.log('404',file);res.writeHead(404).end()}
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:800}})
 p.setDefaultTimeout(90000)
 p.on('pageerror',e=>{console.log('ERROR',e.message.slice(0,160),e.stack?.slice(0,290));errors.push(e)})
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,128))})
 const origin='http://127.0.0.1:'+server.address().port
 p.on('request',r=>{
   const url=new URL(r.url())
   // Embedded GLB images are decoded via same-origin, in-memory blob URLs.
   if(url.protocol==='blob:'&&url.origin===origin)return
   if(!r.url().startsWith(origin+'/Flight/'))external.push(r.url())
 })
 p.on('requestfailed',r=>console.log('failed',r.url().slice(0,120)))
 const snap=async key=>{await p.waitForTimeout(450);await p.screenshot({path:'preview/rev8/site/'+key+'.jpg',quality:93});console.log('shot',key)}
 const ready=async()=>{await p.waitForSelector('#streamStatus',{state:'hidden'});await p.waitForTimeout(850)}
 const click=key=>p.locator('#content [data-id="'+key+'"]').first().click()
 await p.goto('http://127.0.0.1:'+server.address().port+'/Flight/')
 await p.waitForSelector('#sight strong',{timeout:140000})
 await ready()
 console.log('entry bytes',records.reduce((s,a)=>s+a[1],0),records.map(t=>t[0]).join(' '))
 assert(records.reduce((sum,[,size])=>sum+size,0)<4500000,'entry over 4.5 MB')
 assert(!records.some(([k])=>/liberty|giza|deck|field-|airports-|taipei|guide-|\.mp3/.test(k)))
 const frames=async name=>{
   const hz=await p.evaluate(()=>new Promise(resolve=>{
     let t0,count=0
     function frame(t){
       if(t0===undefined)t0=t
       else count++
       if(t-t0>2500)resolve(1000*count/(t-t0))
       else requestAnimationFrame(frame)
     }
     requestAnimationFrame(frame)
   }))
   console.log('rAF',name,hz.toFixed(1))
 }
 await frames('rio')
 await p.click('#world');await snap('world')
 await click('tours');await snap('tours')
 await click('tour0');await ready()
 await p.click('[data-cmd="v5"]')
 await p.locator('[data-point="giza"]').click()
 await snap('giza')
 await p.locator('[data-point="sphinx"]').click()
 await p.waitForSelector('[data-point="sphinx"][aria-pressed=true]')
 await p.waitForSelector('#sight canvas[data-sculpture="true"]')
 await snap('sphinx')
 await p.click('#gizaClose')
 await p.click('#gizaPhoto')
 await p.locator('#gizaReference').evaluate(img=>img.decode())
 await snap('sphinx-photo')
 await p.click('#gizaPhoto')
 await p.click('#gizaWide')
 for(const id of ['gizaRoyal-','glb/landmarks/sphinx.glb','giza-portrait-']){
   assert(records.some(([k])=>k.includes(id)),id)
 }
 for(const [i,key] of [[1,'dubai'],[7,'opera'],[8,'liberty'],[10,'wall'],[20,'taipei']]){
   await p.click('#world');await click(i<9?i+13:key==='wall'?2:12)
   await ready();await p.click('[data-cmd="v5"]');await snap(key)
   if(key==='opera'){
     await p.locator('[data-point="bridge"]').click();await snap('bridge')
   }
 }
 await p.click('#world');await click('ports')
 assert.equal(await p.locator('#travelFrom option').count(),33)
 await snap('hubs')
 await click('charter');await ready()
 console.log('route',await p.innerText('#navinfo'))
 await snap('cairo')
 await frames('cairo')
 assert(records.some(([k])=>k.includes('deckA35K')))
 await p.keyboard.press('KeyO');await click('ports');await click('arrival');await ready()
 await p.click('[data-cmd="v5"]');await snap('dxb')
 await p.click('#world');await click('ports');await click('port-atl');await click('departure');await ready()
 await p.click('[data-cmd="v5"]');await snap('atl')
 await p.click('#world');await click('airports');await p.waitForSelector('#portQuery')
 await p.fill('#portQuery','RJTT');console.log('index',await p.locator('#portList').innerText())
 assert(records.some(([k])=>k.includes('airports-')))
 await p.click('#close')
 await p.click('#fleet');await click(7);await ready()
 await p.click('[data-cmd="v1"]')
 await p.waitForSelector('.auxDial')
 assert(records.some(([k])=>k.includes('deckB744')))
 console.log('network totals',records.length,records.reduce((s,a)=>s+a[1],0))
 assert.equal(errors.length,0)
 assert.deepEqual(external,[])
 console.log('testing recovery from intentional HTTP 503')
 simulateOutage=true
 await p.keyboard.press('KeyJ');await click('tour16')
 await p.getByRole('button',{name:'重新載入',exact:true}).click({timeout:15000})
 await ready()
 await p.waitForSelector('#sight strong:has-text("富士山")',{timeout:15000})
 assert(records.some(([k])=>k.startsWith('maps/height-fuji-')))
 assert.equal(errors.length,0)
 console.log('retry OK')
 console.log('browser checks OK')
}finally{await browser.close();server.close()}
