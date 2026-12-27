"""Blender high-detail Al-Khazneh (The Treasury) at Petra, Jordan.
Carved into a towering rose-red Nabataean sandstone cliff face so it NEVER floats!
Game Y-up (+Z forward) -> Blender Z-up (-Y forward).
"""
import bpy,bmesh,struct,json,math
from pathlib import Path
from math import pi,sin,cos

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
out_dir=Path(__file__).resolve().parents[1]/'assets/models'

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

def block(name,col,x,y,z,w,h,d,r=0.12):
 vs=[(x+i*w/2,y+j*h/2,z+k*d/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
 fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(3,7,6,2),(2,6,4,0),(1,5,7,3)]
 add_part(name,col,vs,fs,False,min(r,min(w,h,d)*.32))

def cyl(name,col,x,y,z,r_bot,r_top,h,n=20):
 vs=[(x+r_bot*sin(2*pi*i/n),y-h/2,z+r_bot*cos(2*pi*i/n)) for i in range(n)]
 vs+=[(x+r_top*sin(2*pi*i/n),y+h/2,z+r_top*cos(2*pi*i/n)) for i in range(n)]
 fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple(range(n,2*n)))
 add_part(name,col,vs,fs)

def prism(name,col,pts2d,z0,z1):
 n=len(pts2d)
 vs=[(x,y,z0) for x,y in pts2d]+[(x,y,z1) for x,y in pts2d]
 fs=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 add_part(name,col,vs,fs,False)

def loft(name,secs,n,col):
 vs=[];fs=[]
 for j,fn in enumerate(secs):
  for i in range(n):
   a=2*pi*i/n
   vs.append(fn(a))
   if j:
    p=n*j+i;q=n*j+(i+1)%n
    fs.append((p-n,q-n,q,p))
 fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple(range(len(vs)-n,len(vs))))
 add_part(name,col,vs,fs)

# 1. Deeply grounded rose-red sandstone plaza & massive cliff wall framing the carved recess
block('Grounded foundation','a3624a',0,-6.0,0.0,56.0,12.2,30.0,.2)
block('Forecourt pavement','bf7c5f',0,0.2,9.5,32.0,0.8,14.0,.15)

# Towering rose-red Nabataean cliff mass behind and flanking the Treasury
cliff_secs=[]
for y,hw,hd,zc in [(-4,30,14,-11),(10,29,13.5,-11.5),(26,27,12.5,-12),(42,24,11,-12.5),(52,18,8.5,-13)]:
 def mk_c(y=y,hw=hw,hd=hd,zc=zc):
  def sec(a):
   ca,sa=cos(a),sin(a)
   # Horizontal sandstone cliff strata
   e=1.1*sin(a*6+y*0.18)+0.55*cos(y*1.5+a*3)
   return ((hw+e)*sa,y,zc+(hd+e*0.5)*ca)
  return sec
 cliff_secs.append(mk_c())
loft('Rose cliff',cliff_secs,56,'9e5d46')

# Framing vertical cliff wings creating the signature recessed alcove
for s in (-1,1):
 block('Cliff wing','b47054',s*16.2,21.0,2.8,7.4,44.0,9.5,.45)

# Recessed rose-pink back wall of Al-Khazneh
block('Facade back','c88669',0,20.0,0.2,25.6,40.0,2.6,.12)
# Deep dark monumental portal doorway
block('Portal recess','241410',0,5.2,1.65,4.8,9.8,1.2,.05)
block('Portal frame','d9997b',0,10.6,2.15,6.2,1.2,1.1,.1)
prism('Portal pediment','df9f82',[(-3.4,11.2),(3.4,11.2),(0,13.1)],1.7,2.7)

# 2. Lower Corinthian Order: 6 fluted columns + bases + carved capitals + entablature + triangular pediment
for x in [-10.5,-6.3,-2.1,2.1,6.3,10.5]:
 block('Col plinth','d69678',x,1.1,5.2,2.2,1.4,2.2,.1)
 cyl('Lower shaft','e0a082',x,8.6,5.2,0.88,0.78,13.6,20)
 cyl('Corinthian cap','e6a88b',x,15.8,5.2,0.82,1.18,1.4,16)
block('Lower entablature','d69678',0,17.2,4.4,24.8,1.6,4.2,.15)
block('Lower frieze','cc896c',0,18.4,4.2,25.2,1.0,4.5,.12)
# Central triangular pediment over middle 4 columns
prism('Main pediment','e2a386',[(-8.2,18.9),(8.2,18.9),(0,22.2)],2.8,6.2)

# 3. Upper Order: iconic broken pediment wings + central circular Tholos rotunda + conical roof + urn!
for s in (-1,1):
 block('Side wing wall','cf8d70',s*8.2,25.4,2.5,6.8,11.8,3.6,.12)
 block('Upper wing plinth','d69678',s*8.2,19.4,4.2,7.2,1.2,3.6,.12)
 for dx in [-2.4,2.4]:
  cyl('Upper wing col','e0a082',s*8.2+dx,25.4,4.8,0.68,0.60,11.2,18)
  cyl('Upper cap','e6a88b',s*8.2+dx,31.3,4.8,0.65,0.92,1.1,14)
 block('Wing entablature','d69678',s*8.2,32.3,4.2,7.2,1.2,3.6,.12)
 if s<0:
  prism('Broken ped L','e2a386',[(-11.8,32.9),(-4.6,32.9),(-4.6,36.8)],2.8,6.2)
 else:
  prism('Broken ped R','e2a386',[(4.6,32.9),(11.8,32.9),(4.6,36.8)],2.8,6.2)

# Central Circular Tholos (rotunda) with ring of columns, entablature, conical roof & crowning urn
cyl('Tholos drum','cf8d70',0,25.4,4.2,3.15,3.15,11.2,28)
for k in range(6):
 a=(k-2.5)*0.55
 cx,cz=3.7*sin(a),4.2+3.7*cos(a)
 cyl('Tholos col','e4a486',cx,25.4,cz,0.48,0.42,11.2,14)
 cyl('Tholos cap','e8aa8d',cx,31.3,cz,0.45,0.68,0.95,12)
cyl('Tholos entablature','db9b7d',0,32.3,4.2,4.3,4.3,1.3,28)
cyl('Tholos cone roof','e3a486',0,35.4,4.2,4.15,0.75,5.0,28)
# Iconic crowning Nabataean urn
cyl('Urn neck','e8aa8d',0,38.4,4.2,0.55,0.95,1.2,16)
cyl('Urn body','e3a486',0,39.8,4.2,1.08,0.65,1.7,16)
cyl('Urn tip','e8aa8d',0,41.1,4.2,0.42,0.08,1.0,12)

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
   ao=max(0.76,min(1.12,0.86+0.14*max(0.0,min(1.0,(b+0.55)/1.55))+0.08*max(0.0,min(1.0,(z+1.0)/12.0))))
   cbytes=bytes([max(0,min(255,int(r0*ao))),max(0,min(255,int(g0*ao))),max(0,min(255,int(b0*ao)))])
   key=struct.pack('<3h3b3s2h',*[round(v*1000/scale) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uv.x*500),round(uv.y*500))
   ix.append(verts.setdefault(key,len(verts)))

assert len(verts)<65536
(out_dir/'petraTreasury.bin').write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
catalog=json.loads((out_dir/'detail8.json').read_text())
catalog['petraTreasury']=[0,len(verts),len(ix),scale]
(out_dir/'detail8.json').write_text(json.dumps(catalog))
print('petraTreasury',len(verts),len(ix)//3)

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out_dir/'Petra.blend'),compress=True)

from mathutils import Vector
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=800;scene.render.resolution_y=600
scene.render.filepath='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/petra-blender.png'
cd=bpy.data.cameras.new('Cam');cd.lens=34
cam=bpy.data.objects.new('Cam',cd);scene.collection.objects.link(cam)
target=Vector((0,-2,20))
cam.location=Vector((20,-52,22))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
bpy.ops.render.render(write_still=True)
