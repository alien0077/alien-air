// Four bands of 16 structural bays by 12 storeys. Every bay is about 3 m.
// The footprint and elevation are derived from the map. Finishes are inferred.
const bays=16,rows=12
export function facadeUV(uv,width,levels,x,z){
 const hash=Math.abs(Math.round(31*x+73*z))
 const kind=levels>=10?2:levels<=2&&width>=10?3:hash%2
 const base=(kind*bays+hash%3)/(bays*4),u=base+Math.min(bays-2,Math.max(1,width))/(bays*4)
 const v=(hash%rows)/rows,h=v+levels/rows
 uv.push(base,v,u,v,u,h,base,h)
}
export function paintWalls(day,lit){
 const a=day.getContext('2d'),b=lit.getContext('2d')
 let seed=716
 const rng=()=>((seed=seed*16807%2147483647)/2147483647)
 const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 box(b,'#000',0,0,lit.width,lit.height)
 const palettes=[
  ['#d8d2c6','#cfc8ba','#dfd9ce','#c8c1b4'], // residential stucco/limestone
  ['#c9bba9','#bfa995','#d1c4b2','#b8a594'], // warm concrete/terracotta mid-rise
  ['#7b8fa0','#6b8092','#8c9fae','#5f7486'], // glass curtain-wall tower
  ['#b2b6b8','#a3a9ad','#c0c3c4','#9ca3a7']  // commercial/industrial cladding
 ]
 for(let i=0;i<64;i++)for(let j=0;j<rows;j++){
   const kind=i>>4,x=i*32,y=j*48
   const rect=(color,l,t,w,h)=>box(a,color,x+l,y+t,w,h)
   const baseCol=palettes[kind][(i*3+j*5)%4]
   rect(baseCol,0,0,32,48)
   // Subtle horizontal floor slab shadow + vertical pilaster seam
   rect('#23293055',0,0,32,3)
   rect('#ffffff22',0,3,32,1)
   rect('#222a3338',0,0,1,48)
   rect('#ffffff18',31,0,1,48)
   // Ground-level storefront darkening for row 0
   if(j===rows-1)rect('#1a202828',0,0,32,48)
   const window=(l,t,w,h,curtain=false)=>{
     // Outer recessed frame & lintel drop shadow
     rect('#2d333a',l-1,t-1,w+2,h+2)
     rect('#141a2266',l-1,t-1,w+2,3)
     // Sky-to-horizon gradient reflection inside glass pane
     const grad=a.createLinearGradient(0,y+t,0,y+t+h)
     if(curtain){
       grad.addColorStop(0,'#9ec0d4')
       grad.addColorStop(.38,'#56778f')
       grad.addColorStop(.62,'#2f475b')
       grad.addColorStop(1,'#4d6370')
     }else{
       const tint=Math.floor(rng()*3)
       grad.addColorStop(0,['#7c99ac','#658196','#8ea3b0'][tint])
       grad.addColorStop(.52,['#3b5163','#324554','#455a69'][tint])
       grad.addColorStop(1,['#232f3a','#1e2832','#2a3742'][tint])
     }
     a.fillStyle=grad;a.fillRect(x+l,y+t,w,h)
     // Diagonal sky specular sheen
     if(curtain||rng()<.65){
       a.fillStyle=curtain?'#e8f4ff2c':'#f4f7fa1f'
       a.beginPath();a.moveTo(x+l,y+t);a.lineTo(x+l+w*.65,y+t);a.lineTo(x+l,y+t+h*.72);a.closePath();a.fill()
     }
     // Subtle interior blinds/shade
     if(!curtain&&rng()<.48)rect('#dfd7c56b',l,t,w,Math.floor(h*(.22+rng()*.38)))
     // Mullions & sill highlight
     rect('#1e252d99',l+w/2-.5,t,1,h)
     if(curtain)rect('#1e252d66',l,t+h*.52,w,1)
     rect('#e2dfd7',l-1,t+h,w+2,1.5)
     rect('#18202840',l-1,t+h+1.5,w+2,1.5)
     // Realistic multi-temperature night lighting
     if(rng()<(curtain?.36:.26)){
       const litCol=curtain?(rng()<.45?'#dceeff':'#ffe3b3'):(rng()<.72?'#f1b774':'#fff0d4')
       box(b,litCol,x+l+1,y+t+1,w-2,h-2)
       box(b,'#090c13',x+l+w/2-.5,y+t,1,h)
       if(curtain)box(b,'#090c13',x+l,y+t+h*.52,w,1)
     }
   }
   if(kind===0){
     window(5,10,22,23)
     if(i%4===1){rect('#9e9c96',20,35,10,8);rect('#484c4e',22,37,6,4)}
   }else if(kind===1){
     window(3,6,26,32)
     rect('#1c22287a',0,28,32,14)
     for(let k=0;k<32;k+=4)rect('#dedad0',k,28,1,11)
     rect('#787672',0,27,32,2);rect('#ede8da',0,39,32,3)
   }else if(kind===2){
     window(1,3,30,38,true)
     rect('#8e9fa9',0,41,32,4)
     rect('#3e4e59',0,45,32,3)
   }else{
     for(let k=2;k<32;k+=4)rect('#2d333830',k,1,1,47)
     if(i%3!==0)window(2,8,28,13)
   }
 }
}
