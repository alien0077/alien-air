"""Independent front panel assemblies with family-distinct display layouts and colors."""
from math import sin,cos,pi
import json

def build_decks(begin,block,lathe,path):
 # Family-distinct specs:
 # (id, baseHex, glareshieldHex, screens[[x,y,w,h]*5], ai, gear, slots, style)
 # Coordinates in 480x180 half-centimetre units.
 specs=[
  # 0: A350-1000 — sleek cool blue-slate, 5 wide flush LCDs + dual outer OIS frames
  ('A35K','505f6e','182028',[
    [16,42,79,66],[101,42,79,66],[202,42,76,66],[300,42,79,66],[385,42,79,66]
  ],189,291,6,'a350'),
  # 1: A321XLR — classic pale Airbus blue-grey, small thick-bezel SQUARE CRTs + tall center stack
  ('A21X','64788c','20272e',[
    [28,50,56,56],[100,50,56,56],[212,42,56,54],[324,50,56,56],[396,50,56,56]
  ],180,300,5,'a320'),
  # 2: A350-1000 ULR — deeper oceanic slate-teal, flush wide glass
  ('A35U','3d4f5c','131b22',[
    [16,42,79,66],[101,42,79,66],[202,42,76,66],[300,42,79,66],[385,42,79,66]
  ],189,291,7,'a350'),
  # 3: Boeing 737 MAX 10 — dark gunmetal-brown, 4 MASSIVE panoramic displays, NO center display!
  ('B3XM','5a5248','1f1c19',[
    [12,44,94,65],[112,44,94,65],[274,44,48,65],[326,44,48,65],[380,44,88,65]
  ],240,240,5,'b737'),
  # 4: Boeing 737 MAX 7 — cooler slate-brown, 4 MASSIVE panoramic displays, NO center display!
  ('B37M','4d4c49','1b1b19',[
    [12,44,94,65],[112,44,94,65],[274,44,48,65],[326,44,48,65],[380,44,88,65]
  ],240,240,4,'b737'),
  # 5: Boeing 787-10 — matte carbon-graphite Dreamliner deck, flush tall widescreens + wide lower MFD
  ('B78X','333840','111419',[
    [14,42,88,66],[108,42,88,66],[192,114,96,42],[284,42,88,66],[378,42,88,66]
  ],240,240,7,'b787'),
  # 6: Boeing 777-9 — warm Boeing desert-taupe/bronze, GIANT edge-to-edge Pro Line Fusion screens
  ('B779','746350','251f19',[
    [9,40,94,68],[107,40,94,68],[186,113,108,43],[279,40,94,68],[377,40,94,68]
  ],240,240,8,'b779'),
  # 7: Boeing 747-400 — classic 1989 warm tan-brown, small square CRTs + 4-engine EICAS + round standbys
  ('B744','7e6750','292119',[
    [28,50,58,56],[100,50,58,56],[208,43,64,58],[322,50,58,56],[394,50,58,56]
  ],182,298,4,'b747'),
  # 8: Airbus A380-800 — bright cool silver-slate, TALL portrait LCDs + outer OIS bays + 4-engine ECAM
  ('A388','76828e','232a31',[
    [22,39,66,74],[96,39,66,74],[207,39,66,74],[318,39,66,74],[392,39,66,74]
  ],184,296,7,'a380'),
 ]
 out=[]
 for idx,(name,base,crash,scr_rects,ai,gear,slots,style) in enumerate(specs):
  begin('deck'+name,(-7+idx*2.9,10,1.2))
  charcoal='1d2126' if style in ('a350','a320','a380','b787') else '23201c'
  dark='0d1014' if style in ('a350','a320','a380','b787') else '12100e'
  steel='9ca3a8' if style in ('a350','a320','a380','b787') else 'a69c8e'
  accent='3c7c8c' if style=='b787' else ('8c7352' if style=='b779' else ('4c6e8f' if style=='a350' else charcoal))
  def box(label,col,x,y,z,width,height,depth,r=.55):
   block(label,col,(x-240)*.005,(90-y)*.005,z*.005,width*.005,height*.005,depth*.005,r*.005)
  def disk(label,col,x,y,z,rad):
   lathe(label,col,(x-240)*.005,(90-y)*.005,z*.005,[(0,rad*.005),(.003,rad*.005),(.004,rad*.004)],2,10)

  # Main console slab & glareshield
  box('Load bearing console',base,240,110,-9,492,166,15,2)
  box('Crash pad',crash,240,17,0,490,32,19,5)
  box('Glareshield lip',accent if style in ('a350','b787') else '383b3e',240,4,7,490,6,11,2)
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
   for m in range(3):
    box('Glareshield edge',('14181c',accent,'212426')[m],240+side*120,31+m,9-m,240,1.1,3,.25)
   for j in range(2):
    sx=240+side*(236-3*j)
    box('Sidewall return',charcoal if j else base,sx,108,4-j,3,145,11,.8)
   for j in range(7):
    sx=240+side*(34+28*j)
    disk('Lower flange screw',steel,sx,169,2,.9)
    box('Recessed slot',dark,sx,169,3,1.3,.34,.3,.08)
   box('Panel return',dark,240+side*120,161,2,241,2,3)
   for j in range(3):
    sx=240+side*(174+20*j)
    for k in range(11):
     a=pi*(.83+k*.134)
     disk('Engraved index','d4d2be',sx+7.4*cos(a),129+7.4*sin(a),2,.39 if k%5 else .65)
   box('Caution and warning bezel',dark,x,18,14,36,17,2)
   for j in (-1,1):
    box('Master alert lens','541710' if j<0 else '534126',x+8.5*j,18,16,15.2,13,2)
   for j in range(3):
    box('Lighting channel',charcoal,240+side*133,150+2*j,0,97,1,1)

  # Family-specific signature hardware features
  if style=='a350':
   # Signature A350 flush side OIS framing rails & center portrait strip
   for side in (-1,1):
    box('A350 OIS trim',accent,240+side*231,74,5,5,74,3,.6)
   box('A350 center divider',dark,240,115,3,10,48,3)
  elif style=='a320':
   # Classic A320 lower System Display (SD) dummy bezel directly beneath upper ECAM
   box('A320 lower SD bezel',charcoal,240,126,2,62,40,6,1.2)
   box('A320 lower SD recess',dark,240,126,5,54,32,2)
   box('A320 ECAM CP',charcoal,240,152,3,62,12,4)
  elif style=='b737':
   # Iconic 737 MAX solid narrow center pillar — NO center screen!
   box('737 center pillar',base,240,76,2,54,82,5,1.2)
   box('737 pillar trim',charcoal,240,76,4,44,74,2)
   for i in range(3):
    box('ISFD auxiliary switch',charcoal,219+i*21,121,4,15,8,2)
  elif style=='b787':
   # Sleek 787 dark carbon MFD flankers
   for side in (-1,1):
    box('787 MFD rail',dark,240+side*48,133,3,3,52,4)
    for j in range(6):
     box('Display selector mounting',charcoal,240+side*25,48+10*j,3,26,8.5,3)
  elif style=='b779':
   # 777X warm taupe flanking rails + prominent WTIP/MFD selector banks
   for side in (-1,1):
    box('777X MFD rail',accent,240+side*52,134,3,3,54,4)
    for j in range(6):
     box('Display selector mounting','383028',240+side*25,48+10*j,3,26,8.5,3)
  elif style=='b747':
   # Classic 747-400 stacked twin analog standby dials + lower EICAS bezel
   for y in [78,101]:
    disk('Standby rim',steel,182,y,4,10.5)
    disk('Standby glass',dark,182,y,5,9.5)
   box('747 lower EICAS bezel',charcoal,240,126,2,70,38,6,1.2)
   box('747 lower EICAS glass',dark,240,126,5,62,30,2)
  elif style=='a380':
   # A380 tall outer OIS side strips + lower center mailbox/ECAM stack
   for side in (-1,1):
    box('A380 OIS strip',charcoal,240+side*228,76,3,10,72,5,1)
    box('A380 OIS glass',dark,240+side*228,76,5,6,64,2)
   box('A380 lower mail bezel',charcoal,240,126,2,72,30,5,1)
   box('A380 lower mail glass',dark,240,126,5,64,22,2)

  # Airbus gear annunciator strip
  if style in ('a350','a320','a380'):
   for j in range(2):
    box('Landing gear annunciator strip',dark,gear,51+j*9,4,18,8,4)

  # Footwell grilles
  fw=[(11,4),(10,3),(13,4),(9,3),(8,3),(12,5),(14,5),(15,4),(16,5)][idx]
  for j in range(fw[0]):
   for side in (-1,1):
    box('Footwell grille',charcoal,240+side*(81+j*fw[1]),174,1,1.6,8,2)

  # Display housings — exactly matching scr_rects
  bezel_pad=5 if style in ('a350','b787','b779') else 8.5
  for j,(sx,sy,sw,sh) in enumerate(scr_rects):
   cx=sx+sw/2; cy=sy+sh/2
   box('Display housing',charcoal,cx,cy,2,sw+bezel_pad,sh+bezel_pad+1,6,0.8 if style in ('a350','b787','b779') else 1.6)
   box('Recess',dark,cx,cy,5,sw+2.5,sh+2.5,2)
   for sign in [-1,1]:
    for dy in [-1,1]:disk('Bezel screw','787772',cx+sign*(sw/2+1.8),cy+dy*(sh/2+1.8),5,.55)
   nkeys=2 if sw<52 else 4
   for u in range(nkeys):
    kx=cx+(u-(nkeys-1)/2)*8
    box('Softkey',base,kx,cy+sh*.5+2.8,5.6,6,1.5,1,.25)

  # Standby bezel & gear lever slot
  if style=='b737':
   box('Standby instrument bezel',charcoal,240,56,3,28,24,6)
   box('Gear handle slot',dark,240,93,4,12,29,8)
   for j in range(3):box('Gear status bezel',charcoal,229,85+j*6,2,6,4,3)
  else:
   box('Standby instrument bezel',charcoal,ai,57,3,23,23,6)
   box('Gear handle slot',dark,gear,93,4,10,29,8)
   for j in range(3):box('Gear status bezel',charcoal,gear-9,85+j*6,2,6,4,3)

  # Lower selector knobs
  for side in [-1,1]:
   for j in range(3):
    x=240+side*(174+20*j)
    disk('Selector recess',dark,x,129,1,6)
    disk('Selector edge',steel,x,129,2,4.6)
    disk('Selector cap','53585b',x,129,3,3.6)
    box('Index','dedcca',x,126,4,.65,3,.7)

  # Integral type placard
  box('Type identification plate',dark,240,37,1,46,6,2)
  for j in (-1,1):disk('Plate screw',steel,240+20*j,37,2,.57+idx*.025)
  out.append(dict(id=name,screens=scr_rects,ai=ai,gear=gear))
 (path/'decks.json').write_text(json.dumps(out,separators=(',',':')))
