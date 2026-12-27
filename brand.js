// Original outlines in a shared coordinate system for the HUD, print and paint.
export const airline='Alien Air'
export const wing='M2 54 35 9Q38 5 43 5H53L20 50Q17 54 12 54ZM26 54 49 23 65 54H51L47 43 39 54Z'
export const star='M63 0Q63 11 74 12Q62 14 59 25Q59 14 48 13Q60 11 63 0Z'
const cap='M0 50 16 7Q18 2 24 2H30L48 50H36L32.5 40H15L11.5 50ZM18 31H29.5L24 14Z'
const dot='M0 15H10V50H0ZM0 7Q0 1 6 1H11V5Q11 11 5 11H0Z'
const letters=[
 [0,cap],
 [51,'M0 2H10V50H0Z'],
 [68,dot],
 [83,'M35 35H10C11 44 22 45 28 39L34 45C25 55 0 54 0 33C0 8 37 7 35 35ZM10 29H25.5C25 19 11 19 10 29Z'],
 [123,'M0 50V15H10V19C18 10 34 13 34 28V50H24V31C24 20 10 21 10 32V50Z'],
 [171,cap],[222,dot],[239,'M0 50V15H10V21Q14 13 24 14V24C14 23 10 28 10 36V50Z']
]
const palettes={light:['#f9fcff','#71f6dc'],dark:['#102e48','#007c81']}
export function identity(tone='light'){
 const [ink,accent]=palettes[tone]
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 354 58" role="img" aria-label="'+airline+'"><title>'+airline+'</title><path fill="'+accent+'" d="'+wing+'"/><path fill="'+ink+'" d="'+star+'"/><g transform="translate(90 2) skewX(-10)" fill-rule="evenodd">'+letters.map(([x,d])=>'<path fill="'+(x>=171?accent:ink)+'" transform="translate('+x+')" d="'+d+'"/>').join('')+'</g></svg>'
}
export function paintName(ctx,x,y,width,height,tone='dark'){
 ctx.save()
 ctx.translate(x,y);ctx.scale(width/264,height/52);ctx.transform(1,0,-.1763,1,9,0)
 for(const [left,d] of letters){
   ctx.save();ctx.translate(left,0)
   ctx.fillStyle=palettes[tone][left>=171?1:0]
   ctx.fill(new Path2D(d),'evenodd')
   ctx.restore()
 }
 ctx.restore()
}
export function paintFin(ctx){
 ctx.fillStyle='#103450';ctx.fillRect(0,0,512,512)
 ctx.fillStyle='#0c6578'
 ctx.beginPath();ctx.moveTo(0,512);ctx.bezierCurveTo(174,468,367,449,512,277);ctx.lineTo(512,512);ctx.fill()
 ctx.save();ctx.translate(23,77);ctx.scale(6.36,6.36)
 ctx.fillStyle='#69f4d5';ctx.fill(new Path2D(wing))
 ctx.fillStyle='#ffffff';ctx.fill(new Path2D(star));ctx.restore()
}
