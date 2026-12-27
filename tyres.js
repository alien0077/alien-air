// Nominal OD and section width, metres. Bridgestone 2025 application table
// pp.98-99, one listed option per family. Not effective loaded rolling radii.
const inch=(diameter,width)=>[diameter*.0254,width*.0254]
const a350=[[1.27,.508],[1.05,.395]]
const max=[inch(44.5,16.5),inch(27,7.75)]
const sizes=[a350,[[1.27,.455],inch(30,8.8)],a350,max,max,
 [inch(54,21),inch(40,16)], [inch(52,21),inch(43,17.5)],
 [inch(49,19),inch(49,17)],[[1.4,.53],[1.05,.395]]]
export function tyreSize(idx,nose){
 const [diameter,width]=sizes[idx][nose?1:0]
 return {radius:diameter/2,width}
}
export function tyrePage(s,{label,path,outline}){
 const cyan='#65d8f3',on='#6efbae',choice=s.inspectedLeg||0
 const positions=s.idx<7?['NOSE','L MAIN','R MAIN']:['NOSE','L WING','R WING','L BODY','R BODY']
 positions.forEach((name,i)=>{
   const x=400+(i-(positions.length-1)/2)*147
   outline(x-67,79,134,48,i===choice?on:'#435967')
   label(name,x,111,21,i===choice?on:cyan)
 })
 const leg=s.six?s.wheels?.legs[choice]:null
 const {radius,width}=tyreSize(s.idx,!choice)
 label('Ø '+Math.round(radius*2000)+' mm    W '+Math.round(width*1000)+' mm',400,166,23)
 if(!leg){label('NO CONTACT DATA',400,285,25,cyan);return '點上排選擇支柱。尺寸為公稱值，六自由度模式接地後可查看每個輪胎。'}
 const cols=[116,264,402,545,675]
 ;['TYRE','RPM','SLIP','°C','MJ'].forEach((v,i)=>label(v,cols[i],216,21,cyan))
 leg.tires.forEach((t,i)=>{
   const y=257+i*44
   path([[65,y+10],[735,y+10]],'#2c404a')
   ;[1+Math.floor(i/2)+(i%2?'R':'L'),Math.round(t.omega*30/Math.PI),Math.round(t.slip*100)+'%',Math.round(t.temp),(t.energy/1e6).toFixed(2)].forEach((v,j)=>label(v,cols[j],y,22,j?on:cyan))
 })
 return '點選支柱，比較每輪轉速、滑移、溫度和累積煞車能量。此頁是教學用模擬資料。'
}
