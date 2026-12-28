import {concourse} from './reflected-light.js'
import {terminalRoad} from './apron-detail.js'
import * as T from 'three'
import {batchBoxes} from './airside.js'
import {box} from './jet.js'

// Model T2's flared space frame in runway coordinates. Plan extents come
// from the central OSM building. Truss depths and bay spacing are inferred.
export function taoyuanHall(parent,row){
 const hall=new T.Group()
 hall.rotation.y=Math.PI/2-row[6]*Math.PI/180
 hall.position.y=row[7]
 parent.add(hall)
 const steel=new T.MeshLambertMaterial({color:0xb8c3c6})
 const edge=new T.MeshLambertMaterial({color:0x475863})
 const glass=new T.MeshPhongMaterial({color:0x335569,shininess:65})
 concourse(glass,true)
 const sheet=new T.MeshLambertMaterial({color:0xb2b5b2})
 const part=(m,x,y,z,w,h,d)=>box(hall,m,2250+x,y,692+z,w,h,d)
 function beam(m,x,y,z,X,Y,Z,w){
   const v=new T.Vector3(X-x,Y-y,Z-z)
   const b=part(m,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,v.length(),w)
   b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 }
 const pitch=Math.atan2(6,13)
 for(const side of [-1,1]){
   part(glass,side*80,22.8,0,.65,14.4,208).rotation.z=-side*pitch
   part(steel,side*83.4,29.6,0,1.5,1.3,212)
   part(edge,side*81.5,25.4,0,.58,.72,210)
   for(let i=-104;i<104;i+=8){
     for(const a of [-1,1])beam(steel,side*77.6,16,i+4-a*4,side*83.6,29,i+4+a*4,.24)
     beam(edge,side*77.8,16,i,side*84,29,i,.34)
   }
   for(let i=-93;i<100;i+=31){
     beam(steel,side*87,0,i,side*80,15.9,i,.95)
     beam(steel,side*87,0,i,side*96,13,i,.84)
   }
   part(sheet,side*86,13.5,0,23,.94,196)
   for(let i=-96;i<=96;i+=8)part(edge,side*86,12.9,i,23,.4,.39)
   // Raised links from the main halls to the parallel gate galleries.
   for(const x of [-47,47]){
     part(glass,x,8.6,side*123,17,7,47)
     part(sheet,x,12.35,side*123,18,.7,48)
     for(let d=106;d<146;d+=4)part(steel,x,8.5,side*d,17.4,7.4,.28)
     for(const d of [112,134])part(edge,x,2.7,side*d,3,5.4,3)
   }
   part(glass,0,22.4,side*104,155,13.2,.55)
   for(let i=-76;i<76;i+=8)
     for(const a of [-1,1])beam(steel,i+4-a*4,16,side*104.5,i+4+a*4,29,side*104.5,.27)
 }
 part(sheet,0,29.7,0,168,1.22,212)
 for(let i=-79;i<81;i+=5)part(steel,i,30.45,0,.27,.44,211)
 for(const x of [-54,0,54]){
   part(edge,x,30.9,0,13,1.4,182)
   for(const side of [-1,1]){
     part(glass,x+side*3,32.1,0,6.6,.41,182).rotation.z=-side*.24
     for(let z=-90;z<=90;z+=6)part(steel,x+side*3,32.4,z,6.7,.37,.26).rotation.z=-side*.24
   }
 }
 terminalRoad(part,hall)
 batchBoxes(hall)
 hall.userData.building=true
}
