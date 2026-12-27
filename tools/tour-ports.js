import {vectorScene} from '../vectors.js'
import data from '../assets/thresholds.json' with {type:'json'}
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const airports=[
 ['HECA','開羅','埃及','05C'],['HEBL','阿布辛貝','埃及','15'],['ZBAA','北京首都','中國','01'],
 ['KJFK','紐約甘迺迪','美國','04L'],['LFPG','巴黎戴高樂','法國','08L'],['LGAV','雅典','希臘','03L'],
 ['LIRF','羅馬菲烏米奇諾','義大利','16R'],['OJAI','安曼','約旦','08L'],['OMDW','杜拜阿勒馬克圖姆','阿聯','12'],
 ['HESN','亞斯文','埃及','17'],
 ['KATL','亞特蘭大','美國','09L'],['OMDB','杜拜國際','阿聯','12L'],['RJTT','東京羽田','日本','34R'],
 ['KDFW','達拉斯沃斯堡','美國','17C'],['ZSPD','上海浦東','中國','17L'],['KORD','芝加哥歐海爾','美國','10L'],
 ['LTFM','伊斯坦堡','土耳其','17L'],['ZGGG','廣州白雲','中國','02R'],['KDEN','丹佛','美國','16R'],
 ['VHHH','香港赤鱲角','香港','07L'],['EHAM','阿姆斯特丹史基浦','荷蘭','36L'],['RKSI','首爾仁川','韓國','16L'],
 ['VIDP','新德里','印度','11L']
]
// UAE GCAA OMDB AD 2.12/13, 12L displaced threshold, use LDA in game.
data.push(['OMDB','DXB','Dubai International Airport','AE',[['12L',25+15/60+52.66/3600,55+21/60+1.52/3600,121,4,3600,60]]])
const list=[],tiles={},extra={}
for(const [code,name,country,num] of airports){
 const airport=data.find(a=>a[0]===code)
 const [id,lat,lon,axis,elev,len,width]=airport[4].find(p=>p[0]===num)
 const key=airport[1].toLowerCase()
 const row=[key,name,country,code+' '+id,lat,lon,axis,elev,len,width]
 list.push(row)
 const map=vectorScene(lat,lon,[id,lat,lon,axis,elev,len,width])
 const within=map.tiles.filter(([x,y])=>{
   const angle=axis*Math.PI/180
   const north=(Math.atan(Math.sinh((1-2*(y+.5)/16384)*Math.PI))*180/Math.PI-lat)*111195
   const east=((x+.5)/16384*360-180-lon)*111195*Math.cos(lat*Math.PI/180)
   const along=north*Math.cos(angle)+east*Math.sin(angle)
   return along>=-1650&&along<=len+1350
 })
 tiles[key]=within
 if(!process.argv.includes('--pack'))continue
 let count=0
 for(const [x,y] of within){
   const file='/private/tmp/alien-air-ref/atlas/'+x+'_'+y+'.pbf'
   if(!fs.existsSync(file))continue
   map.decode(fs.readFileSync(file),x,y);count++
 }
 const {airport:features,...scene}=map.finish()
 const a=axis*Math.PI/180
 extra[key]=[['runway',id,width,0,[[0,0],[len*Math.sin(a),-len*Math.cos(a)]]],...features]
 console.log(key,count,within.length,features.length,features.filter(p=>p[0]==='terminal').length,scene.buildings.length)
 fs.writeFileSync('assets/city/'+key+'.bin',gzipSync(JSON.stringify(scene)))
}
if(process.argv.includes('--pack'))fs.writeFileSync('assets/tour-fields.json',JSON.stringify(extra))
fs.writeFileSync('/private/tmp/alien-air-ref/tour-port-tiles.json',JSON.stringify(tiles))
fs.writeFileSync('assets/tour-ports.json',JSON.stringify(list,null,1))
