"""Blender high-detail Christ the Redeemer (Cristo Redentor) on Corcovado, Rio de Janeiro.
Includes deeply grounded Art Deco octagonal pedestal, flowing robe folds, outstretched arms & sculpted bearded face.
Game Y-up (+Z forward) -> Blender Z-up (-Y forward).
"""
import bpy,bmesh,struct,json,math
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
   uv.data[i].uv=(vx*.15,vz*.15)
 ob=bpy.data.objects.new(label,me);scene.collection.objects.link(ob)
 parts.append((me,col))

def block(name,col,x,y,z,w,h,d,r=0.1):
 vs=[(x+i*w/2,y+j*h/2,z+k*d/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
 fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(3,7,6,2),(2,6,4,0),(1,5,7,3)]
 add_part(name,col,vs,fs,False,min(r,min(w,h,d)*.32))

def cyl(name,col,x,y,z,r_bot,r_top,h,n=16):
 vs=[(x+r_bot*sin(2*pi*i/n),y-h/2,z+r_bot*cos(2*pi*i/n)) for i in range(n)]
 vs+=[(x+r_top*sin(2*pi*i/n),y+h/2,z+r_top*cos(2*pi*i/n)) for i in range(n)]
 fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple(range(n,2*n)))
 add_part(name,col,vs,fs)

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

def tube(name,col,p,q,r,t=None,n=12):
 from mathutils import Vector
 a,b=Vector(p),Vector(q)
 f=(b-a).normalized();u=f.orthogonal().normalized();v=f.cross(u)
 vs=[tuple(x+(u*cos(i*2*pi/n)+v*sin(i*2*pi/n))*rad) for x,rad in [(a,r),(b,t if t is not None else r)] for i in range(n)]
 fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple(range(n,2*n)))
 add_part(name,col,vs,fs)

# 1. Deeply grounded Corcovado concrete/granite foundation & observation terrace (extends down -30m into peak!)
cyl('Summit rock base','6d6f67',0,-15.5,0,22.0,16.5,31.0,16)
cyl('Lower terrace','9e988c',0,0.8,0,15.2,14.8,2.2,24)
# Stepped Art Deco granite pedestal (sits cleanly at y=1.8..9.6)
block('Pedestal base','c8c1b4',0,3.2,0,11.6,2.8,10.8,.15)
block('Pedestal body','d4cec2',0,6.1,0,8.6,4.2,8.0,.18)
block('Pedestal cap','ddd7cb',0,8.6,0,9.4,1.0,8.6,.12)
# Small Chapel entrance doorway on rear/front base
block('Chapel door','4b433b',0,3.8,-5.42,2.2,2.8,0.4,.05)

# 2. Flowing Art Deco stylized soapstone robe (y=9.1 to 32.0) with sculpted vertical drapery pleats
robe_secs=[]
for k in range(28):
 u=k/27.0
 y=lerp(9.1,31.8,u)
 # Classic graceful Art Deco taper curving smoothly into shoulders
 shoulder_round=smoothstep(0.90,1.0,u)
 rx=(lerp(4.45,3.25,u*0.7)+0.95*smoothstep(0.65,0.92,u))*(1.0-0.55*shoulder_round)
 rz=(lerp(3.15,2.25,u*0.65)+0.45*smoothstep(0.68,0.90,u))*(1.0-0.45*shoulder_round)
 def mk_r(y=y,rx=rx,rz=rz,u=u):
  def sec(a):
   ca,sa=cos(a),sin(a)
   # Vertical sculpted Art Deco robe folds stronger down the front and back
   fold=0.18*sin(a*10.0)*smoothstep(0.05,0.35,abs(ca))*(1.0-0.35*u)
   # Diagonal mantle fold sweeping across chest
   mantle=0.22*exp(-((y-(26.5-2.2*sa))/1.8)**2)*max(0,ca)
   return ((rx+fold*0.4)*sa,y,(rz+fold+mantle)*ca)
  return sec
 robe_secs.append(mk_r())
loft('Christ robe',robe_secs,64,'ebe5d8')

# 3. Broad sweeping Art Deco outstretched arms & sleeves (28 m wingspan!)
for s in (-1,1):
 arm_secs=[]
 for k in range(16):
  t=k/15.0
  cx=s*lerp(2.4,13.6,t)
  cy=lerp(29.8,29.55,t)+0.25*sin(t*pi)
  # Wide triangular draped sleeve tapering to wrist
  ry=lerp(3.45,0.88,t**0.78)
  rz=lerp(1.95,0.85,t**0.82)
  # Sleeve hangs lower underneath than on top
  def mk_a(cx=cx,cy=cy,ry=ry,rz=rz,t=t):
   def sec(a):
    ca,sa=cos(a),sin(a)
    dy=ry*(0.42 if sa>0 else 1.0)*sa
    pleat=0.10*sin(t*18.0)*max(0,-sa)
    return (cx,cy+dy+pleat,rz*ca)
   return sec
  arm_secs.append(mk_a())
 loft('Sleeve arm',arm_secs,24,'ebe5d8')
 # Sculpted hands with gently open fingers
 block('Hand','e5dfd2',s*14.2,29.65,0.15,1.65,0.72,1.15,.18)
 for fi in range(4):
  tube('Finger','e5dfd2',(s*14.8,29.65+(fi-1.5)*0.16,0.22),(s*15.55,29.52+(fi-1.5)*0.18,0.28),0.13,0.08,6)

# 4. Graceful neck & sculpted bearded Christ head (gently bowed forward looking over Rio!)
cyl('Neck','e7e1d4',0,32.5,0.1,1.35,1.15,2.2,20)
head_secs=[]
for k in range(30):
 u=k/29.0
 y=lerp(33.2,37.8,u)
 # Gentle downward forward nod
 z_tilt=0.45*smoothstep(0.3,1.0,u)
 if u<0.22:
  t=u/0.22;rx=lerp(0.95,1.45,t**0.7);rz=lerp(1.15,1.68,t**0.7)
 elif u<0.72:
  t=(u-0.22)/0.50;rx=lerp(1.45,1.68,sin(t*pi*0.75));rz=lerp(1.68,1.98,sin(t*pi*0.75))
 else:
  t=(u-0.72)/0.28;rx=lerp(1.62,0.65,t**1.6);rz=lerp(1.88,0.75,t**1.6)
 def mk_ch(y=y,rx=rx,rz=rz,zt=z_tilt):
  def sec(a):
   ca,sa=cos(a),sin(a)
   x=rx*sa;z=zt+rz*ca
   if ca>0.05:
    f=smoothstep(0.05,0.45,ca);ax=abs(x)
    brow=0.18*exp(-(seg_d(ax,y,0.12,36.15,0.92,36.10)/0.16)**2)
    socket=-0.22*g2(x,y,0.55,35.72,0.36,0.20)
    lid=0.12*g2(x,y,0.55,35.74,0.28,0.07)
    nose=0.42*exp(-(ax/0.20)**2-((y-35.25)/0.52)**2)*smoothstep(34.72,34.95,y)
    lips=0.16*exp(-(seg_d(ax,y,0.0,34.45,0.48,34.48)/0.10)**2)-0.16*exp(-(seg_d(ax,y,0.0,34.34,0.48,34.37)/0.045)**2)
    beard=0.28*exp(-(ax/0.95)**2-((y-33.85)/0.58)**2)
    z+=f*(brow+socket+lid+nose+lips+beard)
   return (x,y,z)
  return sec
 head_secs.append(mk_ch())
loft('Christ head',head_secs,56,'ede7da')

# Sculpted Art Deco swept hair framing temples and back of neck
for s in (-1,1):
 tube('Hair side','dfd9cc',(s*1.25,36.4,0.1),(s*1.52,33.6,-1.1),0.55,0.48,10)
tube('Hair back','dfd9cc',(0,36.2,-1.1),(0,33.5,-1.45),1.25,1.05,12)

# Export compact indexed binary matching models.js (scale=2)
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
   ao=max(0.78,min(1.12,0.88+0.14*max(0.0,min(1.0,(b+0.55)/1.55))))
   cbytes=bytes([max(0,min(255,int(r0*ao))),max(0,min(255,int(g0*ao))),max(0,min(255,int(b0*ao)))])
   key=struct.pack('<3h3b3s2h',*[round(v*1000/scale) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uv.x*500),round(uv.y*500))
   ix.append(verts.setdefault(key,len(verts)))

assert len(verts)<65536
(out_dir/'christRio.bin').write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
catalog=json.loads((out_dir/'detail8.json').read_text())
catalog['christRio']=[0,len(verts),len(ix),scale]
(out_dir/'detail8.json').write_text(json.dumps(catalog))
print('christRio',len(verts),len(ix)//3)

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out_dir/'ChristRio.blend'),compress=True)

from mathutils import Vector
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=800;scene.render.resolution_y=600
scene.render.filepath='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/rio-blender.png'
cd=bpy.data.cameras.new('Cam');cd.lens=42
cam=bpy.data.objects.new('Cam',cd);scene.collection.objects.link(cam)
target=Vector((0,0,22))
cam.location=Vector((18,-54,28))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
bpy.ops.render.render(write_still=True)
