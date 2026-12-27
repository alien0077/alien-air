// The same EOX WMTS as the base mosaic. Only on explicit selection.
// One close mosaic and optionally one aligned with the final approach.
const rad=Math.PI/180
export function footprints(lat,lon,strip){
 const level=Math.min(14,Math.round(14.2+Math.log2(Math.cos(lat*rad))))
 const n=2**level,u=(lon+180)/360*n,v=(1-Math.asinh(Math.tan(lat*rad))/Math.PI)*n/2
 const step=40030173.59*Math.cos(lat*rad)/n
 const a=(strip?.[3]||0)*rad
 function grid(size,d){
   const x=Math.round(u+d*Math.sin(a)/step-size/2),y=Math.round(v-d*Math.cos(a)/step-size/2)
   const jobs=[]
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
     const tile=(x+i+n)%n
     jobs.push([i,j,'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/'+level+'/'+(y+j)+'/'+tile+'.jpg'])
   }
   return {rect:[(x-u)*step,(y-v)*step,size*step],size,jobs}
 }
 const main=grid(4,strip?strip[5]/2:0)
 return strip?[main,grid(3,-4900)]:[main]
}
export async function closeScene(lat,lon,strip,signal,report){
 const grids=footprints(lat,lon,strip),result=[]
 const urls=new Map()
 let total=0,done=0
 for(const grid of grids)for(const [,,url] of grid.jobs)if(!urls.has(url)){urls.set(url,null);total++}
 async function load(url){
   const res=await fetch(url,{signal,referrerPolicy:'no-referrer'})
   if(!res.ok)throw Error('EOX '+res.status)
   return createImageBitmap(await res.blob(),{colorSpaceConversion:'none'})
 }
 try{
   for(const {size,rect,jobs} of grids){
     const canvas=document.createElement('canvas')
     canvas.width=canvas.height=size*256
     const ctx=canvas.getContext('2d')
     let next=0,complete=true
     async function worker(){
       while(next<jobs.length&&!signal.aborted){
         const [i,j,url]=jobs[next++]
         try{
           if(!urls.get(url)){
             urls.set(url,load(url).finally(()=>report('近景衛星圖　'+(++done)+' / '+total)))
           }
           ctx.drawImage(await urls.get(url),i*256,j*256)
         }catch(e){complete=false}
       }
     }
     await Promise.all([worker(),worker(),worker()])
     signal.throwIfAborted()
     result.push(complete?[canvas.toDataURL('image/jpeg',.94),rect]:null)
   }
 }finally{
   for(const image of urls.values())if(image)image.then(bitmap=>bitmap.close(),()=>{})
 }
 return result
}
