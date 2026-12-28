import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='preview/scenery/'
const rows=JSON.parse(fs.readFileSync(dir+'audit.json'))
const shots=[]
const exists=path=>fs.existsSync(dir+path)
function add(group,id,name,info,folder='review'){
 const file=folder+'/'+id+'.jpg',before='prior/'+id+'.jpg',old=(folder==='ramp'?'original-ramp/':'before/')+id+'.jpg'
 assert(exists(file)&&fs.statSync(dir+file).size>9000,file)
 shots.push({group,id,name,info,file,before:exists(before)?before:null,old:exists(old)?old:null})
}
for(const [key,name] of Object.entries({
 'taipei-frames':'臺北 · 玻璃與窗框','taipei-office':'臺北 · 辦公大樓','taipei-balcony':'臺北 · 住宅陽台',
 'taipei-street':'臺北 · 街道','taipei-roof':'臺北 · 屋頂設備','tpe-hall':'桃園 · 航廈','tpe-truss':'桃園 · 屋架','tpe-apron':'桃園 · 機坪'
}))add('街景與航廈',key,name,'近景檢查鏡位　／　立面、街道及設備為模擬建模')
for(const [id,name] of Object.entries({
 face:'指揮員特寫',pin:'後推結束 · 指揮手勢',walk:'行李員 · 步行到位',crew:'行李員 · 側面',reach:'行李員 · 伸手',
 bags:'行李車與輸送帶',rising:'餐車 · 升降途中',lift:'餐車 · 升起',fuel:'油罐車與機翼接頭',tug:'拖車與前起落架'
}))add('地勤與車輛',id,name,'桃園機場　／　Boeing 787-10　／　整備與後推模擬','ramp')
for(const row of rows){
 const {key,name,country,ref,source,terminal}=row
 const data=JSON.parse(fs.readFileSync(dir+'review/'+key+'.json'))
 assert(data.gl===0&&data.detail&&data.key===key&&(!terminal||data.path))
 add(terminal?'內建機場':'觀光區域',key,name+' · '+(terminal?key.toUpperCase():country),ref+'　／　底圖 '+source+(row.simulatedParking?'　／　模擬停機位':''))
}
for(const {key,terminal,name,source} of rows){
 const meta=JSON.parse(fs.readFileSync(dir+'review/'+key+'.json'))
 assert(meta.close&&meta.probes.every(([,width])=>width>0),key)
 add(terminal?'各機場航廈':'各區近景',key+'-near',name+' · '+(terminal?key.toUpperCase():meta.close.kind),meta.close.kind+'　／　底圖 '+source)
}
const template=fs.readFileSync('tools/scenery-gallery.html','utf8')
fs.writeFileSync(dir+'index.html',template.replace('/*SCENES*/',JSON.stringify(shots).replaceAll('<','\\u003c')))
console.log('Gallery:',shots.length,'views,',shots.filter(s=>s.before).length,'comparisons')
