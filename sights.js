import {landmarks} from './landmarks.js'
import places from './places.json' with {type:'json'}
import {leg} from './navigation.js'
import {diff,R,D} from './physics.js'
const notes={
 rio:'在科科瓦多山頂找張開雙臂的基督像。從側面看，手臂與衣袍的輪廓會連成一條長弧。',
 wall:'慕田峪段沿山脊起伏。從空中沿著城牆追蹤，看看每個轉折處的敵樓。',
 petra:'佩特拉的卡茲尼神殿從岩壁鑿出。正面分上下兩層，上層中央有一座圓形亭閣。',
 rome:'羅馬競技場的外牆由一列列拱門組成。轉動模型，可看見橢圓形場地和高低不一的殘牆。',
 taj:'白色大理石陵墓位在阿格拉。從上方看，中央圓頂與四角的尖塔形成對稱布局。',
 inca:'馬丘比丘的石造遺址順著安地斯山脊展開。留意梯田如何沿陡坡一層層向下延伸。',
 maya:'奇琴伊察的庫庫爾坎金字塔有四道階梯。從塔頂小神殿往下看，可以數出九層平台。',
 fuji:'富士山的火山錐聳立在日本本州。從側面看緩坡如何向山頂收窄，再轉到上方找火山口。',
 alps:'馬特洪峰位在瑞士與義大利交界。與富士山相比，這裡的稜線更尖，山壁也更陡。'
}
export const sights=places.filter(p=>notes[p[0]]).map(([id,city,country,title,lat,lon])=>({id,city,country,title,lat,lon,info:notes[id]}))
for(const [id,city,country,title,lat,lon,info] of [
 ['kumamoto','熊本','日本','熊本城',32.8061,130.7058,'大天守與小天守並立在石垣上。留意深色外牆、白色山牆與層層向外延伸的屋簷。'],
 ['kawagoe','川越','日本','時之鐘',35.9239,139.483,'木造鐘樓矗立在川越老街，延續江戶時代的報時傳統。上層懸鐘的空間向四面敞開。'],
 ['taipei','臺北','台灣','台北 101',25.033667,121.56481,'信義區天際線的識別點。沿著塔身往上看，八個向外展開的單元像竹節一樣層層相接。'],
 ['harbor','高雄','台灣','高雄 85 大樓',22.6117,120.3002,'從港區向市中心望去，兩側塔樓向上匯合，中央的高塔從連接處繼續伸向天空。'],
 ['fukuoka','福岡','日本','福岡塔',33.5933,130.3515,'百道濱海邊的鏡面塔樓。轉動模型，觀察三角形塔身的反光與頂端細長的天線。'],
 ['osaka','大阪','日本','大阪城天守閣',34.6873,135.5262,'現在的天守閣於 1931 年重建。石垣上方的白牆、綠色屋瓦和金色裝飾是醒目的辨識點。']
])sights.push({id,city,country,title,lat,lon,info})
sights.push(...landmarks)
export function nearest(s,last){
 if(s.ground||s.end||s.stall||s.wx?.warn||s.ops?.com||s.ops&&s.ops.phase!=='flight')return
 if(s.mode!=='tour'&&s.agl<330)return
 const pos=s.mode==='ocean'?s:{lat:s.refLat-s.z/R/D,lon:s.refLon+s.x/(R*Math.cos(s.refLat*D))/D}
 let best,limit=Infinity
 for(const site of sights){
   if(Math.abs(site.lat-pos.lat)>.45)continue
   const {distance,bearing}=leg(pos,site)
   const r=site.id==='fuji'||site.id==='alps'?44000:site.id==='taipei'||site.id==='osaka'?37000:18000
   if(distance>r+(site===last?3000:0))continue
   const score=site.id===s.focusSight?-1:distance*(site===last?.82:1)
   if(score<limit){
     limit=score
     const relative=diff(bearing-s.hdg)
     const clock=Math.round((relative+360)/30)%12||12
     best={site,distance,bearing,clock}
   }
 }
 return best
}
