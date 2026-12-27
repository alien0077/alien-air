import {services,hubs,plan,suitable,leg,offset} from './navigation.js'
import {heading,fleet,KT} from './physics.js'
import {$} from './instruments.js'
import globe from './assets/earth.jpg'
const image=new Image()
export function duration(hours){
 const m=Math.round(hours*60)
 return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'
}
// Forecast each phase separately so taxi and rotation speeds never set cruise time.
export function remaining(n,h=0){
 const cruise=Math.max(0,n.left-310000)
 const approach=Math.min(51000,n.left)
 const descent=n.left-cruise-approach
 const climb=cruise>0?.07*Math.max(0,1-h/10500):0
 return duration(cruise/885600+descent/590000+approach/315000+climb)
}
function plot(n,s){
 const c=$('#routeMap').getContext('2d')
 if(!image.naturalWidth){
   image.onload=()=>{if(c.canvas.isConnected)plot(n,s)}
   if(!image.getAttribute('src'))image.src=globe
 }
 c.fillStyle='#123044';c.fillRect(0,0,1000,500)
 if(image.naturalWidth){
   c.globalAlpha=.62;c.drawImage(image,0,0,1000,500);c.globalAlpha=1
 }
 const origin=n.origin
 const project=p=>[(p.lon+180)/360*1000,(90-p.lat)/180*500]
 if(n.total<2300000){
   const route=[origin,...n.points],xs=route.map(p=>p.lon),ys=route.map(p=>p.lat)
   const x0=(Math.max(...xs)+Math.min(...xs))/2,y0=(Math.max(...ys)+Math.min(...ys))/2
   const dx=Math.max(3.2,(Math.max(...xs)-Math.min(...xs))*.69,(Math.max(...ys)-Math.min(...ys))*1.4)
   const project=p=>[500+(p.lon-x0)*500/dx,250-(p.lat-y0)*500/dx]
   c.globalAlpha=1;c.fillStyle='#142a39';c.fillRect(0,0,1000,500)
   if(image.naturalWidth){
     c.globalAlpha=.44
     c.drawImage(image,(x0-dx+180)*image.width/360,(90-y0-dx*.5)*image.height/180,dx*image.width/180,dx*image.height/180,0,0,1000,500)
     c.globalAlpha=1
   }
   c.lineWidth=1;c.strokeStyle='#c4e3ec38';c.beginPath()
   for(let j=0;j<1000;j+=50){c.moveTo(j,0);c.lineTo(j,500);c.moveTo(0,j);c.lineTo(1000,j)}
   c.stroke()
   c.beginPath();for(const p of route)c.lineTo(...project(p))
   c.lineWidth=4;c.strokeStyle='#72ffe4';c.stroke()
   for(const p of route){
     const [x,y]=project(p);c.fillStyle='#fff';c.beginPath();c.arc(x,y,5,0,7);c.fill()
     if(p===origin||p===n.dest){c.font='bold 26px Arial';c.fillText(p.name,x+9,y-13)}
   }
   if(s){const [x,y]=project(s);c.save();c.translate(x,y);c.rotate((s.hdg-90)*Math.PI/180);c.fillStyle='#fdbc60';c.font='bold 35px Arial';c.fillText('✈',-14,11);c.restore()}
   return
 }
 let a=origin
 c.lineWidth=4;c.strokeStyle='#72ffe4'
 for(const b of n.points){
   const l=leg(a,b)
   c.beginPath();let prev=-1
   for(let j=0;j<=48;j++){
     const [x,y]=project(offset(a,l.bearing,l.distance*j/48))
     if(j&&Math.abs(prev-x)<500)c.lineTo(x,y);else c.moveTo(x,y)
     prev=x
   }
   c.stroke();a=b
 }
 for(const p of [origin,n.dest,...s?[s]:[]]){
   const [x,y]=project(p);c.fillStyle=p===s?'#ffcf75':'#fff';c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill()
   c.font='bold 24px Arial';c.fillText(p.name||'✈',x+9,y-10)
 }
}
export function routeMenu(s,show,button,start,close,choose,practice,i=s.nav?.i??0){
 const n=s.nav?.i===i?s.nav:plan(i),active=n===s.nav
 const acts={start:()=>start(i),fleet:()=>choose(i),practice:()=>practice(i),resume:close,lnav:()=>{s.lnav=!s.lnav;s.app=false;s.ap=s.at=s.lnav;close()}}
 const departures=hubs.map(([code,name])=>{
   const slot='hub'+code,first=services.findIndex(r=>r.from[0]===code)
   acts[slot]=()=>routeMenu(s,show,button,start,close,choose,practice,first)
   return button(slot,name,n.from[0]===code?'active':'')
 }).join('')
 const list=services.map(({from,row:[code,name]},j)=>{
   if(n.from!==from)return ''
   acts[j]=()=>routeMenu(s,show,button,start,close,choose,practice,j)
   return button(j,code.toUpperCase()+' '+name,i===j?'active':'')
 }).join('')
 const ok=suitable(i,s.idx)
 show('航線 · '+n.origin.name+' → '+n.dest.name,'<small>出發機場</small><div class="picker">'+departures+'</div><small>目的機場</small><div class="picker">'+list+'</div><canvas width="1000" height="500" id="routeMap"></canvas><b>'+s.model+'　→　'+n.row[3]+'</b><p>大圓航程 '+Math.round(n.total/1000).toLocaleString()+' km　·　預估 '+remaining(n)+'</p>'+
 (active?'<p>'+n.phase+'　'+n.points[n.next].name+'　'+heading(n.bearing)+'°　剩餘 '+Math.round(n.left/1852)+' NM<br>'+s.lat.toFixed(4)+'°, '+s.lon.toFixed(4)+'°　燃油 '+Math.round(s.fuel)+' kg</p>':ok?'<p>從 '+n.from[3]+' 自動起飛，依序經過航點並自動進場。按 N 查看航圖，按方向鍵接手。加速時會在進場前自動降速。</p>':'<p>這條航線超出本機型的遊戲航程，請更換長程客機。</p>')+
 '<div class="picker">'+(active?button('resume','繼續','active')+(s.ops&&s.ground?'':button('lnav',s.lnav?'解除導航':'恢復導航','')):ok?button('start','開始航程','active'):'')+button('practice','直接練習降落','')+button('fleet','選擇飛機','')+'</div><p>航點　'+n.points.map((p,k)=>k===n.next?'<b style="color:#66ffdb">'+p.name+'</b>':p.name).join(' › ')+'</p>',acts)
 plot(n,active?s:null)
}
export function navReadout(s,rate){
 const n=s.nav
 $('#navinfo').hidden=!n
 if(!n)return
 if(s.ops&&s.ops.phase!=='flight'){
   const o=s.ops
   $('#navinfo').innerHTML='<b>'+o.b.entries[0][2]+'　·　'+n.phase+'</b>　'+rate+'×<br>'+ (o.r.arrival?n.dest.name+'　'+o.b.stand:n.from[3])+'　·　'+(o.assist?'轉向輔助':'手動轉向')+'<br>燃油 '+Math.round(s.fuel)+' kg'
   return
 }
 $('#navinfo').innerHTML='<b>'+(s.lnav?'LNAV':'手動')+' · '+n.phase+'　'+n.dest.name+'</b>　'+rate+'×<br>'+n.points[n.next].name+'　'+heading(n.bearing)+'°　'+(n.dist/1852).toFixed(1)+' NM<br>剩餘 '+Math.ceil(n.left/1000)+' km　'+remaining(n,s.h)
}
