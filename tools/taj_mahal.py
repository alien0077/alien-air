"""Blender photo-matched Taj Mahal + Charbagh reflecting pool, manicured lawns, and slender cypress avenues.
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
   uv.data[i].uv=(vx*.08,vz*.08)
 ob=bpy.data.objects.new(label,me);scene.collection.objects.link(ob)
 parts.append((me,col))

def block(name,col,x,y,z,w,h,d,r=0.1):
 vs=[(x+i*w/2,y+j*h/2,z+k*d/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
 fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(3,7,6,2),(2,6,4,0),(1,5,7,3)]
 add_part(name,col,vs,fs,False,min(r,min(w,h,d)*.30))

def cyl(name,col,x,y,z,r_bot,r_top,h,n=20):
 vs=[(x+r_bot*sin(2*pi*i/n),y-h/2,z+r_bot*cos(2*pi*i/n)) for i in range(n)]
 vs+=[(x+r_top*sin(2*pi*i/n),y+h/2,z+r_top*cos(2*pi*i/n)) for i in range(n)]
 fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple(range(n,2*n)))
 add_part(name,col,vs,fs)

def lathe(name,col,cx,y0,cz,profile,n=28):
 vs=[];fs=[]
 for j,(r,y) in enumerate(profile):
  for i in range(n):
   a=2*pi*i/n
   vs.append((cx+r*sin(a),y0+y,cz+r*cos(a)))
   if j:
    p=n*j+i;q=n*j+(i+1)%n
    fs.append((p-n,q-n,q,p))
 fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple(range(len(vs)-n,len(vs))))
 add_part(name,col,vs,fs)

def chhatri(cx,y_base,cz,rad,col_h,marble,gold):
 # Octagonal open-column kiosk with slender dome and finial (iconic Taj Mahal roof kiosks & minaret tops!)
 cyl('Chhatri base',marble,cx,y_base+0.4,cz,rad*1.05,rad*1.05,0.8,8)
 for i in range(8):
  a=i*pi/4
  cyl('Kiosk col',marble,cx+rad*0.82*sin(a),y_base+0.8+col_h/2,cz+rad*0.82*cos(a),rad*0.11,rad*0.10,col_h,8)
 cyl('Kiosk eave',marble,cx,y_base+0.8+col_h,cz,rad*1.22,rad*1.08,0.6,8)
 lathe('Kiosk dome',marble,cx,y_base+1.1+col_h,cz,[
  (rad*0.92,0),(rad*0.98,rad*0.28),(rad*0.88,rad*0.62),(rad*0.56,rad*0.95),(rad*0.18,rad*1.22),(0.04,rad*1.52)
 ],18)
 cyl('Kiosk finial',gold,cx,y_base+1.1+col_h+rad*1.65,cz,rad*0.09,0.02,rad*0.55,8)

white='faf6ee'
cream='f0e8da'
recess='c4b7a3'
shade='4e433a'
red='b96b52'
lawn='588b37'
pool='3f788a'
cypress='214122'
gold='d5b25b'

# 1. Grounded Charbagh garden lawns, red sandstone walkways & iconic central reflecting pool
block('Garden lawn base',lawn,0,-0.2,112,112,1.0,156,.05)
block('Red terrace front',red,0,0.2,52,112,0.8,14,.1)
# Long central reflecting pool flanked by red sandstone curbs (matches user photo!)
block('Pool water',pool,0,0.45,126,11.6,0.45,124,.02)
for s in (-1,1):
 block('Pool curb',red,s*6.4,0.62,126,1.3,0.75,126,.08)
 block('Walkway',red,s*9.4,0.38,126,4.8,0.42,126,.05)
# Central fountain pedestals running straight down the reflecting pool
for z in range(74,182,12):
 cyl('Fountain',white,0,0.95,z,0.42,0.22,0.85,10)
# Twin avenues of tall slender cypress trees flanking the reflecting pool!
for s in (-1,1):
 for z in range(68,182,11):
  cx=s*12.8
  cyl('Trunk','4a372a',cx,1.2,z,0.22,0.18,1.6,6)
  lathe('Cypress',cypress,cx,1.6,z,[(0.3,0),(1.05,1.8),(1.15,4.2),(0.92,7.2),(0.55,9.8),(0.18,11.6),(0.02,12.4)],10)

# 2. Bright white Makrana marble plinth terrace (104m x 104m, 7.2m tall)
block('Marble plinth',white,0,3.6,0,104,7.2,104,.2)
block('Plinth cornice',cream,0,7.15,0,105.6,0.65,105.6,.1)
# Recessed decorative blind arcade niches along the marble plinth edge
for side in (-1,1):
 for k in range(-9,10):
  block('Plinth niche',recess,k*5.1,3.2,side*52.05,2.4,3.4,0.25,.05)
  block('Plinth niche',recess,side*52.05,3.2,k*5.1,0.25,3.4,2.4,.05)

# 3. Main mausoleum cube (58m x 58m, chamfered octagonal corners)
block('Main body',white,0,22.2,0,58,30,58,.3)
block('Roof parapet',cream,0,37.4,0,59.2,1.4,59.2,.1)

# 4. Iconic raised central Pishtaq (arch frame taller than roofline!) on all 4 facades
for side in range(4):
 a=side*pi/2
 sn,cs=sin(a),cos(a)
 def rot(lx,lz):return (lx*cs+lz*sn,-lx*sn+lz*cs)
 # Tall outer pishtaq frame rising 7m above main roof parapet
 px,pz=rot(0,29.6)
 block('Pishtaq frame',white,px,25.6,pz,22.0 if side%2==0 else 2.2,37.0,2.2 if side%2==0 else 22.0,.15)
 # Deep recessed vaulted iwan cavity projecting cleanly on facade face
 ix,iz=rot(0,30.65)
 block('Iwan recess',recess,ix,20.2,iz,15.2 if side%2==0 else 0.9,21.0,0.9 if side%2==0 else 15.2,.1)
 # Pointed Mughal arched iwan top crown (authentic silhouette from photo!)
 def arch_cap(w,h,y0,z_off,col):
  pts=[(-w/2,y0),(-w*0.36,y0+h*0.48),(0,y0+h),(w*0.36,y0+h*0.48),(w/2,y0)]
  n=len(pts)
  vs=[(*rot(lx,z_off-0.45),ly) for lx,ly in pts]+[(*rot(lx,z_off+0.45),ly) for lx,ly in pts]
  # Convert (x,z,y) -> (x,y,z) expected by add_part
  vs=[(vx,vy,vz) for vx,vz,vy in vs]
  fs=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
  add_part('Mughal arch',col,vs,fs,False)
 arch_cap(15.2,9.2,30.4,30.65,recess)
 # Inner dark arched doorway
 dx,dz=rot(0,30.95)
 block('Main doorway',shade,dx,14.8,dz,7.2 if side%2==0 else 0.7,10.6,0.7 if side%2==0 else 7.2,.05)
 arch_cap(7.2,4.4,19.8,30.95,shade)
 # Flanking twin-story arched window niches (left & right of pishtaq)
 for s in (-1,1):
  for ny in (14.8,26.8):
   nx,nz=rot(s*19.5,29.25)
   block('Side niche',recess,nx,ny,nz,7.6 if side%2==0 else 0.9,8.2,0.9 if side%2==0 else 7.6,.08)
   wx,wz=rot(s*19.5,29.55)
   block('Side window',shade,wx,ny-0.4,wz,3.8 if side%2==0 else 0.7,4.4,0.7 if side%2==0 else 3.8,.04)
 # Delicate crowning guldasta corner spires flanking each pishtaq
 for s in (-1,1):
  gx,gz=rot(s*11.0,30.0)
  cyl('Guldasta',white,gx,25.5,gz,0.65,0.45,38.0,10)
  cyl('Guldasta tip',gold,gx,45.5,gz,0.35,0.05,2.4,8)

# 5. TRUE BULBOUS MAKRANA MARBLE ONION DOME + pinched drum + golden lotus finial
lathe('Main onion dome',white,0,37.5,0,[
 (12.8,0.0),(12.9,5.5),(15.6,11.0),(17.8,17.2),(17.2,22.8),(14.2,28.2),(9.2,32.6),(3.8,36.2),(0.9,38.8)
],40)
# Inverted lotus crown collar & tall golden finial spire (kalasha)
cyl('Lotus finial base',cream,0,76.8,0,1.4,0.65,2.2,16)
cyl('Finial spire',gold,0,81.8,0,0.45,0.06,8.2,12)
cyl('Finial orb',gold,0,79.6,0,0.95,0.95,1.2,14)

# 6. Four OPEN-COLUMN roof Chhatri pavilions surrounding the main dome (matching user photo!)
for sx in (-1,1):
 for sz in (-1,1):
  chhatri(sx*18.5,37.4,sz*18.5,5.6,6.8,white,gold)

# 7. Four iconic slender corner Minarets with 3 cantilevered balconies & open Chhatri tops!
for sx in (-1,1):
 for sz in (-1,1):
  mx,mz=sx*46.0,sz*46.0
  cyl('Minaret base',white,mx,8.8,mz,3.8,3.6,3.4,12)
  cyl('Minaret shaft',white,mx,27.0,mz,3.15,2.15,34.0,20)
  # 3 cantilevered marble balconies with ring accent
  for by,br in [(19.5,3.75),(30.0,3.45),(40.5,3.15)]:
   cyl('Balcony',cream,mx,by,mz,br,br*1.04,1.1,20)
  # Open-column chhatri crown atop each minaret
  chhatri(mx,41.2,mz,2.55,3.8,white,gold)

# Export compact indexed binary matching models.js (scale=6 -> fits 200m garden cleanly in int16!)
scale=6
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
   ao=max(0.84,min(1.10,0.90+0.12*max(0.0,min(1.0,(b+0.55)/1.55))))
   cbytes=bytes([max(0,min(255,int(r0*ao))),max(0,min(255,int(g0*ao))),max(0,min(255,int(b0*ao)))])
   key=struct.pack('<3h3b3s2h',*[round(v*1000/scale) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uv.x*500),round(uv.y*500))
   ix.append(verts.setdefault(key,len(verts)))

assert len(verts)<65536, f'Too many verts: {len(verts)}'
(out_dir/'tajMahal.bin').write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
catalog=json.loads((out_dir/'detail8.json').read_text())
catalog['tajMahal']=[0,len(verts),len(ix),scale]
(out_dir/'detail8.json').write_text(json.dumps(catalog))
print('tajMahal',len(verts),len(ix)//3)

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out_dir/'TajMahal.blend'),compress=True)

from mathutils import Vector
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=800;scene.render.resolution_y=600
scene.render.filepath='/Users/alien/.gemini/antigravity/brain/9d10c865-8a8a-4fcc-94f4-9bf97bf4dbcd/scratch/taj-blender.png'
cd=bpy.data.cameras.new('Cam');cd.lens=28
cam=bpy.data.objects.new('Cam',cd);scene.collection.objects.link(cam)
target=Vector((0,0,26))
cam.location=Vector((0,-155,14))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
bpy.ops.render.render(write_still=True)
