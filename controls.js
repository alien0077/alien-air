// Approximate travel times in seconds. Commands and achieved positions are distinct.
export const profiles=[
 ['A350',32,12,11,10,3.2],['A321',26,9,10,13,3.9],['A350',34,12,11,9,3],
 ['737',30,9,10,13,4],['737',28,9,10,14,4.1],['787',31,11,11,11,3.4],['777X',37,14,13,9,2.9],
 ['747',39,15,14,9,2.8],['380',41,16,15,8,2.7]
]
export function approach(a,b,d){return a+Math.sign(b-a)*Math.min(Math.abs(b-a),d)}
export function actuate(s,dt){
 const [,time,up,down]=profiles[s.idx]
 s.flapPos=approach(s.flapPos,s.flap,dt*3/time)
 s.gearPos=approach(s.gearPos,+s.gear,dt/(s.gear?down:up))
 s.spoilPos=approach(s.spoilPos,+s.spoiler,dt/1.4)
}
export function steer(s,u,dt){
 const [, , , ,r,p]=profiles[s.idx]
 for(const k of ['pitch','roll','yaw']){
   const val=u[k]||0
   s.stick[k]=approach(s.stick[k],val,dt/(val?.85:.46))
 }
 const gain=s.sensitivity
 return {pitch:s.stick.pitch*p*gain,roll:s.stick.roll*r*gain,yaw:s.stick.yaw*gain}
}
export const flapStatus=s=>Math.abs(s.flapPos-s.flap)<.001?String(s.flap):s.flapPos.toFixed(1)+'→'+s.flap
export const gearStatus=s=>s.gearPos===1?'DN':s.gearPos===0?'UP':(s.gear?'↓':'↑')+Math.round(s.gearPos*100)+'%'
