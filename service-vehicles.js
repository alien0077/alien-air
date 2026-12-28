import * as T from 'three'
import {finish} from './finish.js'
import {box,mesh} from './jet.js'
import {batchBoxes} from './airside.js'
const paint=(color,metalness=.16)=>finish(new T.MeshStandardMaterial({color,metalness,roughness:.47}),color===0x233e4d?'vehicleGlass':metalness>.4?'steel':'fleet')
const steel=paint(0x8b959b,.49),silver=paint(0xb6bdbd,.41),edge=paint(0x414d54)
const tyre=paint(0x19212a,0),yellow=paint(0xf4b529),red=paint(0xbe3426),cream=paint(0xd9ded9)
const blue=paint(0x154765),glass=paint(0x233e4d,.35)
function kit(parent){
 const g=new T.Group();parent.add(g)
 return g
}
function stripe(g,x,y,z,width,n){
 box(g,tyre,x,y,z,width,.15,.037)
 for(let i=0;i<n;i++)box(g,yellow,x-width*.5+width*(i+.5)/n,y,z+Math.sign(z)*.023,width/n*.44,.167,.021).rotation.z=-.54
}
export function chassis(g,l,kind){
 const tug=kind==='tug',x=l*.5,body=kit(g)
 for(const side of [-1,1]){
   const z=side*1.187
   const n=Math.floor(l/.53)
   for(let i=0;i<n;i++)box(body,cream,(i+.5)*l/n-x,.966,z,.247,.059,.024)
   for(const u of [-.34*l,.34*l]){
     for(const j of [-1,1]){
       box(body,edge,u+j*.57,.922,z,.33,.09,.231).rotation.z=-j*.62
       box(body,steel,u+j*.57,.958,z,.34,.035,.27).rotation.z=-j*.62
     }
   }
   for(let j=-1;j<=1;j++){
     box(body,silver,j*.49,.674,z,.453,.381,.07)
     box(body,edge,j*.49,.79,z+side*.036,.17,.045,.03)
     for(const k of [-1,1])box(body,tyre,j*.49+.163*k,.561,z+.047*side,.052,.033,.032)
   }
   box(body,tyre,-x-.071,.788,.824*side,.08,.307,.663)
   for(let j=0;j<3;j++)box(body,[red,cream,yellow][j],-x-.121,.82,side*(.606+j*.21),.047,.178,.179)
   if(kind==='flat')continue
   if(!tug){
     // Recessed door glazing, seals, sill and two slim hinges on the cab shell.
     const sideZ=side*1.145
     box(body,glass,x-.773,2.026,sideZ,1.188,.723,.009)
     box(body,glass,x-1.673,2.026,sideZ,.393,.723,.009)
     box(body,tyre,x-.786,1.646,sideZ*1.008,1.247,.047,.034)
     box(body,tyre,x-.261,2.017,sideZ*1.006,.026,.794,.018)
     box(body,edge,x-.165,1.345,sideZ*1.009,.013,.576,.015)
     for(const h of [1.23,1.51])box(body,steel,x-.162,h,sideZ*1.015,.049,.081,.031)
     for(let i=0;i<6;i++)box(body,edge,x-1.808,1.155+i*.039,sideZ*1.022,.228,.016,.027)
     box(body,steel,x-1.39,1.17,z,.019,.597,.029)
     for(let j=0;j<3;j++)box(body,edge,x-1.803,.49+j*.15,z,.48,.057,.21)
     for(let j=0;j<5;j++)box(body,silver,x-1.98+j*.091,.825,z,.034,.044,.24)
     box(body,tyre,x-.82,1.45,z,.232,.041,.043)
     for(let j=0;j<2;j++)box(body,edge,x+.077,1.935,side*(.33+j*.187),.032,.021,.813).rotation.x=.21*side
   }
 }
 if(kind==='truck'){
   box(body,glass,x+.002,2.039,0,.007,.727,1.87)
   box(body,tyre,x+.022,2.027,0,.038,.785,.033)
   box(body,steel,x+.045,2.453,0,.145,.027,2.19)
   for(const j of [-1,1]){
     box(body,edge,x+.108,1.065,.887*j,.029,.261,.396)
     for(let i=0;i<5;i++)box(body,cream,x+.129,1.059,j*(.753+i*.069),.02,.161,.058)
     box(body,yellow,x+.134,1.259,.969*j,.025,.052,.175)
   }
 }
 if(tug){
   box(body,blue,0,.48,0,l+.15,.47,2.38)
   box(body,cream,-.75,1.085,0,l-1.47,.64,2.43)
   box(body,yellow,-.75,1.428,0,l-1.45,.099,2.45)
   for(const j of [-1,1]){
     const z=j*1.229
     stripe(body,-.71,1.225,z,3.5,12)
     for(const k of [-1,0,1]){
       box(body,edge,-.66+k*1.08,1.494,j*.678,.9,.036,.676)
       for(let i=0;i<7;i++)box(body,steel,-1+k*1.08+i*.11,1.519,j*.678,.038,.04,.676)
     }
     box(body,edge,-.45,1.076,z,.86,.25,.05)
     for(let i=0;i<7;i++)box(body,silver,-.774+i*.108,1.076,z*1.03,.045,.201,.039)
     box(body,cream,x-.72,1.428,j*1.075,.081,.976,.087)
     box(body,glass,x-.67,1.5,j*1.13,1.163,.647,.059)
     box(body,tyre,x-.13,1.71,j*1.303,.102,.246,.138)
   }
   box(body,glass,x-.654,1.513,0,1.26,.71,2.15)
   box(body,cream,x-.69,1.9,0,1.45,.119,2.343)
   for(const i of [-1,0,1])box(body,cream,x,1.51,i*1.083,.078,.7,.082)
   box(body,edge,x+.05,.71,0,.2,.224,2.46)
   for(const j of [-1,1]){
     box(body,cream,x+.065,1,j*.84,.1,.18,.433)
     mesh(body,new T.CylinderGeometry(.085,.109,.155,14),yellow,x-1.1,2.04,.81*j)
   }
 }else if(kind==='flat'){
   for(const j of [-1,1])stripe(body,0,1.095,j*1.199,l-.17,Math.round(l*3))
 }
 batchBoxes(body)
}
export function supportEquipment(catering,bin,gas,cart,belt,tug){
 const lift=kit(bin),frame=kit(catering),tank=kit(gas),tow=kit(tug),cage=kit(cart),loader=kit(belt)
 const feet=[]
 for(const side of [-1,1]){
   for(const x of [-4.03,1.93]){
     const foot=kit(catering)
     foot.position.set(x,0,side*1.41)
     box(foot,edge,0,.112,0,.46,.109,.42)
     mesh(foot,new T.CylinderGeometry(.077,.089,.72,12),steel,0,.47,0)
     box(frame,yellow,x,.855,side*1.294,.23,.32,.68)
     feet.push(foot)
   }
   for(const y of [.21,2.72])box(lift,silver,-1,y,side*1.275,6.69,.106,.091)
   for(const x of [-4.27,2.25]){
     box(lift,edge,x,1.49,side*1.276,.105,2.61,.074)
     for(let j=0;j<5;j++)box(lift,silver,x,.4+j*.53,side*1.322,.117,.14,.037)
   }
   stripe(lift,-.98,.12,side*1.266,6.59,25)
   box(lift,steel,2.328,1.43,side*.61,.079,2.31,1.18)
   box(lift,cream,2.381,1.43,side*.61,.056,2.25,1.14)
   box(lift,edge,2.428,1.43,side*.13,.067,2.21,.058)
   for(const y of [.43,1.51,2.34])box(lift,steel,2.433,y,side*.981,.08,.096,.253)
   box(lift,tyre,2.474,1.32,side*.21,.064,.07,.269)
   for(const x of [-2.42,0,2.42])box(cage,steel,x,2.059,side*1.123,.075,1.69,.075)
   for(let j=0;j<4;j++)box(cage,steel,j*1.3-1.95,2.883,side*1.107,1.22,.07,.11)
   for(let i=0;i<3;i++)box(loader,edge,-1.96+i*1.96,1.148,side*.91,.061,.211,.38)
   for(const j of [-1,1])box(tank,edge,-2.45+j,.86,side*1.245,.82,.426,.19)
   stripe(tank,-1.23,1.268,side*1.104,6.87,23)
   box(tow,steel,-4,.53,side*.31,.27,.13,.619)
   mesh(tow,new T.CylinderGeometry(.291,.291,.142,20),tyre,-4,.346,.5*side).rotation.x=Math.PI/2
   mesh(tow,new T.CylinderGeometry(.151,.151,.158,16),steel,-4,.346,.5*side).rotation.x=Math.PI/2
 }
 box(cage,silver,0,2.965,0,5.17,.11,2.44)
 for(let i=0;i<6;i++)box(cage,edge,2.56,1.28+i*.269,0,.056,.057,2.214)
 box(frame,edge,.86,1.183,1.301,.619,.433,.206)
 for(let i=0;i<4;i++)box(frame,[red,yellow,cream,blue][i],.67+i*.134,1.2,1.423,.078,.076,.05)
 box(tank,edge,-3.76,1.63,1.159,1.67,.991,.337)
 box(tank,steel,-3.76,1.63,1.341,1.524,.851,.036)
 for(let j=0;j<3;j++){
   const x=-4.25+.49*j
   for(const [r,z,m] of [[.166,1.386,tyre],[.127,1.423,cream]])
     mesh(tank,new T.CylinderGeometry(r,r,.073,18),m,x,1.855,z).rotation.x=Math.PI/2
   box(tank,tyre,x,1.89,1.466,.018,.134,.022).rotation.z=j*.9-.7
   mesh(tank,new T.TorusGeometry(.091,.023,7,15),red,x,1.418,1.472)
   box(tank,red,x,1.418,1.474,.169,.026,.023)
 }
 for(const part of [lift,frame,tank,tow,cage,loader])batchBoxes(part)
 return (lift,pin)=>{for(const foot of feet)foot.position.y=.36*(1-Math.min(1,lift*8));tow.visible=!pin}
}
