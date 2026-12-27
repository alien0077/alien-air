import metadata from './assets/terrain.json' with {type:'json'}
// Limit each mosaic to the usable interior, with a wider exit than entry
// so that small course corrections do not recreate the scene repeatedly.
export function coverage(rows){
 const tiles=rows.filter(r=>r[0]!=='online'&&metadata[r[0]]).map(row=>{
   const [size,x,z]=metadata[row[0]]
   const scale=111195*Math.cos(row[4]*Math.PI/180)
   return {row,left:row[5]-x*size/scale,right:row[5]+(1-x)*size/scale,
     south:row[4]-(1-z)*size/111195,north:row[4]+z*size/111195,scale}
 })
 return function locate(lat,lon,current){
   for(const t of tiles){
     if(lat<t.south||lat>t.north||lon<t.left||lon>t.right)continue
     const pad=current===t.row[0]?1300:2600
     if(Math.min((lat-t.south)*111195,(t.north-lat)*111195,(lon-t.left)*t.scale,(t.right-lon)*t.scale)>pad)return t.row
   }
 }
}
