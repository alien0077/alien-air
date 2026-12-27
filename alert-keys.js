// Acknowledgement clears the latched annunciator only, never inhibits aural alerts.
export function setAlert(s,alarm){
 const type=['gear','bump','disconnect','sink'].includes(alarm)?'caution':
    ['impact','pull','stall','config','speed'].includes(alarm)?'warning':null
 if(type&&alarm!==s.lastAlert){
   s.latches??={}
   s.latches[type]=alarm
 }
 s.lastAlert=alarm
}
export function annunciators(s,add){
 s.latches={}
 const lenses=[]
 for(const side of [-1,1])for(const caution of [false,true]){
   const k=caution?'caution':'warning'
   const name=caution?'CAUT':'WARN'
   const b=add(k+side,240+166*side+(caution?8.5:-8.5),18,15,
     (caution?'主注意燈':'主警告燈')+' · 點亮時按一下確認，熄滅時按一下測試燈號',()=>{
       if(s.latches[k])delete s.latches[k]
       else s.lampTest=performance.now()+1400
     })
   b.textContent=name;b.className='lens '+k;lenses.push([b,k])
 }
 s.updateAlerts=()=>{
   for(const [b,k] of lenses){
     const on=!!s.latches[k]||s.lampTest>performance.now()
     b.classList.toggle('on',on)
     b.setAttribute('aria-pressed',String(on))
   }
 }
}
