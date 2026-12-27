import {resampleTerrain} from './relief-grid.js'
import {photos,elevation} from './data.js'
import meta from './assets/terrain.json'
import {D,R} from './physics.js'

// User-initiated regional loading. No GPS or accounts.
export async function region(lat,lon,signal,progress){
 if(!Number.isFinite(lat+lon)||Math.abs(lat)>80||Math.abs(lon)>180)throw Error('緯度範圍為 ±80°，經度為 ±180°。')
 const level=Math.round(12+Math.log2(Math.cos(lat*D))),n=2**level
 const x=n*(lon+180)/360,y=n*(1-Math.asinh(Math.tan(lat*D))/Math.PI)/2
 const x0=Math.floor(x)-1,y0=Math.floor(y)-1
 const size=6*Math.PI*R*Math.cos(lat*D)/n
 const canvases=[768,768].map(w=>{
   const el=document.createElement('canvas');el.width=el.height=w
   return el.getContext('2d',{willReadFrequently:true})
 })
 let next=0,done=0
 async function worker(){
   while(next<18){
     const i=next++,a=i%3,b=Math.floor(i%9/3),dem=i>=9
     const tx=(x0+a+n)%n,ty=y0+b
     const url=dem?'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+level+'/'+tx+'/'+ty+'.png':
       'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/'+level+'/'+ty+'/'+tx+'.jpg'
     let image
     for(let t=0;t<2;t++){
       try{
         const response=await fetch(url,{signal,referrerPolicy:'no-referrer'})
         if(!response.ok)throw Error('圖資服務 '+response.status)
         image=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none'})
         break
       }catch(err){if(t||signal.aborted)throw err}
     }
     canvases[+dem].drawImage(image,a*256,b*256);image.close()
     progress(++done)
   }
 }
 await Promise.all([worker(),worker(),worker()])
 const rgba=canvases[1].getImageData(0,0,768,768).data
 const {h,high}=resampleTerrain(rgba,768)
 signal.throwIfAborted()
 const photo=canvases[0].canvas.toDataURL('image/jpeg',.91)
 const row=['online','自選座標','地球',lat.toFixed(2)+'°, '+lon.toFixed(2)+'°',lat,lon,0,Math.round(high+940)]
 row.activate=()=>{photos.online=photo;elevation.online=h;meta.online=[size,(x-x0)/3,(y-y0)/3]}
 return row
}
