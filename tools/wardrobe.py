"""Metric accessories for the ramp, crew and passenger meshes."""
def clothing(idx,shirt,block,lathe,oval):
 ink='22303a'
 if idx==0:
  for j in [-1,1]:
   block('Back reflector','cdd1c5',.102*j,1.235,-.099,.042,.29,.018)
   block('Radio pocket',ink,.101*j,1.137,.105,.068,.079,.021)
  block('Radio handset','303234',-.103,1.205,.125,.058,.075,.028)
  block('Antenna',ink,-.087,1.302,.125,.008,.13,.009)
  block('Safety zip','576224',0,1.17,.112,.011,.46,.009)
  lathe('Helmet rim','d78b16',0,1.683,0,[(0,.109,.118),(.01,.106,.119)])
 if idx==1:
  for j in [-1,1]:
   block('Uniform pocket','c7d0da',j*.093,1.259,.102,.088,.084,.016)
   block('Pocket flap','eff3fa',j*.093,1.294,.112,.092,.024,.011)
   block('Collar','e1e7ee',j*.046,1.38,.086,.055,.05,.023)
  block('Flight wings','b7903d',-.091,1.329,.113,.098,.016,.007)
  oval('Knot',ink,0,1.374,.103,.026,.031,.016)
 if idx==2:
  block('Backpack','443932',0,1.177,-.186,.32,.45,.195,.05)
  block('Outside pocket','605449',0,1.118,-.283,.275,.212,.073,.033)
  block('Zip','231d1b',0,1.191,-.317,.243,.009,.007)
  for j in [-1,1]:
   block('Harness','39302b',j*.119,1.268,.091,.038,.273,.031)
   oval('Shoulder strap','39302b',j*.119,1.391,0,.024,.027,.115)
 if idx==3:
  lathe('Jacket hem','502b27',0,.93,0,[(0,.179,.116),(.037,.172,.119)])
  block('Jacket seam','542723',0,1.18,.114,.012,.39,.008)
  for k in range(5):oval('Button','b89163',.015,.99+k*.078,.115,.006,.006,.005)
  for j in [-1,1]:oval('Earring','dab77a',.088*j,1.558,.008,.006,.013,.006)

def limbs(begin,block,lathe,oval,navy,black,skin):
 begin('trouser',(5.1,3,.91))
 lathe('Thigh',navy,0,0,0,[(.04,.07,.082),(-.043,.087,.1),(-.205,.081,.094),(-.376,.068,.08),(-.42,.065,.075),(-.447,.059,.069)])
 oval('Trouser fold',navy,0,-.392,.015,.069,.067,.067)
 begin('calf',(5.1,3,.485))
 lathe('Shin',navy,0,0,0,[(.039,.058,.072),(-.025,.065,.079),(-.124,.071,.081),(-.295,.059,.067),(-.355,.069,.079),(-.383,.067,.075)])
 oval('Shoe',black,0,-.409,.045,.071,.063,.145)
 block('Sole','2e3034',0,-.456,.035,.134,.037,.269)
 begin('glove',(5.45,3,1.12))
 oval('Palm','b9b8ae',0,0,0,.041,.051,.026)
 lathe('Elastic wrist','484d4e',0,.04,0,[(0,.043,.035),(.029,.044,.035)],n=12)
 for i in range(4):
  oval('Gloved finger','d0d1c4',-.03+.02*i,-.06+.003*abs(i-1),.008,.011,.04-.003*abs(i-1),.013)
 oval('Thumb','b9b8ae',.04,-.008,.019,.016,.038,.017)
