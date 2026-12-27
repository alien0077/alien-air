"""Independent front panel assemblies. Dimensions are approximate, not engineering drawings."""
from math import sin,cos,pi
import json
def build_decks(begin,block,lathe,path):
 # Display centres, width & height in half-centimetre units; standby/gear stations.
 specs=[
 ('A35K','636d75',[53,139,240,341,427],76,60,188,292,6),
 ('A21X','697489',[61,137,240,343,419],64,57,192,288,5),
 ('A35U','5d6973',[53,139,240,341,427],76,60,188,292,6),
 ('B3XM','605c56',[62,154,263,331,418],76,61,209,209,5),
 ('B37M','5f5c57',[62,154,263,331,418],76,61,209,209,5),
 ('B78X','4d4d4d',[58,151,240,329,422],82,64,240,240,7),
 ('B779','574e47',[55,153,240,327,425],88,66,240,240,8),
 ('B744','796958',[61,137,240,343,419],62,58,190,290,4),
 ('A388','737b83',[55,137,240,343,425],72,61,187,293,7)]
 out=[]
 for idx,(name,base,positions,w,h,ai,gear,slots) in enumerate(specs):
  begin('deck'+name,(-7+idx*2.9,10,1.2))
  charcoal='232629';dark='121619';steel='979d9f'
  def box(label,col,x,y,z,width,height,depth,r=.55):
   block(label,col,(x-240)*.005,(90-y)*.005,z*.005,width*.005,height*.005,depth*.005,r*.005)
  def disk(label,col,x,y,z,rad):
   lathe(label,col,(x-240)*.005,(90-y)*.005,z*.005,[(0,rad*.005),(.003,rad*.005),(.004,rad*.004)],2,10)
  box('Load bearing console',base,240,110,-9,492,166,15,2)
  box('Crash pad',dark,240,17,0,490,32,19,5)
  box('Glareshield lip','383b3e',240,4,7,490,6,11,2)
  box('Auto flight module',base,240,18,11,292,23,7,1.4)
  for side in (-1,1):
   x=240+side*166
   box('EFIS bay',base,x,18,10,37,22,5)
   for j in range(5):
    box('Cooling slot',dark,x,12+j*2.8,13,29,1.2,.7,.2)
   box('Outboard control base',base,240+side*212,18,10,49,22,5)
   box('Structural seam',charcoal,x,153,0,1,62,1)
   for y in (40,112,168):
    for j in (9,90,149,225):
     disk('Quarter turn fastener',steel,240+side*j,y,0,1)
   for j in range(slots):
    box('Ventilation grille',charcoal,240+side*113,124+j*2.4,0,47,1.25,1,.3)
  # Panel edge returns, recessed screw heads, shaped glareshield
  # and panel joints. Family-specific service bays are integrated here.
  airbus=idx in [0,1,2,8]
  for side in [-1,1]:
   for m in range(3):
    box('Glareshield edge',('14181c','373d40','212426')[m],240+side*120,31+m,9-m,240,1.1,3,.25)
   for j in range(2):
    x=240+side*(236-3*j)
    box('Sidewall return',charcoal if j else base,x,108,4-j,3,145,11,.8)
   for j in range(7):
    x=240+side*(34+28*j)
    disk('Lower flange screw',steel,x,169,2,.9)
    box('Recessed slot',dark,x,169,3,1.3,.34,.3,.08)
   box('Panel return',dark,240+side*120,161,2,241,2,3)
   for j in range(3):
    x=240+side*(174+20*j)
    for k in range(11):
     a=pi*(.83+k*.134)
     disk('Engraved index','d4d2be',x+7.4*cos(a),129+7.4*sin(a),2,.39 if k%5 else .65)
   x=240+side*166
   box('Caution and warning bezel',dark,x,18,14,36,17,2)
   for j in (-1,1):
    box('Master alert lens','541710' if j<0 else '534126',x+8.5*j,18,16,15.2,13,2)
   for j in range(3):
    box('Lighting channel',charcoal,240+side*133,150+2*j,0,97,1,1)
  # Additional real estate reflects the available space between the displays.
  if idx==7:
   for y in [80,101]:
    disk('Standby rim',steel,190,y,4,10)
    disk('Standby glass',dark,190,y,5,9.2)
  if idx in [3,4]:
   for i in range(3):
    box('ISFD auxiliary switch',charcoal,195+i*14,114,4,11,6,2)
  if idx in [5,6]:
   for side in [-1,1]:
    box('Lower centre rail',dark,240+side*43,131,3,2,55,4)
    for j in range(6):
     box('Display selector mounting',charcoal,240+side*25,48+10*j,3,24,9,3)
  if airbus:
   for j in range(2):
    box('Landing gear annunciator strip',dark,gear,51+j*9,4,18,8,4)
  layout=[(11,4),(10,3),(13,4),(9,3),(8,3),(12,5),(14,5),(15,4),(16,5)][idx]
  for j in range(layout[0]):
   for side in [-1,1]:
    box('Footwell grille',charcoal,240+side*(81+j*layout[1]),174,1,1.6,8,2)
  screens=[]
  for j,x in enumerate(positions):
   width,height=w,h
   y=75
   if idx in [3,4] and j in [2,3]:width=61
   if idx in [5,6] and j==2:y=132;width=78;height=44
   if idx in [1,7] and j==2:y=72
   if idx==7 and j!=2:y=77
   screens.append([x-width/2,y-height/2,width,height])
   box('Display housing',charcoal,x,y,2,width+7,height+9,6,1.1)
   box('Recess',dark,x,y,5,width+3,height+3,2)
   for sign in [-1,1]:
    for dy in [-1,1]:disk('Bezel screw','787772',x+sign*(width/2+2),y+dy*(height/2+2),5,.58)
   for u in range(4):box('Softkey',base,x-12+8*u,y+height*.5+2.9,5.6,6,1.5,1,.25)
  box('Standby instrument bezel',charcoal,ai,57,3,23,23,6)
  box('Gear handle slot',dark,gear,93,4,10,29,8)
  for j in range(3):box('Gear status bezel',charcoal,gear-9,85+j*6,2,6,4,3)
  for side in [-1,1]:
   for j in range(3):
    x=240+side*(174+20*j)
    disk('Selector recess',dark,x,129,1,6)
    disk('Selector edge',steel,x,129,2,4.6)
    disk('Selector cap','53585b',x,129,3,3.6)
    box('Index','dedcca',x,126,4,.65,3,.7)
  # Integral type placard and variant-specific fastener pattern.
  box('Type identification plate',dark,240,37,1,44,6,2)
  for j in (-1,1):disk('Plate screw',steel,240+19*j,37,2,.57+idx*.025)
  out.append(dict(id=name,screens=screens,ai=ai,gear=gear))
 (path/'decks.json').write_text(json.dumps(out,separators=(',',':')))
