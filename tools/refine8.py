"""Separate Blender source for high detail meshes. All dimensions are game estimates."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from meshkit import *
from math import pi,sin,cos,exp,sqrt
from mathutils import Vector
def tube(name,col,p,q,r,t=None,n=9):
 a,b=Vector(p),Vector(q)
 f=(b-a).normalized();u=f.orthogonal().normalized();v=f.cross(u)
 vs=[tuple(x+(u*cos(i*2*pi/n)+v*sin(i*2*pi/n))*radius) for x,radius in [(a,r),(b,t or r)] for i in range(n)]
 part(name,col,vs,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def annulus(label,col,r,z,t,h,n=80):
 vs=[];faces=[]
 for j in range(n):
  a=2*pi*j/n
  for x,y in [(r,z),(r+t,z),(r+t,z+h),(r,z+h)]:
   vs.append((x*sin(a),x*cos(a),y))
  for k in range(4):
   i=4*j+k;l=4*j+(k+1)%4
   faces.append((i,l,(l+4)%(4*n),(i+4)%(4*n)))
 part(label,col,vs,faces)
begin('inlet',(0,0,3))
for i in range(14):
 z=-1.486+i*.024
 annulus('Acoustic liner','3d4449' if i%3 else '33383e',.786,z,.029,.024,72)
for j in range(32):
 a=j*2*pi/32
 tube('Liner splice','676e73',(.784*sin(a),.784*cos(a),-1.47),(.784*sin(a),.784*cos(a),-1.16),.003,n=5)
for z,r in [(-1.4,.986),(-1.02,1.002),(-.2,1.001),(.27,.994),(.704,.912)]:
 annulus('Cowl seam','25303b',r-.004,z,.006,.007)
for sign in (-1,1):
 for j in range(4):
  z=-.94+.31*j
  block('Access recess','1d2931',sign*.984,-.22,z,.012,.061,.128,.004)
  block('Flush latch','acafb1',sign*.993,-.22,z,.008,.032,.083,.003)
  block('Release','b64125',sign*.998,-.22,z+.039,.004,.028,.018,.002)
for z,r in [(1.11,.605),(1.256,.578),(1.43,.543),(1.494,.529)]:
 annulus('Hot section','6b6662',r-.01,z,.012,.015)
for i in range(32):
 a=2*pi*i/32
 tube('Exhaust strake','59595b',(.62*cos(a),.62*sin(a),1.05),(.52*cos(a),.52*sin(a),1.51),.009,.004,6)
begin('torqueLink',(4,0,2))
for y,r,h,col in [(.12,.17,.44,'afb6bb'),(.57,.185,.085,'4f555a'),(.66,.165,.275,'85898a'),(.94,.188,.081,'b2b9bb')]:
 lathe('Oleo collar',col,0,y,0,[(0,r),(.015,r+.012),(h-.012,r+.012),(h,r)],1,24)
for d in [-1,1]:
 for y in [.12,.91]:
  tube('Torque scissors','89969d',(d*.12,y,.06),(d*.07,.55,.46),.065,.051)
  tube('Hub fastener','414449',(d*.19,y,.08),(d*.22,y,.08),.065)
 for z in [-.05,.05]:
  for a,b in zip([(.05,.12),(.28,.21),(.64,.22),(1,.214)],[(.28,.21),(.64,.22),(1,.214),(1.47,.196)]):
   tube('Hydraulic brake line','23272b',(a[1]*d,a[0],z),(b[1]*d,b[0],z),.014)
tube('Pivot axle','b7b4af',(-.14,.55,.46),(.14,.55,.46),.073)
# Great Sphinx of Giza: authentic monolithic limestone proportions, wide flared Nemes headdress,
# serene eroded portrait (flat broken nose), sleek recumbent lion anatomy, curled tail, and Dream Stele.
begin('limestone',(38,0,0))
def lerp(a,b,t):return a+(b-a)*t
def smoothstep(a,b,x):
 t=max(0.0,min(1.0,(x-a)/(b-a)))
 return t*t*(3-2*t)
def clamp(x,a,b):return max(a,min(b,x))
def strata(y,x=0.0,z=0.0,amp=1.0):
 # Characteristic Giza horizontal sedimentary limestone erosion bands (Member II softer beds).
 band=(.14*sin(y*3.2+.25*sin(z*.16))
  +.09*sin(y*7.4+sin(x*.28+z*.11))
  -.16*exp(-((y-3.4)/1.15)**2)
  -.12*exp(-((y-6.2)/.95)**2)
  -.14*exp(-((y-9.1)/.8)**2)
  +.035*sin(z*.9+x*.75)*cos(y*4.3))
 return band*amp
def loft_sections(name,sections,n,col,deform=None,cap_bottom=True,cap_top=True):
 vs=[];faces=[]
 for j,sec in enumerate(sections):
  row=[]
  for i in range(n):
   a=2*pi*i/n
   p=sec(a,j)
   if deform:p=deform(p,a,j)
   row.append(p)
  vs.extend(row)
  if j:
   for i in range(n):
    p=n*j+i;q=n*j+(i+1)%n
    faces.append((p-n,q-n,q,p))
 if cap_bottom:faces.append(tuple(range(n-1,-1,-1)))
 if cap_top:faces.append(tuple(range(len(vs)-n,len(vs))))
 part(name,col,vs,faces)

def super_ellipse(a,rx,rz,p=2.2):
 ca,sa=cos(a),sin(a)
 x=rx*(abs(sa)**(2/p))*(1 if sa>=0 else -1)
 z=rz*(abs(ca)**(2/p))*(1 if ca>=0 else -1)
 return x,z

# 1. Stepped limestone plinth / paved enclosure floor directly under the Sphinx.
block('Foundation slab','c9b086',0,-.55,1.5,24.5,1.15,74.0,.28)
block('Forecourt pavement','ccb389',0,-.22,25.0,18.2,.52,25.0,.18)

# 2. Main recumbent lion torso: long, low, regal feline spine curving from chest to narrow waist to haunches.
torso_z=[-31.0,-28.0,-24.0,-19.0,-14.0,-9.0,-4.0,1.0,6.0,10.5,14.0,16.5]
torso_secs=[]
for idx,z in enumerate(torso_z):
 # Width, crown height, bottom y, superellipse sharpness
 if z<-26:
  t=smoothstep(-31.0,-24.0,z)
  w=lerp(3.2,8.4,t);h=lerp(2.4,9.1,t);yb=-.2
 elif z<-14:
  t=smoothstep(-24.0,-14.0,z)
  w=lerp(8.4,6.9,t);h=lerp(9.1,8.1,t);yb=-.2
 elif z<2:
  t=smoothstep(-14.0,2.0,z)
  w=lerp(6.9,7.6,t);h=lerp(8.1,9.0,t);yb=-.2
 elif z<11:
  t=smoothstep(2.0,11.0,z)
  w=lerp(7.6,8.2,t);h=lerp(9.0,10.1,t);yb=-.2
 else:
  t=smoothstep(11.0,16.5,z)
  w=lerp(8.2,4.4,t);h=lerp(10.1,8.4,t);yb=-.2
 def make_sec(z=z,w=w,h=h,yb=yb):
  def sec(a,j):
   # Cross-section in X-Y plane along spine Z
   sa,ca=sin(a),cos(a)
   # Wider, flatter lion base on ground; slightly flattened broad feline back
   if ca<0:
    y=yb+(1+ca)*.24*h
    x=sa*w*lerp(1.06,.96,1+ca)
   else:
    y=yb+.24*h+(ca**.78)*.76*h
    x=sa*w*(1.0-.16*ca*ca)
   # Flatten back spine slightly for authentic Sphinx profile
   y=min(y,h-.28+.22*(1-abs(sa)))
   e=strata(y,x,z,amp=.82)
   # Stronger erosion along middle waist/chest strata
   waist=exp(-((z+8.0)/11.0)**2)
   x+=e*(.85+.55*waist)*(1 if x>=0 else -1)*smoothstep(.3,3.5,abs(x))
   y+=.09*sin(z*.42+x*.22)
   return (x,y,z)
  return sec
 torso_secs.append(make_sec())
loft_sections('Carved lion body',torso_secs,72,'c8a472')

# 3. Staggered 3D ashlar limestone repair masonry blocks along BOTH lower flanks (real stepped relief & tone variation).
def shade_hex(base,factor):
 r,g,b=bytes.fromhex(base)
 return f"{max(0,min(255,int(r*factor))):02x}{max(0,min(255,int(g*factor))):02x}{max(0,min(255,int(b*factor))):02x}"
import random
rng=random.Random(2680)
for side in (-1,1):
 for course,y0,h_c,x_off,z_start,z_end in [
  (0,0.42,0.92,8.18,-23.5,11.5),
  (1,1.34,0.88,7.92,-22.0,10.5),
  (2,2.22,0.82,7.62,-20.0,9.2),
  (3,3.04,0.76,7.32,-16.5,7.5),
 ]:
  z=z_start+(course%2)*1.1
  while z<z_end:
   bl=rng.uniform(1.9,3.2)
   if z+bl>z_end:bl=z_end-z
   if bl<0.8:break
   # Ground-contact AO darkening on lower courses + slight weathered block variation
   ao=0.72+0.09*course+rng.uniform(-0.08,0.08)
   col=shade_hex('dbc296',ao)
   jit=rng.uniform(-0.14,0.14)
   block('Repair block',col,side*(x_off+jit),y0,z+bl/2,1.15,h_c-0.06,bl-0.08,.07)
   z+=bl

# 3b. Subtle carved ground-contact apron blocks along the outer edges of the forepaws (breaks up straight CG lines)
for side in (-1,1):
 z=17.5
 while z<35.0:
  bl=rng.uniform(2.2,3.8)
  col=shade_hex('cdb082',0.78+rng.uniform(-0.07,0.07))
  block('Paw repair block',col,side*(7.65+rng.uniform(-.15,.15)),0.48,z+bl/2,1.1,0.92,bl-.09,.07)
  z+=bl

# 4. Folded hind haunches (left & right) + lion tail curled gracefully forward around the right haunch (+x).
for side in (-1,1):
 hz=[-30.5,-27.0,-23.0,-18.5,-14.5]
 hsecs=[]
 for z in hz:
  t=clamp((z+30.5)/16.0,0.0,1.0)
  rx=lerp(2.4,4.0,sin(t*pi))+.8
  ry=lerp(2.0,6.2,sin(t*pi*.88))
  cx=side*lerp(4.6,6.4,sin(t*pi))
  def make_h(z=z,rx=rx,ry=ry,cx=cx):
   def sec(a,j):
    x=cx+rx*sin(a)
    y=max(-.1,ry*(.5+.5*cos(a)))
    e=strata(y,x,z,amp=.65)
    return (x+e*.55*sin(a),y,z)
   return sec
  hsecs.append(make_h())
 loft_sections('Hind haunch',hsecs,42,'c39e6b')

# Iconic curled tail wrapping around right/south haunch
tail_pts=[]
for k in range(22):
 u=k/21.0
 ang=lerp(-.1,1.72,u)
 x=lerp(2.2,9.15,smoothstep(0,.55,u))-.35*smoothstep(.65,1.0,u)
 z=-30.4+lerp(0.0,17.2,u**1.12)
 y=lerp(2.8,1.55,u)+.35*sin(u*pi*1.2)
 r=lerp(.95,.62,u)+.35*smoothstep(.82,1.0,u)
 tail_pts.append((x,y,z,r))
tail_secs=[]
for k,(cx,cy,cz,r) in enumerate(tail_pts):
 def make_t(cx=cx,cy=cy,cz=cz,r=r):
  def sec(a,j):
   return (cx+r*sin(a),max(.05,cy+r*.72*cos(a)),cz+r*.42*cos(a))
  return sec
 tail_secs.append(make_t())
loft_sections('Curled tail',tail_secs,24,'be9a67')

# 5. Sleek crouched feline forelegs extending forward (+Z) with squared-off masonry paws & subtle toes.
for side in (-1,1):
 fz=[8.5,12.5,16.5,21.5,26.5,31.5,35.2,37.0]
 fsecs=[]
 for z in fz:
  if z<16.5:
   t=smoothstep(8.5,16.5,z)
   cx=side*lerp(5.2,5.3,t);rx=lerp(3.25,2.75,t);ry=lerp(6.4,3.4,t)
  elif z<31.5:
   t=smoothstep(16.5,31.5,z)
   cx=side*5.35;rx=lerp(2.75,2.45,t);ry=lerp(3.4,2.45,t)
  elif z<35.2:
   t=smoothstep(31.5,35.2,z)
   cx=side*5.35;rx=lerp(2.45,2.85,t);ry=lerp(2.45,1.88,t)
  else:
   t=smoothstep(35.2,37.0,z)
   cx=side*5.35;rx=lerp(2.85,2.15,t);ry=lerp(1.88,.85,t)
  def make_f(z=z,cx=cx,rx=rx,ry=ry):
   def sec(a,j):
    ca,sa=cos(a),sin(a)
    px,py=sa*rx,ry*(.18+.82*max(-.2,ca))
    # Squared-off sculpted limestone sides
    if abs(sa)>.35:px=lerp(px,rx*(1 if sa>0 else -1),.22)
    e=strata(max(0,py),cx+px,z,amp=.48)
    return (cx+px+e*.32*sa,max(-.1,py),z)
   return sec
  fsecs.append(make_f())
 loft_sections('Foreleg',fsecs,40,'d4b888')
 # Forepaw outer repair stone base & 4 articulated stone toes (low, wide, Egyptian monumental style)
 block('Paw plinth','d8be90',side*5.35,.32,35.2,6.05,.72,6.0,.14)
 for j in range(4):
  tx=side*5.35+(j-1.5)*1.38
  oval('Carved toe','d1b381',tx,.88,36.6,.60,.74,1.95)
 # Slight breastplate chest step between the forelegs
block('Chest apron','c7a371',0,4.6,12.8,7.4,7.8,4.6,.35)

# 6. Dream Stele of Thutmose IV standing cleanly between the forepaws (authentic granite-tinted rounded slab).
block('Dream stele base','9c7d5a',0,.35,19.4,3.1,.7,1.4,.08)
block('Dream stele','8a5d47',0,2.25,19.4,2.35,3.2,.48,.09)
stele_top=[]
for k in range(13):
 ang=pi*k/12
 stele_top.append((1.17*cos(ang),3.85+.72*sin(ang),19.4))
# Extrude rounded arch top front/back
sv=[(x,y,z+.24) for x,y,z in stele_top]+[(x,y,z-.24) for x,y,z in stele_top]
sf=[tuple(range(13)),tuple(range(25,12,-1))]+[(i,i+1,13+i+1,13+i) for i in range(12)]
part('Dream stele arch','8a5d47',sv,sf,True)

# 7. Narrower weathered neck supporting the royal head (classic Great Sphinx undercut silhouette).
neck_levels=[
 (8.4,5.6,4.8,9.8),
 (9.9,4.35,4.15,10.2),
 (11.1,3.35,3.6,10.7),
 (12.2,2.85,3.2,11.0),
 (13.2,2.75,2.95,11.2),
]
neck_secs=[]
for y,rx,rz,zc in neck_levels:
 def make_n(y=y,rx=rx,rz=rz,zc=zc):
  def sec(a,j):
   x,z=super_ellipse(a,rx,rz,2.2)
   z+=zc
   e=strata(y,x,z,amp=.75)
   return (x+e*.5*sin(a),y,z+e*.38*cos(a))
  return sec
 neck_secs.append(make_n())
loft_sections('Eroded neck',neck_secs,56,'ba9563')

# 8. ICONIC WIDE FLARED NEMES ROYAL HEADDRESS (cleanly seated behind the portrait, crisp continuous pleats).
nemes_levels=[
 # (y, half_width, depth_back, z_center, squareness)
 (10.3,5.15,2.55,9.35,3.4),
 (11.8,5.45,2.85,9.45,3.2),
 (13.2,6.05,3.25,9.65,3.1),
 (14.6,6.65,3.60,9.80,3.0),
 (15.8,6.85,3.75,9.90,3.0),
 (17.0,6.45,3.85,9.85,3.1),
 (18.1,5.55,3.80,9.75,3.2),
 (19.0,4.35,3.50,9.65,3.4),
 (19.65,3.05,2.95,9.60,3.4),
 (19.95,1.70,1.95,9.55,3.2),
]
nemes_secs=[]
for y,rx,rz,zc,p in nemes_levels:
 def make_nm(y=y,rx=rx,rz=rz,zc=zc,p=p):
  def sec(a,j):
   ca,sa=cos(a),sin(a)
   x,z=super_ellipse(a,rx,rz,p)
   if ca>0:z*=0.58
   else:z*=1.18
   z-=0.85*(abs(sa)**1.45)
   # Continuous crisp sculpted horizontal Nemes pleats across the flared wings
   pleat=.13*sin(y*6.8)*smoothstep(.25,.75,abs(sa))
   e=strata(y,x,zc+z,amp=.20)
   return (x+pleat*(1 if sa>=0 else -1)+e*.18*sa,y,zc+z+e*.18*ca+.10*pleat*max(0,ca))
  return sec
 nemes_secs.append(make_nm())
loft_sections('Nemes headdress',nemes_secs,96,'c9a672')

# Draped Nemes chest lappets (two flat pleated flaps framing the neck and resting on shoulders)
for side in (-1,1):
 lappet_secs=[]
 for y,cx,hw,cz in [(8.1,side*3.65,1.38,11.95),(10.2,side*3.85,1.44,11.88),(12.4,side*4.05,1.52,11.72),(14.4,side*4.15,1.56,11.55)]:
  def make_lp(y=y,cx=cx,hw=hw,cz=cz):
   def sec(a,j):
    x,z=super_ellipse(a,hw,.82,3.6)
    pleat=.11*sin(y*7.4)
    return (cx+x,y,cz+z+pleat*max(0,cos(a)))
   return sec
  lappet_secs.append(make_lp())
 loft_sections('Nemes lappet',lappet_secs,36,'c49f6b')

# Clean rear Nemes pigtail descending down the back of the neck
tube('Nemes queue','b99562',(0,15.5,6.6),(0,9.8,7.1),1.15,.82,12)

# 9. HIGH-RELIEF OLD KINGDOM GREAT SPHINX PORTRAIT (broad square brow, carved eye sockets, broken nose scar, serene lips).
def g2(x,y,x0,y0,wx,wy):return exp(-((abs(x)-x0)/wx)**2-((y-y0)/wy)**2)
def seg_d(x,y,ax,ay,bx,by):
 dx,dy=bx-ax,by-ay
 t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-6),0.0,1.0)
 return sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2)

face_levels=[]
for k in range(38):
 u=k/37.0
 y=lerp(12.6,19.35,u)
 # Authentic Old Kingdom square-oval skull profile tucking cleanly under the Nemes crown
 if u<0.20:
  t=u/0.20;rx=lerp(1.38,2.18,t**0.72);rz=lerp(1.65,2.45,t**0.72);zc=lerp(12.15,12.50,t)
 elif u<0.74:
  t=(u-0.20)/0.54;rx=lerp(2.18,2.80,sin(t*pi*0.72));rz=lerp(2.45,2.76,sin(t*pi*0.75));zc=lerp(12.50,12.55,t)
 else:
  t=(u-0.74)/0.26;rx=lerp(2.74,1.35,t**1.65);rz=lerp(2.68,1.25,t**1.65);zc=lerp(12.55,11.65,t)
 face_levels.append((y,rx,rz,zc))

face_secs=[]
for y,rx,rz,zc in face_levels:
 def make_fc(y=y,rx=rx,rz=rz,zc=zc):
  def sec(a,j):
   ca,sa=cos(a),sin(a)
   x=rx*(abs(sa)**0.90)*(1 if sa>=0 else -1)
   z=zc+rz*ca
   if ca>0.02:
    front=smoothstep(0.02,0.45,ca)
    ax=abs(x)
    # 1. Flush royal Nemes forehead headband ridge curving cleanly across upper brow
    brow_band=0.18*smoothstep(17.65,17.88,y)*smoothstep(18.50,18.24,y)
    # Eroded uraeus (royal cobra) remnant centered on forehead band
    uraeus=0.28*exp(-(ax/0.30)**2-((y-18.14)/0.40)**2)
    # 2. Broad straight horizontal brow ridge (Old Kingdom signature)
    brow_d=seg_d(ax,y,0.16,16.82,1.88,16.74)
    brow=0.34*exp(-(brow_d/0.26)**2)
    # 3. Recessed calm almond eye sockets
    socket=-0.38*g2(x,y,1.06,16.16,0.70,0.36)
    # 4. Sculpted eyeball + carved upper & lower eyelids
    eyeball=0.24*g2(x,y,1.06,16.16,0.46,0.18)
    upper_lid=0.21*exp(-(seg_d(ax,y,0.62,16.22,1.50,16.20)/0.08)**2)
    lower_lid=0.15*exp(-(seg_d(ax,y,0.68,16.05,1.44,16.07)/0.07)**2)
    wing=0.08*exp(-(seg_d(ax,y,1.48,16.19,1.86,16.17)/0.055)**2)
    # 5. High, broad protruding cheekbones + smooth lower cheek transition
    cheek=0.40*g2(x,y,1.46,15.32,0.74,0.56)-0.12*g2(x,y,1.50,14.28,0.58,0.48)
    # 6. AUTHENTIC BROKEN NOSE: projecting narrow bridge ending in a clean flat vertical triangular scar
    nose_bridge=0.34*exp(-(ax/0.28)**2-((y-16.24)/0.54)**2)*smoothstep(15.70,16.12,y)
    scar_w=lerp(0.46,0.24,clamp((y-15.00)/0.92,0.0,1.0))
    scar=-0.22*exp(-(ax/scar_w)**2-((y-15.44)/0.44)**2)*smoothstep(14.92,15.08,y)*smoothstep(16.02,15.80,y)
    nostril=0.08*g2(x,y,0.48,15.02,0.20,0.12)
    # 7. Subtle philtrum groove beneath nose
    philtrum=-0.08*exp(-(ax/0.16)**2-((y-14.68)/0.22)**2)
    # 8. Calm, serene, enigmatic Old Kingdom lips (balanced width & relief)
    lip_w=0.90
    upper_lip=0.22*exp(-(seg_d(ax,y,0.0,14.34,lip_w*0.92,14.39)/0.14)**2)
    mouth_crease=-0.24*exp(-(seg_d(ax,y,0.0,14.18,lip_w,14.25)/0.065)**2)
    lower_lip=0.22*exp(-(seg_d(ax,y,0.0,13.99,lip_w*0.85,14.05)/0.15)**2)
    # 9. Labiomental dip & firm square carved Egyptian chin
    chin_dip=-0.16*exp(-(ax/0.54)**2-((y-13.70)/0.17)**2)
    chin=0.30*exp(-(ax/0.72)**2-((y-13.26)/0.38)**2)
    relief=(brow_band+uraeus+brow+socket+eyeball+upper_lid+lower_lid+wing
            +cheek+nose_bridge+scar+nostril+philtrum+upper_lip+mouth_crease+lower_lip+chin_dip+chin)
    z+=front*relief
   z+=0.018*sin(y*9.2+x*1.8)*cos(x*4.5)
   return (x,y,z)
  return sec
 face_secs.append(make_fc())
loft_sections('Carved portrait',face_secs,128,'d4b482')

# Large flat carved Egyptian ears tucked flush against the temples
for side in (-1,1):
 oval('Carved ear','c8a572',side*2.64,15.72,11.65,.34,1.14,.58)

# 10. Low stepped quarry rock ledges framing the base of the sunken enclosure so it sits in bedrock.
for side in (-1,1):
 block('Side quarry floor','c0a274',side*13.8,-.65,2.0,6.5,1.05,68.0,.25)

# Write independent compressed-on-build chunks using the existing indexed layout.
catalog=json.loads((path/'detail8.json').read_text())
for name,parts in assets.items():
 scale=2 if name=='limestone' else 1
 verts={};ix=[]
 for me,col in parts:
  me.calc_loop_triangles()
  normals=me.corner_normals
  for tri in me.loop_triangles:
   for l in tri.loops:
    x,y,z=me.vertices[me.loops[l].vertex_index].co;a,b,c=normals[l].vector
    uv=me.uv_layers.active.data[l].uv
    r0,g0,b0=bytes.fromhex(col)
    if name=='limestone':
     # Baked gentle vertical ambient occlusion (compensated for sRGB->linear vertex color decode).
     up_ao=0.86+0.14*max(0.0,min(1.0,(b+0.55)/1.55))
     ground_ao=0.82+0.18*max(0.0,min(1.0,(y+0.2)/3.5))
     chin_ao=1.0-0.18*exp(-((y-11.2)/1.8)**2-((z-11.2)/2.6)**2)
     bleach=1.0+0.12*max(0.0,min(1.0,(y-12.5)/6.5))*max(0.0,b)
     k_ao=max(0.70,min(1.18,up_ao*ground_ao*chin_ao*bleach))
     cbytes=bytes([max(0,min(255,int(r0*k_ao))),max(0,min(255,int(g0*k_ao))),max(0,min(255,int(b0*k_ao)))])
    else:
     cbytes=bytes.fromhex(col)
    key=struct.pack('<3h3b3s2h',*[round(v*1000/scale) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],cbytes,round(uv.x*500),round(uv.y*500))
    ix.append(verts.setdefault(key,len(verts)))
 assert len(verts)<65536
 catalog[name]=[0,len(verts),len(ix),scale]
 (path/(name+'.bin')).write_bytes(b''.join(verts)+struct.pack('<%dH'%len(ix),*ix))
 print(name,len(verts),len(ix)//3)
(path/'detail8.json').write_text(json.dumps(catalog))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(path/'Refinement.blend'),compress=True)
