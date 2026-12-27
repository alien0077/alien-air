"""Physical control components. Game y is up and z faces the viewer."""
def hardware(begin,block,lathe):
 from math import cos,sin,pi
 steel='9fa5a6'; charcoal='242729';rubber='161a1b';silver='c4c3b9';cream='dfdbcb'
 def disk(name,color,profile,n=32):
  lathe(name,color,0,0,0,profile,2,n)
 begin('switchFoot',(-2,6,1))
 disk('Gasket',rubber,[(0,.397),(.042,.4),(.064,.365)])
 disk('Hex nut',steel,[(.06,.33),(.1,.351),(.152,.313)],6)
 disk('Ceramic shoulder',charcoal,[(.145,.234),(.187,.22),(.221,.179),(.232,.143)])
 begin('toggle',(-1,6,1))
 disk('Polished steel stem',steel,[(0,.098),(.092,.103),(.26,.074),(.45,.081)])
 disk('Insulated grip',cream,[(.415,.106),(.44,.123),(.68,.138),(.711,.126),(.736,.076)])
 begin('selector',(0,6,1))
 disk('Base',rubber,[(0,.428),(.048,.44),(.07,.43)])
 disk('Index ring',silver,[(.07,.392),(.12,.384)])
 disk('Grip',charcoal,[(.119,.382),(.302,.365),(.386,.324),(.399,.31)])
 for j in range(24):
  t=j*pi/12
  lathe('Knurl',charcoal,.37*cos(t),.37*sin(t),0,[(.104,.026),(.29,.026),(.335,.014)],2,6)
 block('Blade handle',cream,0,0,.48,.192,.657,.196,.057)
 block('Index line',rubber,0,.192,.579,.049,.232,.009,.003)
 begin('pushFrame',(1,6,1))
 block('Rubber skirt',rubber,0,0,.02,1,.907,.097,.064)
 block('Bezel',steel,0,0,.072,.944,.838,.074,.038)
 block('Well','0e1114',0,0,.107,.897,.797,.073,.045)
 begin('pushCap',(2,6,1))
 block('Switch cap','31373b',0,0,.108,.797,.718,.234,.049)
 block('Lens','171e22',0,.147,.223,.655,.184,.014,.006)
 block('Legend','10131a',0,-.114,.224,.657,.204,.014,.006)
 begin('rocker',(3,6,1))
 block('Battery rocker',charcoal,0,0,0,.692,.673,.208,.066)
 block('Position stripe',cream,0,.158,.11,.378,.061,.02,.008)
 for i in range(4):block('Finger groove',steel,0,-.205+.048*i,.108,.485,.017,.017,.006)
 for mark,clr,knob,xx in [('boeingGrip',steel,cream,-2),('airbusGrip',charcoal,'424952',-.5)]:
  begin(mark,(xx,8,1))
  block('Throttle arm',clr,0,-.08,.113,.163,.452,.561,.028)
  block('Reverse latch',rubber,0,.359,.336,.139,.418,.144,.024)
  block('Interlock',steel,0,.496,.42,.534,.142,.19,.026)
  lathe('Thrust grip',knob,0,0,.54,[(-.476,.248),(-.447,.316),(-.409,.332),(.409,.332),(.447,.316),(.476,.248)],0,40)
  for sign in [-1,1]:
   lathe('End cap',charcoal,0,0,.54,[(sign*.47,.227),(sign*.506,.223)],0,24)
   lathe('Fastener',steel,0,0,.54,[(sign*.508,.087),(sign*.522,.074)],0,12)
   if mark=='boeingGrip':
    lathe('Hoop',silver,0,0,.54,[(sign*.339,.337),(sign*.372,.337)],0,30)
   else:
    for i in range(4):block('Grip pad',rubber,sign*(.167+i*.06),0,.873,.021,.225,.014,.004)
 begin('liftHandle',(1,8,1))
 block('Slider',steel,0,0,.184,.18,.312,.381,.04)
 block('Flap grip',cream,0,0,.41,.946,.418,.292,.065)
 block('Flap stripe','2c3436',0,.02,.56,.834,.044,.015,.006)
 begin('speedHandle',(2.5,8,1))
 block('Slider',steel,0,0,.184,.18,.312,.381,.04)
 block('Grip',charcoal,0,0,.41,.936,.496,.33,.08)
 for i in range(4):block('Groove',steel,0,.09-i*.06,.58,.762,.017,.021,.007)
