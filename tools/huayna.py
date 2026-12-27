"""Blender dramatic Huayna Picchu (Wayna Picchu) & Huchuy Picchu granite ridge.
Continuous sculpted heightfield forming the iconic sharp Andean skyline behind Machu Picchu:
broad Huchuy Picchu crest on the left, saddle dip, steep towering jagged Huayna Picchu peak
with crisp rocky cliffs & sunlit emerald moss slopes (NO smooth brown blobs!).
Game Y-up (+Z south/front) -> Blender Z-up (-Y front).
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
def gauss(x,x0,w):return exp(-((x-x0)/w)**2)

def ridge_height(x,z):
 # Span: x in [-160, +160] (west->east), z in [-295, -95] (behind citadel at z=0)
 # Subtle craggy rock fracture noise (sharp ridges, not smooth spheres)
 crag=(7.5*sin(x*0.09+z*0.07)*cos(z*0.13-x*0.06)
       +4.2*sin(x*0.21-z*0.18)
       +2.4*cos(x*0.39+z*0.31)
       +1.3*abs(sin(x*0.52-z*0.44)))
 # Main ridge spine curving gently behind the plaza
 z_spine=-188.0-0.18*x+12.0*sin(x*0.025)
 dz=abs(z-z_spine)
 # Sharp knife-edge cross-section (narrower & steeper toward the main peak)
 spine_w=lerp(42.0,34.0,smoothstep(-20.0,60.0,x))
 cross=exp(-((dz/spine_w)**1.65))

 # Iconic continuous "Inca sky-gazing face" skyline (smooth cohesive ridge — NOT separate teeth!):
 # Broad chest/Huchuy Picchu shoulder -> chin/lips -> concave bridge -> towering bold nose peak -> sweeping forehead cliff
 h_huchuy=70.0*gauss(x,-66.0,42.0)
 h_chin=34.0*gauss(x,-18.0,28.0)
 h_main=156.0*gauss(x,26.0,36.0)
 h_forehead=52.0*gauss(x,76.0,40.0)
 crest=h_huchuy+h_chin+h_main+h_forehead
 # Gentle notch carve between brow & nose tip for unmistakable profile
 notch=-16.0*gauss(x,0.0,15.0)-14.0*gauss(x,-42.0,18.0)
 h=max(0.0,crest+notch)*cross

 # Steep sheer south-west rock face directly above the citadel
 h+=crag*smoothstep(10.0,55.0,h)*0.95
 # Anchor edges deeply below the terrain mesh (-45m) so there is zero floating edge
 edge_x=smoothstep(160.0,122.0,abs(x))
 edge_z=smoothstep(-92.0,-118.0,z)*smoothstep(-300.0,-268.0,z)
 return lerp(-46.0,h-8.0,edge_x*edge_z)

nx,nz=88,52
x0,x1=-160.0,160.0
z0,z1=-300.0,-92.0
vs=[];fs=[]
for j in range(nz):
 z=lerp(z0,z1,j/(nz-1))
 for i in range(nx):
  x=lerp(x0,x1,i/(nx-1))
  y=ridge_height(x,z)
  vs.append((x,y,z))
  if i and j:
   k=j*nx+i
   fs.append((k-nx-1,k-nx,k,k-1))

me=bpy.data.meshes.new('HuaynaRidge')
me.from_pydata([(x,-z,y) for x,y,z in vs],[],fs)
bm=bmesh.new();bm.from_mesh(me)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(me);bm.free()
uv=me.uv_layers.new(name='Metric')
for p in me.polygons:
 p.use_smooth=True
 for i in p.loop_indices:
  vx,vy,vz=me.vertices[me.loops[i].vertex_index].co
  uv.data[i].uv=(vx*.025,vz*.025)
ob=bpy.data.objects.new('HuaynaRidge',me);scene.collection.objects.link(ob)

# Export compact indexed binary matching models.js (scale=10 -> covers ±327m cleanly in int16!)
scale=10
verts={};ix=[]
me.calc_loop_triangles()
normals=me.corner_normals
for tri in me.loop_triangles:
 for l in tri.loops:
  x,y,z=me.vertices[me.loops[l].vertex_index].co
  a,b,c=normals[l].vector
  uvc=me.uv_layers.active.data[l].uv
  up=max(0.0,min(1.0,c)) # Blender Z normal = game Y up
  alt=max(0.0,min(1.0,(z+5.0)/160.0))
  # Vibrant sunlit emerald moss & golden-granite Andean cliff colors matching user reference photo
  moss=smoothstep(0.28,0.68,up)
  sun_side=smoothstep(-40.0,45.0,x)*0.22
  sun_crest=smoothstep(0.55,1.0,alt)*0.24
  r=int(lerp(96,118,moss)*(0.88+sun_side+sun_crest))
  g=int(lerp(88,162,moss)*(0.88+sun_side*0.7+sun_crest))
  bl=int(lerp(62,48,moss)*(0.82+sun_crest*0.3))
  cbytes=bytes([max(0,min(255,r)),max(0,min(255,g)),max(0,min(255,bl))])
  key=struct.pack('<3h3b3s2h',*[round(v*1000/scale) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uvc.x*500),round(uvc.y*500))
  ix.append(verts.setdefault(key,len(verts)))

assert len(verts)<65536, f'Too many verts: {len(verts)}'
(out_dir/'huaynaPicchu.bin').write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
catalog=json.loads((out_dir/'detail8.json').read_text())
catalog['huaynaPicchu']=[0,len(verts),len(ix),scale]
(out_dir/'detail8.json').write_text(json.dumps(catalog))
print('huaynaPicchu',len(verts),len(ix)//3)

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out_dir/'HuaynaPicchu.blend'),compress=True)

from mathutils import Vector
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=800;scene.render.resolution_y=600
scene.render.filepath='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/huayna-blender.png'
cd=bpy.data.cameras.new('Cam');cd.lens=28
cam=bpy.data.objects.new('Cam',cd);scene.collection.objects.link(cam)
target=Vector((8,188,65))
cam.location=Vector((-10,-40,38))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
bpy.ops.render.render(write_still=True)
