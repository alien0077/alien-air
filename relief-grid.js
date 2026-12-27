// Resample continuous elevation rather than the packed Terrarium RGB channels.
export function resampleTerrain(rgba,size,target=513){
 const samples=new Float32Array(size*size)
 for(let i=0;i<samples.length;i++){
   const p=i*4
   samples[i]=Math.max(0,rgba[p]*256+rgba[p+1]-32768+rgba[p+2]/256)
 }
 const h=new Uint16Array(target*target)
 let high=0
 for(let j=0;j<target;j++){
   const v=(j+.5)*size/target-.5,z=Math.floor(v),b=v-z
   for(let i=0;i<target;i++){
     const u=(i+.5)*size/target-.5,x=Math.floor(u),a=u-x,p=z*size+x
     const left=samples[p]*(1-b)+samples[p+size]*b
     const right=samples[p+1]*(1-b)+samples[p+1+size]*b
     const height=left*(1-a)+right*a
     high=Math.max(high,height)
     h[j*target+i]=Math.round(height*4)
   }
 }
 return {h,high}
}
