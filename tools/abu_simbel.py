"""Blender high-detail Great Temple of Ramesses II at Abu Simbel (Egypt).
Game Y-up (+Z forward) -> Blender Z-up (-Y forward).
"""
import bpy,bmesh,struct,json,math,random
from pathlib import Path
from math import pi,sin,cos,exp,sqrt

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
out_dir=Path(__file__).resolve().parents[1]/'assets/models'

def clamp(x,a,b):return max(a,min(b,x))
def lerp(a,b,t):return a+(b-a)*t
def smoothstep(a,b,x):
 t=clamp((x-a)/(b-a),0.0,1.0)
 return t*t*(3-2*t)
def g2(x,y,x0,y0,wx,wy):return exp(-((abs(x)-x0)/wx)**2-((y-y0)/wy)**2)
def seg_d(x,y,ax,ay,bx,by):
 dx,dy=bx-ax,by-ay
 t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-6),0.0,1.0)
 return sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2)

parts=[]
def add_part(label,col,verts,faces,smooth=True,radius=0):
 me=bpy.data.meshes.new(label)
 me.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
 bm=bmesh.new();bm.from_mesh(me)
 if radius:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=radius,segments=2,affect='EDGES',clamp_overlap=True)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(me);bm.free()
 uv=me.uv_layers.new(name='Metric')
 for p in me.polygons:
  p.use_smooth=smooth
  for i in p.loop_indices:
   vx,vy,vz=me.vertices[me.loops[i].vertex_index].co
   uv.data[i].uv=(vx*.1,vz*.1)
 ob=bpy.data.objects.new(label,me);scene.collection.objects.link(ob)
 parts.append((me,col))

def block(name,col,x,y,z,w,h,d,r=0.1):
 vs=[(x+i*w/2,y+j*h/2,z+k*d/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
 fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(3,7,6,2),(2,6,4,0),(1,5,7,3)]
 add_part(name,col,vs,fs,False,min(r,min(w,h,d)*.32))

def loft(name,secs,n,col,cap_b=True,cap_t=True):
 vs=[];fs=[]
 for j,fn in enumerate(secs):
  for i in range(n):
   a=2*pi*i/n
   vs.append(fn(a))
   if j:
    p=n*j+i;q=n*j+(i+1)%n
    fs.append((p-n,q-n,q,p))
 if cap_b:fs.append(tuple(range(n-1,-1,-1)))
 if cap_t:fs.append(tuple(range(len(vs)-n,len(vs))))
 add_part(name,col,vs,fs)

def tube(name,col,p,q,r,t=None,n=10):
 from mathutils import Vector
 a,b=Vector(p),Vector(q)
 f=(b-a).normalized();u=f.orthogonal().normalized();v=f.cross(u)
 vs=[tuple(x+(u*cos(i*2*pi/n)+v*sin(i*2*pi/n))*rad) for x,rad in [(a,r),(b,t if t is not None else r)] for i in range(n)]
 fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple(range(n,2*n)))
 add_part(name,col,vs,fs)

def sphere(name,col,cx,cy,cz,rx,ry,rz,nu=14,nv=10):
 vs=[];fs=[]
 for j in range(nv+1):
  phi=-pi/2+pi*j/nv
  for i in range(nu):
   th=2*pi*i/nu
   vs.append((cx+rx*cos(phi)*sin(th),cy+ry*sin(phi),cz+rz*cos(phi)*cos(th)))
   if j:
    p=j*nu+i;q=j*nu+(i+1)%nu
    fs.append((p-nu,q-nu,q,p))
 add_part(name,col,vs,fs)

# 1. Grounded Nubian sandstone terrace & stepped rock-cut cliff mountain backing
block('Terrace','ba9563',0,-1.5,4.0,54.0,3.2,26.0,.25)
# Slightly sloped battered pylon facade wall carved into sandstone cliff
facade_secs=[]
for y,hw,zc,hd in [(0,21.5,-2.5,5.0),(12,20.2,-3.2,4.8),(24,18.8,-4.0,4.5),(30,17.8,-4.6,4.2)]:
 def mk_f(y=y,hw=hw,zc=zc,hd=hd):
  def sec(a):
   ca,sa=cos(a),sin(a)
   x=hw*(abs(sa)**0.38)*(1 if sa>=0 else -1)
   z=zc+hd*(abs(ca)**0.38)*(1 if ca>=0 else -1)
   # Horizontal sandstone cliff strata
   e=0.22*sin(y*1.4+x*0.2)+0.14*cos(x*0.6+y*0.8)
   return (x+e*0.4*sa,y,z+e*0.3*ca)
  return sec
 facade_secs.append(mk_f())
loft('Temple facade',facade_secs,64,'c69f6c')

# Natural sloping Nubian sandstone mountain rock wrapping behind and above the carved facade
rock_secs=[]
for y,hw,hd,zc in [(-2,29,12,-11.5),(10,27,11,-12.0),(22,23,9.5,-12.5),(32,19,8,-13.0),(38,11,5.5,-13.5)]:
 def mk_r(y=y,hw=hw,hd=hd,zc=zc):
  def sec(a):
   ca,sa=cos(a),sin(a)
   e=1.15*sin(a*5+y*0.22)+0.65*cos(a*9-y*0.35)
   return ((hw+e)*sa,y,zc+(hd+e*0.6)*ca)
  return sec
 rock_secs.append(mk_r())
loft('Nubian cliff',rock_secs,48,'a88051')

# Cavetto cornice molding & frieze of 22 seated sacred baboons along the top edge
block('Cavetto cornice','d0aa75',0,29.6,-0.2,37.8,1.8,2.2,.2)
block('Cornice roll','ba925d',0,28.5,0.6,37.2,.9,1.2,.25)
for i in range(22):
 bx=-16.5+i*(33.0/21.0)
 tube('Baboon','c49d6a',(bx,30.5,0.35),(bx,31.9,0.25),0.48,0.36,8)
 sphere('Baboon head','c9a370',bx,32.15,0.4,0.30,0.32,0.30,8,6)

# 2. Central sunken portal & falcon-headed sun god Ra-Horakhty niche
block('Portal recess','2c2017',0,5.2,1.65,3.8,10.2,1.2,.05)
block('Portal lintel','cfa974',0,10.7,1.95,4.8,1.1,1.6,.12)
# Niche above door holding carved standing figure of Ra-Horakhty
block('Niche back','3d2b1f',0,14.8,1.4,3.1,6.2,1.2,.08)
tube('Ra-Horakhty','d5b27e',(0,12.2,1.85),(0,16.5,1.85),0.72,0.62,10)
sphere('Sun disk','e0be86',0,17.3,1.85,0.58,0.58,0.52,12,8)

# 3. Four colossal seated Ramesses II statues (authentic collapse of #2 left-inner!)
def ramesses(cx,collapsed=False):
 # Stepped carved throne plinth
 block('Throne','c59f6a',cx,3.8,3.6,6.4,7.6,7.2,.25)
 block('Seat base','cca772',cx,1.2,7.2,6.8,2.4,5.4,.22)
 # Two parallel seated lower legs + carved feet resting on base
 for s in (-1,1):
  block('Lower leg','d1ad77',cx+s*1.55,3.5,8.0,2.05,6.8,2.2,.28)
  block('Foot','cba570',cx+s*1.55,0.85,10.2,1.85,1.3,3.2,.25)
 # Authentic collapsed colossus (#2): upper torso fallen onto the terrace in front
 if collapsed:
  # Broken jagged chest stump on throne
  block('Broken torso','c19964',cx,8.2,4.2,5.6,2.8,4.6,.35)
  # Fallen colossal head & double crown lying in front of feet
  sphere('Fallen head','cfb07d',cx-1.2,1.35,14.6,2.1,1.7,2.4,16,12)
  block('Fallen crown','c59e6a',cx+1.6,1.15,15.8,2.2,1.4,3.2,.3)
  # Small royal statuettes between knees
  for s in (-1,1):
   tube('Prince','c9a370',(cx+s*2.3,0.8,9.8),(cx+s*2.3,4.4,9.8),0.55,0.42,8)
  return
 # Seated broad royal torso, shoulders, and hands resting flat on knees
 torso_secs=[]
 for y,rx,rz,zc in [(7.2,2.75,2.25,4.2),(10.0,3.15,2.35,4.2),(12.8,3.45,2.45,4.1),(14.2,2.65,1.95,4.1)]:
  def mk_t(y=y,rx=rx,rz=rz,zc=zc):
   return lambda a:(cx+rx*(abs(sin(a))**0.72)*(1 if sin(a)>=0 else -1),y,zc+rz*cos(a))
  torso_secs.append(mk_t())
 loft('Torso',torso_secs,28,'cfa975')
 for s in (-1,1):
  tube('Upper arm','d2ae7a',(cx+s*2.85,12.8,4.4),(cx+s*2.7,7.8,6.0),0.92,0.78,10)
  tube('Forearm','d2ae7a',(cx+s*2.7,7.8,6.0),(cx+s*1.8,6.9,8.4),0.76,0.68,10)
  block('Hand','d5b27e',cx+s*1.65,6.85,9.0,1.0,0.65,1.35,.15)
  # Smaller standing royal family statuettes beside legs
  tube('Queen','cca671',(cx+s*2.55,0.6,9.5),(cx+s*2.55,5.2,9.5),0.58,0.45,8)
  sphere('Queen head','d2ae7a',cx+s*2.55,5.6,9.5,0.44,0.52,0.44,8,6)

 # Sculpted Nemes headdress flanking Ramesses II face
 nm_secs=[]
 for y,rx,rz,zc in [(14.0,2.55,1.55,4.0),(16.0,3.05,1.85,4.1),(17.6,3.25,1.95,4.1),(19.0,2.55,1.75,4.1)]:
  def mk_nm(y=y,rx=rx,rz=rz,zc=zc):
   def sec(a):
    ca,sa=cos(a),sin(a)
    z=rz*(0.55 if ca>0 else 1.15)*ca
    return (cx+rx*(abs(sa)**0.65)*(1 if sa>=0 else -1),y,zc+z)
   return sec
  nm_secs.append(mk_nm())
 loft('Nemes',nm_secs,32,'c8a26e')
 # Sculpted Ramesses II face (calm brow, almond eyes, straight nose, serene smile, royal chin)
 f_secs=[]
 for k in range(20):
  u=k/19.0;y=lerp(14.5,18.8,u)
  rx=lerp(1.15,1.85,sin(u*pi*0.85)) if u<0.8 else lerp(1.65,0.9,(u-0.8)/0.2)
  rz=lerp(1.25,1.92,sin(u*pi*0.85))
  zc=4.95
  def mk_rf(y=y,rx=rx,rz=rz,zc=zc):
   def sec(a):
    ca,sa=cos(a),sin(a)
    x=rx*sa;z=zc+rz*ca
    if ca>0.05:
     ax=abs(x);f=smoothstep(0.05,0.45,ca)
     brow=0.22*exp(-(seg_d(ax,y,0.1,17.25,1.15,17.18)/0.18)**2)
     socket=-0.26*g2(x,y,0.68,16.82,0.45,0.22)
     lid=0.14*g2(x,y,0.68,16.84,0.36,0.08)
     nose=0.38*exp(-(ax/0.22)**2-((y-16.35)/0.55)**2)*smoothstep(15.72,15.95,y)
     lips=0.20*exp(-(seg_d(ax,y,0.0,15.42,0.62,15.46)/0.12)**2)-0.18*exp(-(seg_d(ax,y,0.0,15.26,0.62,15.30)/0.05)**2)
     z+=f*(brow+socket+lid+nose+lips)
    return (cx+x,y,z)
   return sec
  f_secs.append(mk_rf())
 loft('Ramesses face',f_secs,48,'d6b481')

 # Iconic Double Crown of Upper and Lower Egypt (Pschent)
 tube('Double crown base','cba570',(cx,18.9,4.7),(cx,20.8,4.6),1.95,1.72,18)
 tube('White crown','d2ae7a',(cx,20.6,4.6),(cx,23.6,4.55),1.25,0.45,16)
 sphere('Crown tip','d6b481',cx,23.85,4.55,0.52,0.58,0.52,12,8)

for i,cx in enumerate([-14.2,-6.1,6.1,14.2]):
 ramesses(cx,collapsed=(i==1))

# Export compact indexed binary matching models.js (scale=2 -> fits 54m width in int16!)
scale=2
verts={};ix=[]
for me,col in parts:
 me.calc_loop_triangles()
 normals=me.corner_normals
 r0,g0,b0=bytes.fromhex(col)
 for tri in me.loop_triangles:
  for l in tri.loops:
   x,y,z=me.vertices[me.loops[l].vertex_index].co
   a,b,c=normals[l].vector
   uv=me.uv_layers.active.data[l].uv
   # Gentle AO compensating sRGB->linear vertex color decode
   ao=max(0.76,min(1.12,0.86+0.14*max(0.0,min(1.0,(b+0.55)/1.55))+0.08*max(0.0,min(1.0,(z+0.5)/10.0))))
   cbytes=bytes([max(0,min(255,int(r0*ao))),max(0,min(255,int(g0*ao))),max(0,min(255,int(b0*ao)))])
   key=struct.pack('<3h3b3s2h',*[round(v*1000/scale) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uv.x*500),round(uv.y*500))
   ix.append(verts.setdefault(key,len(verts)))

assert len(verts)<65536, f'Too many verts: {len(verts)}'
(out_dir/'abuSimbel.bin').write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
catalog=json.loads((out_dir/'detail8.json').read_text())
catalog['abuSimbel']=[0,len(verts),len(ix),scale]
(out_dir/'detail8.json').write_text(json.dumps(catalog))
print('abuSimbel',len(verts),len(ix)//3)

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out_dir/'AbuSimbel.blend'),compress=True)

from mathutils import Vector
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=800;scene.render.resolution_y=600
scene.render.filepath='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/abusimbel-blender.png'
cd=bpy.data.cameras.new('Cam');cd.lens=38
cam=bpy.data.objects.new('Cam',cd);scene.collection.objects.link(cam)
target=Vector((0,-3,13))
cam.location=Vector((22,-46,16))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
bpy.ops.render.render(write_still=True)
