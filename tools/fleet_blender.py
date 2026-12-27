"""Blender high-detail shared airframe signature upgrades for all 9 fleet aircraft:
1. chevronNozzle.bin: 18-lobe Boeing serrated chevron exhaust nacelle ring (737 MAX 10/7, 787-10, 777-9).
2. satcomPod.bin: Sculpted teardrop fuselage SATCOM radome fairing.
Game Y-up (+Z aft) -> Blender Z-up (-Y aft).
"""
import bpy,bmesh,struct,json,math
from pathlib import Path
from math import pi,sin,cos

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
out_dir=Path(__file__).resolve().parents[1]/'assets/models'

def export_asset(name,parts,scale=1):
 verts={};ix=[]
 for me,col in parts:
  me.calc_loop_triangles()
  normals=me.corner_normals
  cbytes=bytes.fromhex(col)
  for tri in me.loop_triangles:
   for l in tri.loops:
    x,y,z=me.vertices[me.loops[l].vertex_index].co
    a,b,c=normals[l].vector
    uv=me.uv_layers.active.data[l].uv
    key=struct.pack('<3h3b3s2h',*[round(v*1000/scale) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uv.x*500),round(uv.y*500))
    ix.append(verts.setdefault(key,len(verts)))
 assert len(verts)<65536
 (out_dir/(name+'.bin')).write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
 catalog=json.loads((out_dir/'detail8.json').read_text())
 catalog[name]=[0,len(verts),len(ix),scale]
 (out_dir/'detail8.json').write_text(json.dumps(catalog))
 print(name,len(verts),len(ix)//3)

def make_mesh(label,vs,fs,smooth=True):
 me=bpy.data.meshes.new(label)
 me.from_pydata([(x,-z,y) for x,y,z in vs],[],fs)
 bm=bmesh.new();bm.from_mesh(me)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(me);bm.free()
 uv=me.uv_layers.new(name='Metric')
 for p in me.polygons:
  p.use_smooth=smooth
  for i in p.loop_indices:
   vx,vy,vz=me.vertices[me.loops[i].vertex_index].co
   uv.data[i].uv=(vx*.4,vy*.4)
 ob=bpy.data.objects.new(label,me);scene.collection.objects.link(ob)
 return me

# 1. chevronNozzle: 18 sculpted serrated chevrons around nacelle aft exit (z=0.92..1.28 normalized to engine radius=1)
lobes=18;seg=lobes*6
vs=[];fs=[]
for j in range(3):
 for i in range(seg):
  a=2*pi*i/seg
  lobe=sin(a*lobes)*0.5+0.5 # 0=trough, 1=chevron tip
  if j==0:
   r=0.845;z=0.90
  elif j==1:
   r=0.818-0.025*lobe;z=1.02+0.12*lobe
  else:
   r=0.775-0.032*lobe;z=1.04+0.25*lobe
  vs.append((r*sin(a),r*cos(a),z))
  if j:
   p=j*seg+i;q=j*seg+(i+1)%seg
   fs.append((p-seg,q-seg,q,p))
# Inner wall thickness back to ring
off=len(vs)
for i in range(seg):
 a=2*pi*i/seg;lobe=sin(a*lobes)*0.5+0.5
 vs.append(((0.760-0.032*lobe)*sin(a),(0.760-0.032*lobe)*cos(a),1.04+0.25*lobe))
for i in range(seg):
 p=2*seg+i;q=2*seg+(i+1)%seg
 fs.append((p,q,off+(i+1)%seg,off+i))
 export_p=off
chevron=make_mesh('ChevronNozzle',vs,fs,True)
export_asset('chevronNozzle',[(chevron,'1c3c54')],scale=1)

# 2. satcomPod: Aerodynamic teardrop fuselage SATCOM radome (length ~2.4m, width ~0.9m, height ~0.34m)
svs=[];sfs=[]
nu,nv=28,12
for j in range(nv+1):
 t=j/nv # 0=front, 1=aft tail
 z=(t-0.5)*2.4
 env=math.sin(t*pi)**0.72
 rx=0.46*env*(1.0-0.25*t)
 ry=0.34*env*(1.0-0.18*t)
 for i in range(nu):
  a=pi*i/(nu-1) # upper half dome shell
  svs.append((rx*cos(a),ry*sin(a),z))
  if j and i:
   k=j*nu+i
   sfs.append((k-nu-1,k-nu,k,k-1))
satcom=make_mesh('SatcomPod',svs,sfs,True)
export_asset('satcomPod',[(satcom,'eef3f7')],scale=1)

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out_dir/'FleetDetails.blend'),compress=True)
