// Screen-space positions aligned to each cropped reference, in % of the visible front panel.
// x, top edge of gear track, throw, standby centre x/y and width.
const mounts={
 350:[74.55,47,8,50.45,36,3.58],
 321:[59.6,57,7,41.9,47.9,4.2],
 737:[50.25,50,9,50.67,31,3.58],
 747:[58.25,38,14,42.5,45,3.7],
 787:[50.56,52,7,50.45,41.4,3.66],
 380:[56.98,51,8,42.35,36,3.22]
}
export function fitPanel(s,id,panel){
 const wide=id===777,airbus=s.model.startsWith('Airbus')
 const lever=document.getElementById('frontGear'),backup=document.getElementById('standbyAI')
 const mount=mounts[id],parent=wide?document.getElementById('flightdeck'):panel
 parent.append(lever,backup)
 lever.classList.toggle('fitted',!wide)
 backup.classList.toggle('fitted',!wide)
 if(wide){
   lever.style.cssText='';backup.style.cssText=''
 }else{
   const [x,,distance,bx,by,bw]=mount
   Object.assign(lever.style,{left:x+'%',height:distance+6+'%'})
   Object.assign(backup.style,{left:bx+'%',top:by+'%',width:bw+'%'})
 }
 lever.onclick=()=>document.querySelector('#bar [data-cmd="gear"]').click()
 s.mount=mount
 let keys=document.getElementById('efis')
 if(!keys){
   keys=document.createElement('section');keys.id='efis'
   panel.querySelector('.mcp').prepend(keys)
 }
 s.fd=false;s.locScale=true;s.mapMode=0
 keys.replaceChildren()
 for(const [key,label,title] of [['fd','FD','飛行指引，依目標航向與高度顯示指令桿，不會接管飛機'],['locScale',airbus?'LS':'ILS','進場時顯示中心線和下滑道偏差'],['mapMode','MAP','切換衛星底圖、航圖或相對地形高度']]){
   const b=document.createElement('button')
   b.title=title;b.dataset.efis=key
   const update=()=>{
     b.setAttribute('aria-pressed',!!s[key])
     b.textContent=key==='mapMode'?['MAP','NAV','TERR'][s.mapMode]:label
     b.setAttribute('aria-label',b.textContent+' · '+title)
   }
   b.onclick=()=>{s[key]=key==='mapMode'?(s[key]+1)%3:!s[key];update()}
   update();keys.append(b)
 }
}
export function updatePanel(s){
 const lever=document.getElementById('frontGear')
 if(s.mount){
   lever.style.top=s.mount[1]-3+'%'
   lever.style.setProperty('--lever',s.gearPos*100+'%')
 }else lever.style.top=39+s.gearPos*12+'%'
 lever.setAttribute('aria-pressed',s.gear)
}
export function terrain(c,s,w,r){
 // Use the same height function as the terrain mesh, sampled in a north-up grid.
 const step=2*s.range*1852/42,px=2*r/42
 const x0=s.mode==='ocean'&&w.center?(s.lon-w.center[1])*111195*Math.cos(w.center[0]*Math.PI/180):s.x
 const z0=s.mode==='ocean'&&w.center?(w.center[0]-s.lat)*111195:s.z
 for(let i=-21;i<21;i++)for(let j=-21;j<21;j++){
   const x=x0+(i+.5)*step,z=z0+(j+.5)*step
   if(!w.center||w.bounds(x,z)<0)continue
   const diff=s.h-w.height(x,z)
   c.fillStyle=diff<0?'#c74528':diff<150?'#d6981e':diff<450?'#488937':diff<900?'#235533':'#112620'
   c.fillRect(i*px,j*px,px+.6,px+.6)
 }
}
