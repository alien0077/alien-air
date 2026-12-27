import {readFileSync,existsSync} from 'node:fs'
import {Script,runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {services} from '../navigation.js'
const read=path=>readFileSync(path,'utf8')
const game=read('Alien-Air.html')
const script=html=>html.match(/<script[^>]*>([\s\S]+?)<\/script>/)[1]
new Script(script(game))
for(const label of ['RJFF 16L','RJBB 06R','RCKH 09','deckA35K','deckA388','deckB779','deckKeys'])assert(game.includes(label),label)
assert.equal(services.length,18)
assert.equal(new Set(services.map(s=>s.from[0]+'-'+s.row[0])).size,18)
console.log('Compiled HTML syntax & routes OK',Buffer.byteLength(game),'bytes')
const gallery=read('preview/regional.html')
const found=new Set()
function check(file){
 assert(existsSync('preview/'+file),file)
 if(file.startsWith('rev4/'))found.add(file)
}
const checkLinks=html=>{for(const [,link] of html.matchAll(/(?:href|src)="([^"]+)"/g))check(link)}
checkLinks(gallery.split('<script>')[0])
class Element{
 set innerHTML(html){checkLinks(html)}
 set src(file){check(file)}
 set href(file){check(file)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(){}
 focus(){}
}
const nodes={}
const document={createElement:()=>new Element(),getElementById:id=>nodes[id]??=new Element()}
runInNewContext(script(gallery),{document})
for(let i=0;i<4;i++){
 nodes.routes.children[i].onclick()
 for(let j=0;j<6;j++)nodes.steps.children[j].onclick()
}
assert.equal(found.size,36)
console.log('Gallery links: 4 selectors, 24 phases, 3 airfields & 9 meshes OK')
for(const [file,n] of [['coverage4',151],['regional-weather4',756],['quick6d4',151]]){
 const lines=read('preview/tests/'+file+'.log').trim().split('\n')
 const seen=new Set()
 for(const row of lines){
   const quick=file.startsWith('quick'),p=row.trim().split(/\s+/)
   assert(row.includes(quick?'降落成功':'park 航班完成'),row)
   if(!quick)assert(+p[8]>0&&Number.isFinite(+p[9]),row)
   seen.add(p.slice(0,n===756?3:2).join('.'))
 }
 assert.equal(seen.size,n);assert.equal(lines.length,n)
 console.log(file,n,'unique results OK')
}
