// Visual layout estimates in fractional fuselage stations. Cabin layouts vary by operator.
// Fan dimensions in inches. Engine choices and reference sources in preview/資料與驗證.md.
const shapes=[
 // fan blades, diameter, nose, aft taper, main doors, upper doors, window pitch (m)
 [22,118,.092,.765,[.136,.318,.614,.819],[],.797],
 [18,78,.095,.784,[.131,.477,.519,.689,.821],[],.743],
 [22,118,.092,.765,[.136,.318,.614,.819],[],.876],
 [18,69,.098,.787,[.145,.445,.486,.644,.815],[],.731],
 [18,69,.106,.771,[.156,.461,.512,.801],[],.739],
 [18,111.1,.095,.758,[.133,.309,.648,.818],[],.825],
 [16,134,.090,.768,[.13,.286,.472,.674,.829],[],.787],
 [38,93,.119,.748,[.133,.277,.463,.637,.809],[.212],.776],
 [24,116,.097,.759,[.113,.259,.436,.628,.811],[.275,.53,.744],.783]
]
export const exterior=shapes.map(([count,diameter,nose,taper,doors,upper,pitch])=>({
 count,diameter,nose,taper,doors,upper,pitch,
 fan:count===18?'bypass':'fan'+count,radius:diameter*.0254/(2*.787)
}))
export function cabin(ctx,s,side){
 const d=exterior[s.idx],len=s.length,w=s.width
 const xScale=4096/len,yScale=1024/(Math.PI*w)
 const narrow=w<4
 function row(y,doors,last,scale){
   const pos=doors.map(x=>4096*x)
   const ww=xScale*(s.idx===5?.305:.255),hh=yScale*(s.idx===5?.466:.376)*scale
   const glass=ctx.createLinearGradient(0,y-hh*.5,0,y+hh*.5)
   glass.addColorStop(0,'#485563');glass.addColorStop(.32,'#132434');glass.addColorStop(1,'#293647')
   for(let x=4096*(y<200?.11:d.doors[0])+d.pitch*xScale;x<last*4096;x+=xScale*d.pitch){
     if(pos.some(a=>Math.abs(x-a)<xScale*.83))continue
     ctx.beginPath();ctx.roundRect(x-ww/2,y-hh/2,ww,hh,ww*.43)
     ctx.strokeStyle='#657782';ctx.lineWidth=3;ctx.stroke()
     ctx.fillStyle=glass;ctx.fill()
     ctx.fillStyle='#c7d4dd77';ctx.fillRect(x-ww*.32,y-hh*.33,ww*.64,2)
   }
   for(const [i,x] of pos.entries()){
     const hatch=narrow&&i>0&&i<3
     const dw=xScale*(hatch?.64:narrow?.84:1.06),dh=yScale*(hatch?1.17:2.02)*scale
     ctx.save();ctx.translate(x,y);ctx.scale(side,1)
     ctx.beginPath();ctx.roundRect(-dw/2,-dh*.37,dw,dh,dw*.14)
     ctx.lineWidth=2.3;ctx.strokeStyle='#4b5964';ctx.stroke()
     ctx.beginPath();ctx.roundRect(-dw/2+3,-dh*.37+3,dw-6,dh-6,dw*.11)
     ctx.lineWidth=1;ctx.strokeStyle='#fafafa';ctx.stroke()
     ctx.fillStyle='#94392c';ctx.fillRect(-dw*.25,-dh*.28,dw*.5,3)
     ctx.fillStyle='#1a2834';ctx.beginPath();ctx.roundRect(-ww*.36,-hh*.33,ww*.72,hh*.66,ww*.22);ctx.fill()
     ctx.fillStyle='#6a7885';ctx.fillRect(dw*.06,dh*.27,dw*.31,4)
     for(const t of [-.19,.39])ctx.fillRect(-dw*.56,t*dh,dw*.14,dh*.09)
     ctx.restore()
   }
 }
 row(239,d.doors,d.doors.at(-1),s.idx===8?.89:1)
 if(d.upper.length)row(151,d.upper,s.idx===7?.295:.772,.69)
}
