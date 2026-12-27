"""Blender dramatic Huayna Picchu (Wayna Picchu) & Huchuy Picchu twin granite peaks behind Machu Picchu.
Game Y-up (+Z south/front) -> Blender Z-up (-Y front). Peak sits north (-Z) of the citadel saddle.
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

def build_peak(name,cx,cz,base_rx,base_rz,height,lean_x,lean_z,seed,n=48,levels=26):
 vs=[];fs=[]
 for j in range(levels):
  t=j/(levels-1)
  # Authentic broad-crested convex granite shoulder (NOT a pointed traffic cone!)
  r_scale=((1.0-t**1.85)**0.58)*0.92+0.08*(1.0-t)
  y=lerp(-45.0,height,t)
  px=cx+lean_x*(t**1.2)
  pz=cz+lean_z*(t**1.2)
  for i in range(n):
   a=2*pi*i/n
   # Jagged craggy Andean cliff buttresses + stepped strata ledges
   rib=(0.18*sin(a*3+seed+t*0.8)
        +0.12*cos(a*7-seed*0.9+t*2.4)
        +0.08*sin(a*11+t*5.5)
        +0.06*sin(t*16.0+a*2.0))*smoothstep(0.0,0.18,t)
   # Slight asymmetric crest flatten on east/west ridge
   rx=base_rx*r_scale*(1.0+rib)*(0.92+0.16*sin(a))
   rz=base_rz*r_scale*(1.0+rib)*(0.86+0.14*cos(a*2))
   vs.append((px+rx*sin(a),y,pz+rz*cos(a)))
   if j:
    p=n*j+i;q=n*j+(i+1)%n
    fs.append((p-n,q-n,q,p))
 fs.append(tuple(range(len(vs)-n,len(vs))))
 me=bpy.data.meshes.new(name)
 me.from_pydata([(x,-z,y) for x,y,z in vs],[],fs)
 bm=bmesh.new();bm.from_mesh(me)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(me);bm.free()
 uv=me.uv_layers.new(name='Metric')
 for p in me.polygons:
  p.use_smooth=True
  for i in p.loop_indices:
   vx,vy,vz=me.vertices[me.loops[i].vertex_index].co
   uv.data[i].uv=(vx*.02,vz*.02)
 ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob)
 return me

# Main towering Huayna Picchu spire (north-east behind citadel) + smaller Huchuy Picchu peak on its left
main_peak=build_peak('Huayna Picchu',26.0,-195.0,88.0,76.0,165.0,-12.0,6.0,1.2,n=56,levels=28)
small_peak=build_peak('Huchuy Picchu',-54.0,-168.0,52.0,48.0,82.0,6.0,4.0,3.7,n=40,levels=20)
# Low forested saddle ridge linking the two peaks behind the plaza
saddle=build_peak('Saddle ridge',-16.0,-172.0,58.0,42.0,50.0,0.0,0.0,5.1,n=32,levels=14)

parts=[main_peak,small_peak,saddle]

# Export compact indexed binary matching models.js (scale=10 -> covers ±327m cleanly in int16!)
scale=10
verts={};ix=[]
for me in parts:
 me.calc_loop_triangles()
 normals=me.corner_normals
 for tri in me.loop_triangles:
  for l in tri.loops:
   x,y,z=me.vertices[me.loops[l].vertex_index].co
   a,b,c=normals[l].vector
   uv=me.uv_layers.active.data[l].uv
   # Realistic Andean slope color: steep rock faces = dark warm granite-brown; ledges/crests = vibrant moss-green!
   up=max(0.0,min(1.0,c)) # Blender Z normal = game Y up
   alt=max(0.0,min(1.0,(z+10.0)/155.0))
   moss=smoothstep(0.32,0.72,up)
   # Base dark cliff granite (74, 68, 56) -> mossy emerald ridge (98, 128, 54)
   r=int(lerp(82,102,moss)*lerp(0.82,1.12,alt))
   g=int(lerp(74,132,moss)*lerp(0.82,1.12,alt))
   bl=int(lerp(60,52,moss)*lerp(0.84,1.08,alt))
   cbytes=bytes([max(0,min(255,r)),max(0,min(255,g)),max(0,min(255,bl))])
   key=struct.pack('<3h3b3s2h',*[round(v*1000/scale) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uv.x*500),round(uv.y*500))
   ix.append(verts.setdefault(key,len(verts)))

assert len(verts)<65536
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
target=Vector((-4,180,55))
cam.location=Vector((0,-80,35))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
bpy.ops.render.render(write_still=True)
