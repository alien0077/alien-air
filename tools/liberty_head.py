"""Blender high-detail Statue of Liberty portrait head (neoclassical face, wavy hair, chignon, 25-window diadem, 7 rays)."""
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
def add_part(label,col,verts,faces,smooth=True):
 me=bpy.data.meshes.new(label)
 # Game Y-up (+Z forward) -> Blender Z-up (-Y forward)
 me.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
 bm=bmesh.new();bm.from_mesh(me)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(me);bm.free()
 uv=me.uv_layers.new(name='Metric')
 for p in me.polygons:
  p.use_smooth=smooth
  for i in p.loop_indices:
   vx,vy,vz=me.vertices[me.loops[i].vertex_index].co
   uv.data[i].uv=(vx*.25,vz*.25)
 ob=bpy.data.objects.new(label,me);scene.collection.objects.link(ob)
 parts.append((me,col))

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

def sphere(name,col,cx,cy,cz,rx,ry,rz,nu=20,nv=12):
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

# 1. Graceful neoclassical neck (y = -4.2 to -1.6 relative to head center 76.3)
neck_secs=[]
for y,rx,rz,zc in [(-4.2,1.95,1.65,-0.2),(-3.2,1.62,1.48,-0.1),(-2.2,1.48,1.42,0.0),(-1.4,1.52,1.45,0.05)]:
 def mk_n(y=y,rx=rx,rz=rz,zc=zc):
  return lambda a:(rx*sin(a),y,zc+rz*cos(a))
 neck_secs.append(mk_n())
loft('Neck',neck_secs,32,'5a9484')

# 2. High-resolution sculpted neoclassical portrait head (tall, noble oval, straight Greek nose)
head_secs=[]
for k in range(44):
 u=k/43.0
 y=lerp(-2.45,2.95,u)
 # Tall oval skull profile
 if u<0.18:
  t=u/0.18;rx=lerp(0.82,1.48,t**0.72);rz=lerp(0.95,1.88,t**0.72);zc=lerp(0.72,0.35,t)
 elif u<0.70:
  t=(u-0.18)/0.52;rx=lerp(1.48,1.95,sin(t*pi*0.72));rz=lerp(1.88,2.22,sin(t*pi*0.76));zc=lerp(0.35,0.08,t)
 else:
  t=(u-0.70)/0.30;rx=lerp(1.88,0.85,t**1.6);rz=lerp(2.14,0.95,t**1.6);zc=lerp(0.08,-0.32,t)
 def mk_h(y=y,rx=rx,rz=rz,zc=zc):
  def sec(a):
   ca,sa=cos(a),sin(a)
   x=rx*sa;z=zc+rz*ca
   if ca>0.02:
    front=smoothstep(0.02,0.42,ca)
    ax=abs(x)
    # 1. Calm level brow ridge
    brow_d=seg_d(ax,y,0.12,0.92,1.18,0.86)
    brow=0.28*exp(-(brow_d/0.19)**2)
    # 2. Deep-set serene almond eyes
    socket=-0.34*g2(x,y,0.68,0.42,0.48,0.28)
    eyeball=0.20*g2(x,y,0.68,0.42,0.30,0.14)
    upper_lid=0.18*exp(-(seg_d(ax,y,0.36,0.48,0.98,0.46)/0.055)**2)
    lower_lid=0.12*exp(-(seg_d(ax,y,0.40,0.32,0.92,0.34)/0.050)**2)
    # 3. Prominent straight neoclassical Greek nose (signature Liberty profile!)
    nose_t=clamp((y+0.42)/1.36,0.0,1.0)
    nose_len=smoothstep(-0.55,-0.28,y)*smoothstep(1.05,0.80,y)
    nose_h=lerp(0.76,0.22,nose_t)
    nose_w=lerp(0.30,0.18,nose_t)
    nose=nose_h*exp(-(ax/nose_w)**2)*nose_len
    nostril=0.18*g2(x,y,0.34,-0.32,0.16,0.12)
    nose_under=-0.22*exp(-(ax/0.34)**2-((y+0.54)/0.10)**2)
    # 4. High gentle cheekbones
    cheek=0.26*g2(x,y,0.92,-0.15,0.48,0.42)
    # 5. Subtle philtrum & calm firm closed neoclassical lips
    philtrum=-0.08*exp(-(ax/0.10)**2-((y+0.68)/0.14)**2)
    upper_lip=0.20*exp(-(seg_d(ax,y,0.0,-0.88,0.56,-0.92)/0.10)**2)
    mouth_line=-0.22*exp(-(seg_d(ax,y,0.0,-1.02,0.60,-1.05)/0.048)**2)
    lower_lip=0.22*exp(-(seg_d(ax,y,0.0,-1.18,0.50,-1.20)/0.12)**2)
    # 6. Firm graceful chin & jawline
    chin_dip=-0.14*exp(-(ax/0.38)**2-((y+1.42)/0.14)**2)
    chin=0.30*exp(-(ax/0.50)**2-((y+1.76)/0.28)**2)
    z+=front*(brow+socket+eyeball+upper_lid+lower_lid+nose+nostril+nose_under+cheek+philtrum+upper_lip+mouth_line+lower_lip+chin_dip+chin)
   return (x,y,z)
  return sec
 head_secs.append(mk_h())
loft('Portrait',head_secs,96,'6ea594')

# 3. Classical wavy center-parted hair hugging temples & framing cheeks + rear chignon bun
for side in (-1,1):
 for k in range(5):
  ang=lerp(0.65,1.50,k/4.0)
  p=(side*(1.58*sin(ang)),1.35-k*0.36,0.72*cos(ang)+0.18)
  q=(side*(1.72*sin(ang)),-0.55-k*0.28,-1.55)
  tube('Hair wave','528c7b',p,q,0.48-k*0.03,0.42-k*0.03,12)
sphere('Hair crown','528c7b',0,1.45,-0.55,1.98,1.45,1.88,24,14)
sphere('Chignon bun','4d8676',0,-0.45,-2.35,1.15,1.08,1.02,20,12)

# 4. Arched diadem crown band tightly seated on the forehead with 25 windows & 7 slender rays
crown_secs=[]
for y,r,zc in [(1.42,2.08,0.16),(1.66,2.18,0.18),(2.08,2.15,0.16),(2.36,2.02,0.12)]:
 def mk_c(y=y,r=r,zc=zc):
  return lambda a:(r*sin(a),y,zc+r*cos(a)*0.96)
 crown_secs.append(mk_c())
loft('Crown diadem',crown_secs,64,'5d9786',cap_b=False,cap_t=False)

# 25 recessed dark observation windows around the crown front/sides
for j in range(25):
 a=(j-12)*0.115
 cx,cz=2.14*sin(a),0.17+2.06*cos(a)
 p=(cx,1.72,cz);q=(cx,2.02,cz)
 tube('Crown window','1a3038',p,q,0.072,0.072,6)

# 7 slender tapering triangular radiating rays
for j in range(-3,4):
 a=j*0.46
 bx,bz=2.06*sin(a),0.16+1.98*cos(a)
 tx,tz=5.85*sin(a),0.16+5.25*cos(a)
 tube('Crown ray','6ba291',(bx,2.06,bz),(tx,4.38,tz),0.30,0.024,8)

# Export compact indexed binary matching models.js format (scale=1 -> 1 unit = 1 metre)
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
   # Gentle AO compensating sRGB->linear vertex decode
   ao=max(0.78,min(1.12,0.88+0.14*max(0.0,min(1.0,(b+0.55)/1.55))+0.06*max(0.0,min(1.0,(z+1.5)/4.0))))
   cbytes=bytes([max(0,min(255,int(r0*ao))),max(0,min(255,int(g0*ao))),max(0,min(255,int(b0*ao)))])
   key=struct.pack('<3h3b3s2h',*[round(v*1000) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uv.x*500),round(uv.y*500))
   ix.append(verts.setdefault(key,len(verts)))

assert len(verts)<65536, f'Too many verts: {len(verts)}'
(out_dir/'libertyHead.bin').write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
catalog=json.loads((out_dir/'detail8.json').read_text())
catalog['libertyHead']=[0,len(verts),len(ix),1]
(out_dir/'detail8.json').write_text(json.dumps(catalog))
print('libertyHead',len(verts),len(ix)//3)

# Save blend + render 768x640 close-up portrait
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out_dir/'LibertyHead.blend'),compress=True)

from mathutils import Vector
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=768;scene.render.resolution_y=640
scene.render.filepath='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/liberty-face-closeup.png'
cd=bpy.data.cameras.new('Cam');cd.lens=52
cam=bpy.data.objects.new('Cam',cd);scene.collection.objects.link(cam)
target=Vector((0,0,0.4))
cam.location=Vector((5.2,-13.5,1.8))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
bpy.ops.render.render(write_still=True)
