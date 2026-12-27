import extra from './assets/tour-ports.json' with {type:'json'}
import sites from './assets/tour-sites.json' with {type:'json'}
import original from './places.json' with {type:'json'}
import {hubs,airports,leg,offset,plan} from './navigation.js'
import {diff,FT,D,R} from './physics.js'
export const ports=[hubs[0],...airports,...extra]
export const top=['atl','dxb','hnd','dfw','pvg','ord','lhr','ist','can','den']
export const destinations=[...sites,...original.filter(p=>p[0]!=='tpe')]
export const airportByKey=k=>ports.find(row=>row[0]===k)
export function charter(a,b){
 const from=airportByKey(a),row=airportByKey(b)
 if(!from||!row||a===b)throw Error('請選不同機場')
 return plan(-1,{from,row})
}
// Preset air starts with an offset flyby. The ground track stays clear of
// the focal structure; the AP follows a geodesic and the flight model flies it.
export function flyby(s,row){
 const [key,city,,,lat,lon,axis]=row
 const focus={lat,lon},side=key==='giza'?139:key==='opera'?267:axis+90
 const near=offset(focus,side,key==='giza'?240:key==='opera'?376:620)
 const bearing=key==='giza'?142:key==='opera'?320:axis
 const start=offset(near,bearing+180,4100),exit=offset(near,bearing,3800)
 const point={...near,name:'景點',left:3800},dest={...exit,name:city,left:0}
 s.x=diff(start.lon-lon)*D*R*Math.cos(lat*D);s.z=(lat-start.lat)*D*R
 s.lat=start.lat;s.lon=start.lon;s.hdg=leg(s,point).bearing
 s.nav={i:-2,tour:key,from:row,row,origin:start,dest,points:[point,dest],next:0,phase:'飛越',dist:4100,left:7900,total:7900,bearing:s.hdg,cruise:Math.round(s.h*FT)}
 s.course=s.hdg;s.bank=0;s.at=s.ap=s.lnav=true
 s.speed=210;s.alt=s.nav.cruise
}
export function guideTour(s){
 const n=s.nav
 let point=n.points[n.next],to=leg(s,point)
 if(n.next===0&&to.distance<380){n.next=1;point=n.dest;to=leg(s,point);n.phase='飛離'}
 if(n.next===1&&to.distance<260){s.end='觀光航線完成';return}
 n.dist=to.distance;n.bearing=to.bearing;n.left=n.dist+point.left
 if(s.lnav){s.course=n.bearing;s.ap=s.at=true;s.alt=n.cruise;s.speed=210}
}
