"""Blender asset source. Author in metres, y up in game, z up in .blend."""
import bpy,bmesh,struct,math,json
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
path=Path(__file__).resolve().parents[1]/'assets/models'
import sys
sys.path.insert(0,str(Path(__file__).parent))

materials={}
assets={}
def begin(name,origin):
 global root
 root=bpy.data.objects.new(name,None);scene.collection.objects.link(root)
 root.location=origin
 assets[name]=[]
def material(col):
 if col not in materials:
  m=bpy.data.materials.new(col);m.use_nodes=True
  c=[(b/255)**2.2 for b in bytes.fromhex(col)]
  m.diffuse_color=(*c,1)
  bs=m.node_tree.nodes.get('Principled BSDF')
  bs.inputs['Base Color'].default_value=(*c,1)
  bs.inputs['Roughness'].default_value=.29 if col in [chrome,glass] else .63
  bs.inputs['Metallic'].default_value=.75 if col==chrome else .05
  materials[col]=m
 return materials[col]
def part(label,col,verts,faces,smooth=True,radius=0):
 me=bpy.data.meshes.new(label)
 me.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
 bm=bmesh.new();bm.from_mesh(me)
 if radius:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=radius,segments=3,affect='EDGES',clamp_overlap=True)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(me);bm.free()
 uv=me.uv_layers.new(name='Metric')
 for p in me.polygons:
  p.use_smooth=smooth
  for i in p.loop_indices:
   x,y,z=me.vertices[me.loops[i].vertex_index].co
   uv.data[i].uv=(x,y) if abs(p.normal.z)>.55 else ((y,z) if abs(p.normal.x)>.55 else (x,z))
 ob=bpy.data.objects.new(label,me);scene.collection.objects.link(ob);ob.parent=root
 ob.data.materials.append(material(col));assets[root.name].append((me,col))
def block(name,col,x,y,z,a,b,c,r=.012):
 part(name,col,[(x+i*a/2,y+j*b/2,z+k*c/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(3,7,6,2),(2,6,4,0),(1,5,7,3)],False,min(r,min(a,b,c)*.39))
def lathe(label,col,x,y,z,profile,axis=1,n=24):
 verts=[];faces=[]
 for j,p in enumerate(profile):
  a,r=p[:2];d=p[2] if len(p)>2 else r
  for i in range(n):
   t=i*2*pi/n;b=r*cos(t);c=d*sin(t)+(p[3] if len(p)>3 else 0)
   h,k,l=[(a,b,c),(b,a,c),(b,c,a)][axis]
   verts.append((x+h,y+k,z+l))
   u=j*n+i;v=j*n+(i+1)%n
   if j:faces.append((u-n,v-n,v,u))
 faces.append(tuple(range(n)));faces.append(tuple(range(len(verts)-n,len(verts))))
 part(label,col,verts,faces)
def oval(label,col,x,y,z,a,b,c):
 lathe(label,col,x,y,z,[(b*sin(t),a*cos(t),c*cos(t)) for t in [(j-4)*.375 for j in range(9)]],n=14)
chrome='a4adb3';glass='253947';black='171b20';paint='d9dfe0';yellow='ffaf12';skin='b57b59';navy='202b3d'
