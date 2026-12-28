// Tagged OSM ways can omit relation members. Match each inferred footprint
// separately so piers at the far side of the airport aren't dropped.
function covers(outline,other){
 let hits=0
 for(const [x,z] of other){
   let inside=false
   for(let i=1;i<outline.length;i++){
     const [u,v]=outline[i-1],[a,b]=outline[i],dx=a-u,dz=b-v
     const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
     if((x-u-t*dx)**2+(z-v-t*dz)**2<9){inside=true;break}
     if((v>z)!==(b>z)&&x<u+dx*(z-v)/dz)inside=!inside
   }
   if(inside)hits++
 }
 return hits>other.length*.48
}
export function mergeAirport(original,structures){
 if(!structures)return original
 const mapped=structures.filter(a=>a[0]==='terminal')
 const merged=original.filter(([kind,,,,ring])=>kind!=='terminal'||!mapped.some(a=>covers(a[4],ring)))
 if(!merged.concat(structures).some(r=>r[0]==='terminal'))throw Error('Missing terminal footprint')
 return merged.concat(structures)
}
