// Original game panel, four forward display openings and a lower centre display.
export function widePanel(){
 const c=document.createElement('canvas')
 c.width=2400;c.height=900
 const g=c.getContext('2d');g.scale(5,5)
 function plate(x,y,w,h,colors,r=2){
   const fill=g.createLinearGradient(x,y,x,y+h)
   colors.forEach((s,i)=>fill.addColorStop(i/(colors.length-1),s))
   g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
   g.lineWidth=.44;g.strokeStyle='#191816';g.stroke()
 }
 const edge=['#878989','#35383a','#25292a','#151413']
 const bezel=['#1a1a1a','#46494b','#343330','#1c1a19']
 const deck=['#a59b88','#675e50','#4e493f','#3d3832']
 plate(-4,3,488,178,deck)
 plate(0,1,480,25,['#121516','#414344','#191e23','#131618'],5)
 plate(11,6,458,16,bezel)
 const screw=(x,y,s=1)=>{
   g.beginPath();g.arc(x,y,s,0,Math.PI*2);g.fillStyle='#15171a';g.fill()
   g.fillStyle='#858583';g.fillRect(x-.6*s,y-.14*s,1.2*s,.28*s)
 }
 function knob(x,y,r){
   g.beginPath();g.arc(x,y+1,r+1,0,2*Math.PI);g.fillStyle='#0e1113';g.fill()
   const light=g.createRadialGradient(x-r*.4,y-r*.5,.2,x,y,r)
   light.addColorStop(0,'#ebe7d8');light.addColorStop(.84,'#8b877c');light.addColorStop(1,'#484742')
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=light;g.fill()
   g.fillStyle='#1b1919';g.fillRect(x-.48,y-r,.96,r)
 }
 function text(str,x,y,sz=3,col='#f9e9ca'){
   g.textAlign='center';g.font='bold '+sz+'px Arial';g.fillStyle=col;g.fillText(str,x,y)
 }
 for(const j of [-1,1]){
   const pos=x=>240+j*x
   for(let n=0;n<2;n++){
     const x=pos(79+n*102)-49
     plate(x,28,98,85,bezel)
     plate(x+2,30,94,81,edge)
     for(const a of [x+2,x+96])for(const y of [30,111])screw(a,y,.75)
     for(let k=0;k<4;k++)plate(x+24+k*13,108,10,3,bezel,.4)
   }
   for(let k=0;k<4;k++){
     const x=pos(143+k*23)
     plate(x-10,7,21,14,edge,.9)
     text(['EFIS','MINS','BARO','DISPLAY'][k],x,11,2.45)
     knob(x,16,3)
     for(let l of [-1,1])screw(x+l*8,9,.68)
   }
   plate(pos(155)-69,116,138,56,deck)
   for(let n=0;n<9;n++)plate(pos(102+12*n)-4,124,8,6,bezel,.8)
   plate(pos(142)-21,117,42,4,edge)
   text('B777-9',pos(142),120,2.9)
 }
 plate(215,28,50,83,deck)
 plate(224,32,32,31,edge)
 plate(227,35,26,24,['#141a21','#0b1012'])
 plate(226,65,28,42,bezel)
 plate(237,72,5,29,['#101010','#070707'])
 text('GEAR',240,70,3)
 text('UP',249,77);text('DN',249,98)
 for(const y of [75,82,89]){g.fillStyle='#68d88a';g.fillRect(229,y,4,2)}
 plate(182,111,116,69,edge)
 return c.toDataURL('image/png')
}
