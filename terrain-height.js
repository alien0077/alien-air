import {strip,clamp} from './physics.js'
export function terrainHeight(row,meta,heights,field){
 const [size,ox,oz]=meta,key=row[0],cruise=key==='ocean'
 const at=(x,z)=>heights[clamp(z,0,512)*513+clamp(x,0,512)]*.25
 function height(x,z){
   if(cruise)return 0
   let u=(x/size+ox)*513-.5,v=(z/size+oz)*513-.5
   const a=Math.floor(u),b=Math.floor(v);u-=a;v-=b
   let h=(at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v
   // Corcovado is narrower than the ~88 m DEM spacing. Reconstruct the
   // summit terrace and blend the ridge back into the sampled terrain.
   // https://parquenacionaldatijuca.rio/locais/corcovado/
   if(key==='rio'){
     const radius=Math.hypot(x*(x<0?.68:1.22),z*(z<0?.94:1.24))
     if(radius<235){
       const t=clamp((radius-17)/218,0,1)
       h=704+(h-704)*t*t*(3-2*t)
     }
   }
   if(field){
     const [l,c]=strip(x,z,row[6])
     const start=key==='nrt'?3400:1350,end=key==='online'?row[8]+900:key==='sin'?6300:4900
     h=row[7]+(h-row[7])*clamp(Math.max(Math.abs(c)-3250,-l-start,l-end)/470,0,1)
   }
   return h
 }
 return height
}
