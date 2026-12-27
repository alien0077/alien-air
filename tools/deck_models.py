"""Independent front panel assemblies matched to all 7 user-provided real cockpit photos."""
from math import sin,cos,pi
import json

def build_decks(begin,block,lathe,path):
 # Family-distinct specs matched to user's real cockpit reference photos:
 # (id, baseHex, crashHex, screens[[x,y,w,h]*5], ai, gear, slots, style)
 # Screen order MUST stay [PFD-L, ND-L, ENG/EICAS/ECAM, ND-R, PFD-R]
 # Coordinates in 480x180 half-centimetre units.
 specs=[
  # 0: A350-1000 — BRIGHT powder blue-grey (#7f95aa), 5-wide top row + far outer OIS screens + lower dual MFD
  ('A35K','7f95aa','252c34',[
    [60,44,64,58],[128,44,64,58],[208,44,64,58],[288,44,64,58],[356,44,64,58]
  ],197,283,6,'a350'),
  # 1: A321XLR — classic Airbus steel blue-grey (#5a6e82), 6 chunky square CRTs, stacked E/WD + SD, NO side OIS
  ('A21X','5a6e82','20262c',[
    [26,50,56,56],[98,50,56,56],[212,42,56,54],[326,50,56,56],[398,50,56,56]
  ],180,300,5,'a320'),
  # 2: A350-1000 ULR — slightly deeper powder blue-grey (#6e859b)
  ('A35U','6e859b','1f262e',[
    [60,44,64,58],[128,44,64,58],[208,44,64,58],[288,44,64,58],[356,44,64,58]
  ],197,283,6,'a350'),
  # 3: Boeing 737 MAX 10 — NEUTRAL cool slate-grey (#687078), 4 huge widescreens, EICAS on RIGHT half of LEFT inboard screen!
  ('B3XM','687078','1e2226',[
    [12,44,92,64],[110,44,54,64],[167,44,47,64],[266,44,102,64],[376,44,92,64]
  ],240,240,5,'b737'),
  # 4: Boeing 737 MAX 7 — slightly darker neutral slate-grey (#5d656d)
  ('B37M','5d656d','1a1e22',[
    [12,44,92,64],[110,44,54,64],[167,44,47,64],[266,44,102,64],[376,44,92,64]
  ],240,240,4,'b737'),
  # 5: Boeing 787-10 — matte carbon-graphite (#2b2f35), 4 huge edge-to-edge widescreens + wide lower MFD + side EFBs
  ('B78X','2b2f35','14171c',[
    [14,42,88,65],[108,42,88,65],[188,113,104,44],[284,42,88,65],[378,42,88,65]
  ],240,240,7,'b787'),
  # 6: Boeing 777-9 — warm sand-tan/caramel-brown (#8f7250), 5-across upper row + centered upper EICAS + lower MFD
  ('B779','8f7250','35281c',[
    [22,45,66,60],[98,45,66,60],[207,43,66,60],[316,45,66,60],[392,45,66,60]
  ],186,294,7,'b779'),
  # 7: Boeing 747-400 — 1989 warm tan-brown (#866d54), stepped espresso glareshield, 6 square CRTs + twin round standbys
  ('B744','866d54','3a2c20',[
    [28,50,58,56],[98,50,58,56],[208,43,64,58],[324,50,58,56],[394,50,58,56]
  ],182,298,4,'b747'),
  # 8: Airbus A380-800 — neutral cool slate grey (#67727c), 5 tall portrait upper screens + 3 lower MFD/SD + side OIS
  ('A388','67727c','20252b',[
    [58,41,58,68],[122,41,58,68],[211,41,58,68],[300,41,58,68],[364,41,58,68]
  ],193,287,6,'a380'),
 ]
 out=[]
 for idx,(name,base,crash,scr_rects,ai,gear,slots,style) in enumerate(specs):
  begin('deck'+name,(-7+idx*2.9,10,1.2))
  cool=style in ('a350','a320','a380','b737','b787')
  charcoal='1e2329' if cool else '2a2118'
  dark='0d1014' if cool else '140f0a'
  steel='a4acb3' if cool else 'b5a690'
  glass_tint='142030' if style in ('a350','a380','b787') else '12161c'
  accent='46b5cc' if style=='b787' else ('c49d68' if style=='b779' else ('668ba8' if style=='a350' else charcoal))
  def box(label,col,x,y,z,width,height,depth,r=.55):
   block(label,col,(x-240)*.005,(90-y)*.005,z*.005,width*.005,height*.005,depth*.005,r*.005)
  def disk(label,col,x,y,z,rad):
   lathe(label,col,(x-240)*.005,(90-y)*.005,z*.005,[(0,rad*.005),(.003,rad*.005),(.004,rad*.004)],2,10)

  # Main console slab & glareshield
  box('Load bearing console',base,240,110,-9,492,166,15,2)
  box('Crash pad',crash,240,17,0,490,32,19,5)
  box('Glareshield lip',accent if style in ('a350','b787') else ('4a3829' if style in ('b747','b779') else '363b40'),240,4,7,490,6,11,2)
  box('Auto flight module',base,240,18,11,292,23,7,1.4)

  # Stepped arched glareshield eyebrows for 747-400 & 777 & A350
  if style=='b747':
   for side in (-1,1):
    box('747 glareshield arch',crash,240+side*148,14,13,128,16,8,3)
    box('747 eyebrow trim','2b2017',240+side*148,25,14,126,3,5,1)
  elif style=='b737':
   # Classic 737 fire/warning annunciator module centered ABOVE the MCP
   box('737 top warning box','24282e',240,2.5,14,96,6,8,1)
   for j in (-1,1):
    box('737 fire light','78241d' if j<0 else '6b5122',240+j*28,2.5,18,18,3.2,2,.4)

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

  # Photo-matched family-specific signature hardware features
  if style=='a350':
   # A350 iconic OUTER OIS screens (far left & far right) + lower-center 6th DUAL MFD + KCCU keyboards!
   for side in (-1,1):
    ox=240+side*210
    box('A350 OIS bezel',charcoal,ox,73,3,48,60,5,1)
    box('A350 OIS glass',glass_tint,ox,73,5,42,52,2)
    box('A350 OIS map line','3b6e8c',ox,73,6.1,36,2,1)
    box('A350 OIS bar','2e5870',ox,61,6.1,26,3,1)
    box('A350 OIS bar2','285e4e',ox,85,6.1,32,3,1)
    # KCCU keyboards flanking lower MFD
    box('A350 KCCU',charcoal,240+side*58,136,3,32,36,4,1)
    for r in range(4):
     box('KCCU row','3b444d',240+side*58,125+r*7,5,26,4,1)
   # Lower-center 6th dual MFD
   box('A350 lower MFD bezel',charcoal,240,131,2,78,44,5,1)
   for j in (-1,1):
    box('A350 lower MFD glass',glass_tint,240+j*18,131,4.5,32,36,2)
    box('A350 MFD accent','3d8f72' if j<0 else '4a89a8',240+j*18,122,5.6,24,3,1)

  elif style=='a320':
   # Classic A320 lower System Display (SD) directly under upper ECAM + twin MCDU pads, NO side OIS
   box('A320 lower SD bezel',charcoal,240,126,2,62,42,6,1.2)
   box('A320 lower SD recess',dark,240,126,5,54,34,2)
   box('A320 SD schematic','4b7d65',240,126,6.1,26,18,1)
   for side in (-1,1):
    box('A320 MCDU',charcoal,240+side*56,136,2,34,34,4,1)
    box('A320 MCDU screen','14241c',240+side*56,128,4.2,26,14,1.5)

  elif style=='b737':
   # Iconic 737 MAX solid narrow center pillar — NO center screen! Plus dual lower CDUs
   box('737 center pillar',base,240,76,2,46,80,5,1.2)
   box('737 pillar trim',charcoal,240,76,4,38,72,2)
   for side in (-1,1):
    box('737 CDU',charcoal,240+side*46,134,2,34,36,4,1)
    box('737 CDU screen','112218',240+side*46,126,4.2,26,14,1.5)
    for r in range(3):
     box('737 CDU keyrow','3f454c',240+side*46,139+r*4.5,4.2,26,2.8,1)

  elif style=='b787':
   # 787 dark carbon MFD flankers + DUAL SIDE EFB screens (outer walls) + lower tilted keypads
   for side in (-1,1):
    box('787 MFD rail',dark,240+side*54,134,3,3,52,4)
    for j in range(6):
     box('Display selector mounting',charcoal,240+side*25,48+10*j,3,26,8.5,3)
    # Iconic 787 outer side-wall EFB tablet displays
    ex=240+side*223
    box('787 EFB bezel',charcoal,ex,134,3,32,42,5,1)
    box('787 EFB screen','112830',ex,134,5.5,26,35,2)
    box('787 EFB green bar','37a879',ex,124,6.6,20,3,1)
    box('787 EFB map line','3b86a6',ex,136,6.6,18,12,1)

  elif style=='b779':
   # Classic 777 warm sand-tan lower MFD screen flanked by dual CDUs!
   box('777 lower MFD bezel',charcoal,240,127,2,68,42,6,1.2)
   box('777 lower MFD glass',glass_tint,240,127,4.8,60,34,2)
   box('777 lower MFD cyan','428fa8',240,120,5.8,44,4,1)
   box('777 lower MFD amber','c4964e',240,132,5.8,36,4,1)
   for side in (-1,1):
    box('777 CDU',charcoal,240+side*58,133,2,36,36,4,1)
    box('777 CDU screen','141f18',240+side*58,124,4.2,28,14,1.5)

  elif style=='b747':
   # 747-400 twin round analog standbys + lower EICAS CRT + dual glowing green CDUs!
   for y in [78,101]:
    disk('Standby rim',steel,182,y,4,10.5)
    disk('Standby glass',dark,182,y,5,9.5)
   box('747 lower EICAS bezel',charcoal,240,126,2,68,40,6,1.2)
   box('747 lower EICAS glass','1a1514',240,126,5,60,32,2)
   box('747 lower EICAS bar','c27d4e',240,120,6.1,42,3.5,1)
   for side in (-1,1):
    box('747 CDU',charcoal,240+side*58,132,2,34,34,4,1)
    box('747 CDU screen','122b18',240+side*58,124,4.2,26,13,1.5)
    box('747 CDU text','46d67a',240+side*58,124,5.1,18,3,0.6)

  elif style=='a380':
   # A380 iconic outer OIS displays + TRIPLE lower portrait MFD / SD / MFD side-by-side!
   for side in (-1,1):
    ox=240+side*211
    box('A380 OIS bezel',charcoal,ox,74,3,46,66,5,1)
    box('A380 OIS glass',glass_tint,ox,74,5,40,58,2)
    box('A380 OIS chart','427f9c',ox,64,6.1,30,4,1)
    box('A380 OIS route','62d48f',ox,82,6.1,26,3,1)
   # Triple lower portrait stack: [MFD-L] [SD / Taxi Cam] [MFD-R]
   for j in (-1,0,1):
    lx=240+j*32
    box('A380 lower bezel',charcoal,lx,132,2,28,38,5,1)
    box('A380 lower glass','20262e' if j==0 else glass_tint,lx,132,4.5,23,31,2)
    box('A380 lower bar','9db3bf' if j==0 else '449c7c',lx,126,5.6,16,3,1)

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
  bezel_pad=4.5 if style in ('a350','b787','b779') else 8.0
  for j,(sx,sy,sw,sh) in enumerate(scr_rects):
   cx=sx+sw/2; cy=sy+sh/2
   # On 737 MAX, merge ND-L (j=1) & EICAS (j=2) seamlessly into one wide 15.1" bezel!
   if style=='b737' and j in (1,2):
    if j==1:
     box('737 merged 15in housing',charcoal,162,76,2,110,70,6,1.0)
     box('737 merged 15in recess',dark,162,76,5,105,66,2)
    continue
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
