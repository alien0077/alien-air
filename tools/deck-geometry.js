// CPU depth-buffer check of the baked meshes alone. No browser or display overlays.
import layouts from '../assets/models/decks.json' with {type:'json'}
import parts from '../assets/models/parts.json' with {type:'json'}
import {crc32,deflateSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const bytes=readFileSync('assets/models/parts.bin')
const width=1440,height=540,stride=1+width*3
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
const chunk=(id,b)=>{const payload=Buffer.concat([Buffer.from(id),b]);return Buffer.concat([u32(b.length),payload,u32(crc32(payload))])}
function png(rgb){
 const ihdr=Buffer.concat([u32(width),u32(height),Buffer.from([8,2,0,0,0])])
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(rgb)),chunk('IEND',Buffer.alloc(0))])
}
for(const [i,m] of layouts.entries()){
 const [offset,count,n]=parts['deck'+m.id]
 const depth=new Float32Array(width*height).fill(-Infinity)
 const rgb=Buffer.alloc(stride*height)
 const vs=Array.from({length:count},(_,j)=>{
   const a=offset+16*j
   const x=width/2+bytes.readInt16LE(a)*.6,y=height/2-bytes.readInt16LE(a+2)*.6
   const z=bytes.readInt16LE(a+4)
   const light=.51+.75*Math.max(0,(-bytes.readInt8(a+6)+2*bytes.readInt8(a+7)+2*bytes.readInt8(a+8))/381)
   return {x,y,z,light,color:bytes.subarray(a+9,a+12)}
 })
 const v=j=>vs[bytes.readUInt16LE(offset+16*count+j*2)]
 for(let j=0;j<n;j+=3){
   const a=v(j),b=v(j+1),c=v(j+2)
   const det=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y)
   if(Math.abs(det)<1e-6)continue
   const xmax=Math.min(width-1,Math.max(a.x,b.x,c.x)),ymax=Math.min(height-1,Math.max(a.y,b.y,c.y))
   for(let y=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)));y<=ymax;y++){
     for(let x=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)));x<=xmax;x++){
       const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/det
       const w=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/det,t=1-u-w
       if(Math.min(u,w,t)<-1e-6)continue
       const z=u*a.z+w*b.z+t*c.z,index=y*width+x
       if(z<depth[index])continue
       depth[index]=z
       for(let k=0;k<3;k++)rgb[y*stride+1+x*3+k]=Math.min(255,Math.round(a.color[k]*(u*a.light+w*b.light+t*c.light)))
     }
   }
 }
 for(const [x,y,w,h] of m.screens){
   const cx=Math.round((x+w/2)*3),cy=Math.round((y+h/2)*3)
   assert(depth[cy*width+cx]>=29)
   assert(x>=0&&x+w<=480&&y>=0&&y+h<=180)
 }
 const file=png(rgb)
 writeFileSync('preview/rev5/panel'+i+'.png',file)
 console.log(m.id,count,n/3,'faces, five display centres, raster',file.length)
}
