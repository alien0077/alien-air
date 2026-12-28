"""Giza. Original metre-scale reconstruction from photographic profiles, not a scan.
Portrait reference and UV source: turizm-art, Head of the Great Sphinx - 2010
(1620), CC BY 3.0. See assets/credits.md. X lateral, Y up, +Z east."""
from pathlib import Path
import sys,random
sys.path.insert(0,str(Path(__file__).parent))
from meshkit import *
from sphinx_face import erosion, ear_detail
from math import exp,copysign
rng=random.Random(451)
begin('gizaRoyal',(0,0,0))
def power(t,k):return copysign(abs(t)**k,t)
def gauss(v,w):return exp(-(v/w)**2)
def clamp(v):return max(0,min(1,v))
def chip(x,y,z):
 return .045*sin(4*x+3*z+1.3*y)*cos(3.4*z+y)+.023*cos(8*x+7*y+sin(z*7))+.014*sin(9*z+8*x+13*y)
def loft(name,col,rows,n=64,expo=.63,fx=None,steps=2):
 vs=[];fs=[]
 for j in range((len(rows)-1)*steps+1):
  k=min(j//steps,len(rows)-2);t=j/steps-k
  y,w,front,back,cx=[a+(b-a)*t for a,b in zip(rows[k],rows[k+1])]
  for i in range(n):
   a=2*pi*i/n
   if name=='Pharaoh portrait': a-=.72*sin(a)
   x=cx+w*power(sin(a),expo);z=(front+back+(front-back)*power(cos(a),expo))*.5
   vs.append(fx(x,y,z,a) if fx else (x,y,z))
   if j:
    p=n*j+i;q=n*j+(i+1)%n
    fs.append((p-n,q-n,q,p))
 fs+=[tuple(range(n-1,-1,-1)),tuple(range(len(vs)-n,len(vs)))]
 part(name,col,vs,fs)
def beds(x,y,z,a):
 crest=clamp((y-2.7)*.55)
 q=y+.08*sin(x*1.4+z*.2)+.09*cos(z*.81+x*.54)
 d=chip(x,y,z)*(1.15+crest*2.3)+(.073*sin(q*4+z*.12)+.061*cos(y*2.5+x*.31))*crest
 d+=crest*(.14*sin(.94*z+1.3*x)*cos(y*.85)+.09*sin(y*7.5+3*x-z))
 d+=clamp((z-13)*.47)*(.62*gauss(x,1.25)-.25*gauss(abs(x)-3.1,.74))*crest
 return x+d*sin(a),y+.096*sin(x*.55+z*.46)+.09*crest*cos(z*1.3-x*.87),z+d*cos(a)
loft('Cut limestone and chest','d8b386',[
 (-1,8.6,17,-35,0),(2,8.5,17,-35,0),(3.1,8.4,16.5,-34,0),(4,8.1,16.1,-34,0),
 (4.5,8,16.1,-33.7,0),(5,7.5,15.6,-33,0),(6.1,7.5,15.4,-31,0),(6.8,7,15,-30,0),
 (7.4,6.3,14.5,-27,0),(7.9,5.9,14.2,-25,0),(8.3,5.3,14,-22,0),(8.7,5.2,13.85,-6,0),
 (9,5.4,14,1,0),(9.4,5.15,13.8,4,0),(10.4,4.75,13.3,5,0),(10.7,4.55,12.9,5,0),
 (11.3,4.38,12.6,5,0),(12.2,4,12.4,5,0),(13.1,4.2,12.6,5,0),(14,4.1,12.8,5,0)],135,.49,beds,5)
for d in [-1,1]:
 loft('Hind leg','d7b988',[(-.8,3.5,-10,-35.5,d*6.4),(1.6,3.45,-11,-35.3,d*6.5),(2.8,3.1,-13,-34.9,d*6.6),(4.6,2.5,-17,-33,d*6.9),(5.6,1.9,-20,-31,d*6.5),(6,.8,-23,-28,d*6.35)],44,.68,beds,3)
 loft('Restored paw','e1c598',[(-.5,2.8,37,-2,d*5.3),(1,2.82,37.1,-1,d*5.3),(1.8,2.7,36.8,1,d*5.3),(2.3,2.6,35.8,1,d*5.3),(2.9,2.58,33,2,d*5.3),(3.18,2.42,29,3,d*5.3),(3.32,2.32,18,5,d*5.3),(4,2.2,16.9,6,d*5.3),(5,1.6,15,7,d*5),(6,.9,13.5,8,d*5)],64,.33,beds,3)
 for j in range(4):
  loft('Weathered toe','d9bd91',[(-.4,.714,37.9,33,d*(3.23+1.38*j)),(.9,.7,38,33,d*(3.23+1.38*j)),(1.7,.6,37.7,33,d*(3.23+1.38*j)),(2.2,.44,37.1,33,d*(3.23+1.38*j))],20,.67,beds,2)
 # Broad horizontal restoration courses, broken vertical joints
 for row in range(5):
  z=-27+row%2
  while z<12.6:
   l=rng.uniform(1.35,2.6)
   block('Facing',rng.choice(['d9bf99','dac3a4','dfc5a3','cfb695']),d*(8.71-.11*row+rng.uniform(-.045,.045)),.3+row*.61,z+l*.5,.67,.59,l-.024,0)
   z+=l
loft('Granite Dream Stela','945d48',[(-.2,1.28,19.6,19,0),(3.14,1.28,19.6,19,0),(3.54,1.16,19.6,19,0),(3.92,.78,19.6,19,0),(4.12,.14,19.6,19,0)],32,.15)
for j in range(12):block('Stele registers','794b36',0,.5+j*.198,19.6,2.28,.031,.012,0)
# The flared headdress terminates behind the ears, with a shelf below the pleats.
def veil(x,y,z,a):
 pleat=clamp((abs(x)-2.55)*1.8)*clamp((y-12.85)*4)
 f=chip(x,y,z)+pleat*.076*sin(y*16-1.5*abs(x)+.32*sin(y*6))
 return x+f*sin(a),y+chip(x,y,z)*.5,z+f*cos(a)-.19*abs(x)
loft('Nemes','dbb888',[(9.6,5.1,11,4.4,0),(10.7,5.35,11.5,4.65,0),(12.45,5.42,11.7,4.8,0),(12.72,6.14,11.85,4.7,0),(13.2,6.36,11.9,4.6,0),(13.55,6.33,11.92,4.7,0),(14.4,5.98,11.95,4.85,0),(15.6,5.33,12,5.05,0),(16.9,4.53,12,5.65,0),(18.3,3.57,12.45,6.42,0),(19.3,2.84,13.41,7.2,0),(19.86,2.36,13.57,8.7,0),(20.1,1.34,13.34,10,0)],76,.48,veil,10)
def portrait(x,y,z,a):
 u=abs(x);f=clamp(cos(a)*2)
 def g(px,py,dx,dy):return gauss(u-px,dx)*gauss(y-py,dy)
 lid=16.97-.13*((u-1.13)/.65)**2
 z+=f*(erosion(x,y)+.23*g(1.1,17.4,.94,.24)-.35*g(1.07,16.92,.66,.41)+.13*g(1.12,16.82,.49,.18)
    +.14*g(1.11,lid+.14,.56,.085)+.26*g(1.56,16.02,.82,.59)+.17*g(0,17.11,.39,.74)
    -.32*g(.07,16.02,.38,.69)+.12*g(.43,15.65,.19,.22)+.16*g(.37,14.83,.74,.21)
    -.15*g(.13,14.68+.08*u,1,.063)+.22*g(.26,14.41,.82,.19)+.21*g(.2,13.59,.92,.32)
    +.15*g(.28,19.55,.36,.61))
 t=chip(x,y,z)*(.67+g(.16,16,.45,.72))
 return x+t*sin(a),y+t*.36,z+t*cos(a)
loft('Pharaoh portrait','e1bb8a',[(12.1,1.68,12.8,9.1,0),(12.73,1.94,13.3,9.18,0),(13.03,2.04,14.91,9.4,0),(13.3,2.18,15.37,9.37,0),(14.3,2.4,15.35,9.45,0),(15.1,2.61,15.24,9.16,0),(15.95,2.79,15.11,9,0),(16.94,2.86,14.94,9,0),(17.5,2.87,15,9,0),(18.22,2.78,14.96,9.13,0),(19.37,2.68,14.68,9.32,0),(19.82,2.42,14.24,10.45,0),(20.12,1.5,13.69,11.51,0)],144,.8,portrait,11)
for d in (-1,1):
 ear_detail(d)
 # Vertical pinna carved into the stone. Concave centre with a chipped rim.
 def pinna(x,y,z,a):
  rim=.24*gauss(abs(y-16.15),.91)*gauss(z-11.87,.45)
  return x-d*rim+chip(x,y,z),y,z
 loft('Pinna','dcb687',[(15,.17,12.5,11.76,2.84*d),(15.36,.32,12.68,11.39,2.86*d),(16.41,.44,12.46,11.07,2.91*d),(16.94,.39,12.26,11.21,2.85*d),(17.18,.2,12.01,11.32,2.81*d)],26,.79,pinna,6)
 oval('Helix','c49f6a',d*3.02,15.98,12.13,.135,.37,.21)
# Bake gentle ambient occlusion. Retain UV coordinates of the photograph on the portrait.
def project(x,y,z):
 return (299.6+x*34+(z-15)*8)/520,1-(244+(20-y)*33.55+1.8*x)/717
parts=assets['gizaRoyal']
def export(name,parts):
 verts={};ix=[]
 for me,col in parts:
  me.calc_loop_triangles()
  normals=me.corner_normals
  for tri in me.loop_triangles:
   for l in tri.loops:
    x,m,y=me.vertices[me.loops[l].vertex_index].co;a,c,b=normals[l].vector;z=-m
    u,v=project(x,y,z)
    me.uv_layers.active.data[l].uv=(u,v)
    ao=(.88+.12*clamp(b+.7))*(.79+.21*clamp(y/2.7))*(1-.24*gauss(y-12.45,.58)*gauss(z-12,2))
    tone=bytes(round(t*ao) for t in bytes.fromhex(col))
    key=struct.pack('<3h3b3s2h',*[round(v*500) for v in (x,y,z)],*[round(v*127) for v in (a,b,-c)],tone,round(u*1000),round(v*1000))
    ix.append(verts.setdefault(key,len(verts)))
 print(name,len(verts),len(ix)//3)
 assert len(verts)<65536
 (path/(name+'.bin')).write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
 catalog[name]=[0,len(verts),len(ix),2]
catalog=json.loads((path/'detail8.json').read_text())
export('gizaRoyal',parts)
# Keep the full source intact. Decimate independent copies for distant flyovers.
low=[]
for me,col in parts:
 ob=bpy.data.objects.new('LOD',me.copy());scene.collection.objects.link(ob)
 mod=ob.modifiers.new('Distant','DECIMATE');mod.ratio=.084
 obj=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
 low.append((bpy.data.meshes.new_from_object(obj),col))
 bpy.data.objects.remove(ob,do_unlink=True)
export('gizaFar',low)
(path/'detail8.json').write_text(json.dumps(catalog))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(path/'Giza.blend'),compress=True)
