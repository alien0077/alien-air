// All dimensions in metres, masses in kg, speeds in knots. See preview/資料與驗證.md.
// Speed anchors are for this simulator, not operational procedures.
const rows=[
 // type, MTOW, reference mass, Vapp, basis, Mach, cd0, k, CL per degree, flap lift, spool, fuel kg/kNs, engine, spanwise engine position, wheel track, wheelbase
 ['A35K',324000,236000,147,'機型',.85,.0160,.037,.096,.254,2.65,.0135,'Trent XWB-97',.346,10.73,32.48],
 ['A21N',101500,77800,142,'系列',.78,.0170,.038,.091,.248,2.2,.0142,'LEAP-1A',.318,7.59,16.91],
 ['A35K ULR',324000,236000,147,'系列',.85,.0162,.037,.096,.254,2.65,.0135,'Trent XWB-97',.346,10.73,32.48],
 ['B3XM',89760,75000,155,'概略',.79,.0171,.039,.092,.249,2.05,.0144,'LEAP-1B',.318,5.72,17.33],
 ['B37M',80280,66000,137,'估算',.79,.0174,.039,.091,.244,2.07,.0144,'LEAP-1B',.318,5.72,12.58],
 ['B78X',260360,201849,151,'估算',.85,.0161,.037,.095,.258,2.56,.0134,'GEnx-1B',.345,9.8,25.83],
 ['B779',351530,266259,150,'估算',.84,.0163,.037,.096,.257,2.8,.0132,'GE9X',.349,10.97,31.1],
 ['B744',396890,295740,157,'機型',.855,.0180,.040,.091,.256,2.45,.0154,'CF6-80C2',.313,11,25.6],
 ['A388',575000,395000,138,'機型',.85,.0175,.039,.094,.268,2.9,.0145,'Trent 900',.319,14.34,31.88]
]
export const performanceData=rows.map(([code,mtow,refMass,vat,basis,mach,cd0,k,slope,flap,spool,sfc,engine,station,track,base])=>({code,mtow,refMass,vat,basis,mach,cd0,k,slope,flap,spool,sfc,engine,station,track,base}))
export function approachSpeed(index,mass){
 const p=performanceData[index]
 return Math.round(p.vat*Math.sqrt(mass/p.refMass))
}
export function airData(h,wx){
 const temp0=(wx?.temp??15)+273.15
 const t=temp0-.0065*Math.min(h,11000)
 const p=(wx?.qnh??1013.25)*100*(t/temp0)**5.25588*Math.exp(-Math.max(0,h-11000)*9.80665/(287.05287*t))
 return {temp:t,pressure:p,rho:p/(287.05287*t),sound:Math.sqrt(1.4*287.05287*t)}
}
export function envelope(s){
 const p=performanceData[s.idx],a=airData(s.h,s.wx)
 return {mach:s.v/a.sound,tas:s.v*1.94384,sat:a.temp-273.15,vapp:approachSpeed(s.idx,s.m),limit:p.mtow}
}

export function gearStations(s){
 const {track,base,station}=performanceData[s.idx]
 const main=s.idx===7?.032:s.idx===8?.046:.052
 return {main,track,nose:main-base/s.length,engines:s.idx>=7?[station,.635]:[station]}
}
