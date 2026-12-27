// Keys below each of the five instrument housings. Right-hand displays
// follow the left until an individual option is selected on the right.
export function otherSeat(s){
 return Object.assign(Object.create(s),s.rightDisplay)
}
export function keyRows(s){
 const r=s.rightDisplay??={}
 function turn(d,k,f){
   return ()=>{d[k]=f(d[k]??s[k])}
 }
 const zoom=(d,k)=>turn(d,'range',a=>Math.max(1,Math.min(80,Math.round(a*k))))
 const cycle=a=>(a+1)%3
 const flip=a=>!a
 const efis=k=>()=>document.querySelector('[data-efis="'+k+'"]').click()
 const sync=(...keys)=>()=>{for(const k of keys)delete r[k]}
 const page=id=>()=>{
   const screen=document.getElementById('systemScreen')
   if(screen.hidden)document.getElementById('sysOpen').click()
   screen.querySelector('[data-page="'+id+'"]').click()
 }
 const mapKeys=d=>[
   ['MODE','切換衛星、航圖、地形',d===s?efis('mapMode'):turn(d,'mapMode',cycle)],
   ['−','縮小顯示半徑',zoom(d,.5)],['+','擴大顯示半徑',zoom(d,2)],
   d===s?['5 NM','回到五海里',()=>s.range=5]:['LINK','跟隨左座航圖',sync('range','mapMode')]
 ]
 const loc=s.model.startsWith('Airbus')?'LS':'ILS'
 return [
  [['FD','飛行指引',efis('fd')],[loc,'進場偏差',efis('locScale')],['FPV','飛行軌跡向量',turn(s,'fpv',flip)],['REF','參考速度',turn(s,'noVref',flip)]],
  mapKeys(s),
  [['ENG','引擎','ENG'],['FUEL','燃油','FUEL'],['CTL','飛控','F/CTL'],['ELEC','電力','ELEC']].map(([a,b,c])=>[a,b,page(c)]),
  mapKeys(r),
  [['FD','飛行指引',turn(r,'fd',flip)],[loc,'進場偏差',turn(r,'locScale',flip)],['FPV','飛行軌跡向量',turn(r,'fpv',flip)],['LINK','跟隨左座主儀表',sync('fd','locScale','fpv')]]
 ]
}
export function bezels(s,data,add){
 const rows=keyRows(s)
 data.screens.forEach(([x,y,w,h],i)=>{
   const who=i<2?'左座':i===2?'系統':'右座'
   rows[i].forEach(([label,desc,fn],j)=>{
     const pos=x+w/2+(j-1.5)*12
     const b=add('key'+i+j,pos,y+h+3.9,11.7,who+' · '+desc,fn)
     b.textContent=label;b.className='bezel'
   })
 })
}
