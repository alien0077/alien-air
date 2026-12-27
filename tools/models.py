import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from meshkit import *
from wardrobe import clothing,limbs
for v,(name,count,sweep) in enumerate([('bypass',18,.41),('fan16',16,.45),('fan22',22,.33),('fan24',24,.285),('fan38',38,.12)]):
 begin(name,(-2.2*v,0,1.3))
 for i in range(count):
  pts=[];f=[]
  for j in range(10):
   t=j/9;r=.14+t*.647
   for q in range(4):
    a=i*2*pi/count+t*t*sweep+q*(.084+.03*t)*18/count
    pts.append((cos(a)*r,sin(a)*r,-.081+.034*q+.047*t*t-.035*sin(q*pi/3)))
    b=4*j+q
    if j and q:f.append((b-5,b-4,b,b-1))
  part('Swept airfoil %02d'%i,'535e67' if count!=38 else '7b8389',pts,f)
  # Polished erosion shield follows the curved leading edge
  strip=[]
  for j in range(10):
   p,q=pts[j*4:j*4+2]
   for t in (0,.19):
    x,y,z=[a+(b-a)*t for a,b in zip(p,q)]
    strip.append((x,y,z-.002))
  part('Leading edge %02d'%i,chrome,strip,[(j,j+1,j+3,j+2) for j in range(0,18,2)])
 lathe('Titanium spinner',black,0,0,0,[(-.31,.009),(-.29,.056),(-.22,.124),(-.09,.181),(.03,.185)],2,48)
 v=[];f=[]
 for i in range(52):
  t=i/51;a=t*8
  for q in [0,.018]:
   r=.012+t*.135+q;v.append((r*cos(a),r*sin(a),-.32+(.12*(r/.15)**1.7)))
  j=i*2
  if i:f.append((j-2,j-1,j+1,j))
 part('Spinner identification stripe',paint,v,f)
begin('wheel',(2.4,0,1.15))
profile=[(-.355,.54),(-.37,.73),(-.347,.88),(-.29,.97),(-.245,1)]
for a in [-.165,-.054,.054,.165]:profile.extend([(a-.016,1),(a-.012,.961),(a+.012,.961),(a+.016,1)])
lathe('Four groove radial tyre','24272a',0,0,0,profile+[(.245,1),(.29,.97),(.347,.88),(.37,.73),(.355,.54)],0,36)
for side in [-1,1]:
 lathe('Forged hub',chrome,0,0,0,[(side*a,b) for a,b in [(.32,.59),(.382,.57),(.389,.49),(.358,.443),(.38,.21),(.42,.17)]],0,28)
 for i in range(10):
  q=i*pi/5
  lathe('Hub port',black,0,.37*cos(q),.37*sin(q),[(side*.36,.072),(side*.39,.065)],0,8)
  lathe('Lug',chrome,0,.245*cos(q),.245*sin(q),[(side*.38,.035),(side*.41,.034)],0,6)
begin('cab',(6,0,0))
block('Cab shell',paint,0,1.25,0,2.12,.92,2.29,.095)
block('Windshield gasket',black,-.035,2,0,2.03,.95,2.26,.095)
block('Laminated glass',glass,-.022,2,0,2.04,.86,2.28,.11)
block('Roof',paint,-.03,2.49,0,2.13,.16,2.36,.065)
block('Bumper',black,1.069,.73,0,.18,.2,2.39,.052)
block('Intake',black,1.06,1.15,0,.06,.6,1.36)
for i in range(5):block('Louvre',chrome,1.1,.91+i*.11,0,.025,.027,1.27)
for j in [-1,1]:
 for x in [-.94,-.42,.89]:block('Pillar',paint,x,2,1.129*j,.086,.97,.065)
 block('Mirror arm',black,.7,2.22,1.26*j,.043,.034,.35)
 block('Mirror',black,.68,2.06,1.43*j,.112,.32,.21,.04)
 block('Handle',black,-.23,1.42,1.154*j,.22,.044,.045)
 block('Step',chrome,-.56,.62,1.19*j,.8,.09,.23)
 block('Headlamp',paint,1.076,1.05,.88*j,.06,.21,.38)
 block('Signal',yellow,1.078,1.26,.97*j,.06,.078,.21)
 lathe('Beacon',yellow,0,2.57,.78*j,[(0,.092),(.13,.079),(.15,.061)])
for j in [-1,1]:
 block('Wiper base',black,1.006,1.64,.465*j,.035,.039,.76)
 block('Windshield pillar',paint,1.014,2,.973*j,.036,.865,.067)
 block('Cab step lower',black,-.45,.46,1.16*j,.76,.057,.252)
 block('Door line',black,-.416,1.23,1.149*j,.009,.84,.01)
 block('Lower vent',black,-.817,1.24,1.147*j,.28,.27,.017)
 for i in range(4):block('Slats',chrome,-.818,1.14+i*.057,1.159*j,.26,.013,.012)
block('Plate border',paint,1.167,.711,0,.016,.127,.478)
block('Registration',black,1.179,.711,0,.009,.052,.31)
begin('suitcase',(4,3,0))
block('Hard shell','42566c',0,0,0,.84,.44,.62,.066)
for j in [-1,1]:
 block('Binding',black,j*.298,0,0,.04,.45,.63)
 block('Handle mount',black,j*.092,.236,0,.032,.06,.032)
 for k in [-1,1]:block('Corner guard',black,j*.389,-.18,k*.28,.079,.108,.08)
block('Handle',chrome,0,.262,0,.192,.024,.031)
block('Baggage tag',paint,.124,.225,.094,.069,.008,.194)
for idx,(name,shirt,pants,hair) in enumerate([('agent','c1d332',navy,'332d24'),('pilot','edf1f6',navy,'2c2725'),('traveler','47627c','4c555a','443126'),('traveler2','823f32','252531','231d1d')]):
 begin(name,(idx*1.1,3,0))
 lathe('Tailored shirt',shirt,0,0,0,[(.827,.154,.101),(.93,.173,.116),(1.05,.151,.102),(1.25,.177,.116),(1.35,.218,.113),(1.395,.207,.086),(1.435,.094,.068)])
 lathe('Belt',black,0,.904,0,[(0,.18,.118),(.037,.179,.119)])
 lathe('Neck',skin,0,1.38,0,[(0,.068),(.14,.053)])
 lathe('Jaw and cranium',skin,0,1.59,0,[(-.126,.034,.037,.047),(-.105,.058,.071,.024),(-.055,.079,.092,.012),(.013,.084,.1),(.075,.082,.087),(.111,.068,.07),(.135,.035,.029)])
 oval('Hair',hair,0,1.666,-.018,.094,.074,.102)
 oval('Back',hair,0,1.618,-.061,.087,.088,.057)
 oval('Nose',skin,0,1.583,.099,.015,.026,.019)
 oval('Lip','804936',0,1.54,.103,.023,.004,.004)
 for j in [-1,1]:
  oval('Ear',skin,.084*j,1.585,0,.012,.03,.018)
  oval('Eye',black,.034*j,1.611,.091,.012,.005,.007)
  oval('Brow',hair,.034*j,1.628,.089,.021,.004,.007)
  oval('Shoulder',shirt,.197*j,1.334,0,.062,.085,.079)
  if idx==0:
   block('Reflector',paint,.117*j,1.205,.097,.042,.36,.017)
   oval('Ear defenders',black,.097*j,1.596,0,.024,.05,.039)
  if idx==1:
   block('Epaulette',black,.152*j,1.412,0,.095,.013,.063)
   for k in range(3):block('Rank','d8ab46',j*(.139+k*.016),1.421,0,.008,.006,.064)
 if idx==0:
  lathe('Reflective webbing',paint,0,1.07,0,[(0,.161,.116),(.05,.17,.119)])
  oval('Safety cap',yellow,0,1.69,0,.105,.079,.119)
  oval('Visor',yellow,0,1.679,.089,.098,.009,.084)
 if idx==1:
  block('Tie',navy,0,1.21,.118,.048,.387,.015)
  lathe('Headset',black,0,1.61,0,[(-.105,.043),(-.086,.046)],0)
 if idx==3:oval('Ponytail',hair,0,1.539,-.118,.058,.138,.05)
 clothing(idx,shirt,block,lathe,oval)
limbs(begin,block,lathe,oval,navy,black,skin)
begin('leg',(4.65,3,0))
lathe('Slacks',navy,0,0,0,[(-.02,.078,.094),(-.24,.091,.094),(-.443,.064,.081),(-.56,.072,.087),(-.808,.064,.077)])
oval('Shoe',black,0,-.834,.045,.071,.063,.145)
block('Sole',black,0,-.881,.035,.134,.037,.269)

from hardware import hardware
hardware(begin,block,lathe)
from deck_models import build_decks
build_decks(begin,block,lathe,path)
scene.unit_settings.system='METRIC'
# Interleaved, indexed, signed millimetre coordinates and per-corner normals.
blob=bytearray();catalog={}
for name,parts in assets.items():
 verts={};ix=[]
 for me,col in parts:
  me.calc_loop_triangles()
  normals=me.corner_normals
  for tri in me.loop_triangles:
   for l in tri.loops:
    x,y,z=me.vertices[me.loops[l].vertex_index].co;a,b,c=normals[l].vector
    uv=me.uv_layers.active.data[l].uv
    key=struct.pack('<3h3b3s2h',*[round(v*1000) for v in (x,z,-y)],*[round(v*127) for v in (a,c,-b)],bytes.fromhex(col),round(uv.x*1000),round(uv.y*1000))
    ix.append(verts.setdefault(key,len(verts)))
 catalog[name]=[len(blob),len(verts),len(ix)]
 blob.extend(b''.join(verts));blob.extend(struct.pack('<%dH'%len(ix),*ix))
 print(name,len(verts),len(ix)//3)
(path/'parts.bin').write_bytes(blob)
(path/'parts.json').write_text(json.dumps(catalog))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(path/'Alien-Air.blend'),compress=True)
