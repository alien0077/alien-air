// Game guidance referenced to the final leg of the in-sim taxi path.
export function parkingCue(s){
 const o=s.ops
 if(!o||!['inbound','park'].includes(o.phase))return
 const r=o.r
 if(o.phase==='park')return {code:'STOP',text:'已停妥　·　確認停車煞車',range:0}
 const left=r.total-r.at
 if(left>95)return
 const [x,z]=r.point(r.total),[a,b]=r.point(Math.max(0,r.total-24))
 const lateral=((s.x-x)*(b-z)+(s.z-z)*(x-a))/Math.max(1,Math.hypot(x-a,z-b))
 const turn=left<28&&Math.abs(lateral)>.9?(lateral>0?'LEFT':'RIGHT'):''
 const slow=s.v>Math.min(.26+left*.044,Math.sqrt(Math.max(.1,left*.54)*(s.wx?.grip??1)))+.15
 const code=slow?'SLOW':turn||'AHEAD'
 const meter=left.toFixed(left<10?1:0)+' m'
 const text=slow?'按 S 收油減速':turn&&!o.assist?(turn==='LEFT'?'向左修正':'向右修正'):o.assist?'輔助轉向與煞停中':'對正黃線，收油減速'
 return {code,text:'距機位 '+meter+'　·　'+text,range:left,meter}
}
export function displayBoard(group,tex,stand){
 const canvas=tex.image,c=canvas.getContext('2d')
 let stamp=''
 group.userData.docking=s=>{
   const cue=parkingCue(s)
   const label=cue?cue.code==='STOP'?'STOP':cue.code==='SLOW'?'SLOW':(cue.code==='LEFT'?'◀ ':cue.code==='RIGHT'?'▶ ':'')+cue.meter:'G A T E'
   if(label===stamp)return
   stamp=label
   c.fillStyle='#10181b';c.fillRect(0,0,canvas.width,canvas.height)
   c.fillStyle='#f7bf32';c.fillRect(6,6,500,85)
   c.font='bold 75px Arial';c.textAlign='center';c.fillStyle='#182329';c.fillText(stand,256,75)
   c.fillStyle=label==='STOP'?'#ff5646':cue?'#ffe76b':'#d3d6cc'
   c.font='bold 77px monospace';c.fillText(label,256,168)
   tex.needsUpdate=true
 }
}
