"""Liberty portrait relative to the game's head datum, y=76.3 m."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from meshkit import begin,lathe,oval,part
from sculpture import profile,rings,sweep,eyes,lips,ramp,export
from math import sin,cos,pi,exp,sqrt

begin('libertyHead',(0,0,0))
green='79aa98'
shade='548879'
rim='89b7a0'
lathe('Neck','609481',0,0,0,[(-4.82,2.23,2.04),(-3.24,1.56,1.52),(-2.74,1.45,1.47),(-1.5,1.53,1.51)],n=40)
def face(y,a):
    a-=.61*sin(a)
    w,r,zc=profile([(-2.15,.45,.58,1.29),(-2.03,.76,1.16,.94),(-1.71,1.16,1.7,.52),
                    (-1.32,1.4,1.95,.32),(-.42,1.75,2.13,.14),(.26,1.89,2.22,.08),
                    (1.43,1.85,2.18,.03),(2.31,1.62,1.8,-.07),(2.9,.35,.46,-.18)],y)
    x=w*sin(a);u=abs(x)
    def g(h,k,wx,wy):return exp(-((u-h)/wx)**2-((y-k)/wy)**2)
    # Bridge merging into the brow, rounded tip, two small nostril cuts.
    nose=(.64-(y+.4)*.29)*exp(-(u/.262)**2)*ramp(-.67,-.43,y)*ramp(1.18,.77,y)
    nose+=.19*g(0,-.39,.22,.18)+.27*g(.31,-.42,.16,.148)-.23*g(.255,-.52,.085,.068)
    relief=eyes(x,y-.39,.753,.357)-.09*g(.73,.43,.45,.23)-.067*g(.74,.41,.145,.13)+nose+.215*g(1.12,-.13,.54,.52)
    relief+=.115*g(.16,.94,.17,.24)-.062*g(0,-.79,.103,.16)
    relief+=lips(x,y+1.065,.71,.21,-.048)+.16*g(0,-1.68,.59,.32)
    relief-=.091*g(1.11,-.98,.45,.53)
    return x,y,zc+r*cos(a)+ramp(.06,.52,cos(a))*relief+.073*y
rings('Liberty portrait',green,[-2.15+5.05*i/95 for i in range(96)],132,face)
oval('Hair volume',shade,0,.49,-1.12,2.16,2.62,1.79)
oval('Chignon',shade,0,-.86,-2.57,1.61,1.24,1.08)
for s in [-1,1]:
    oval('Ear',green,1.89*s,-.14,.21,.34,.7,.4)
    # Parted rolls with narrow chisel marks swept back from the brow.
    def roll(t,a):
        b=1.61*t
        r=(.32+.21*sin(t*pi)+.018*sin(156*t+1.7*sin(a*2)))*ramp(-.14,.09,t)
        return s*(1.87+r*cos(a))*sin(b),1.89-1.37*t**1.41+.09*sin(7*t)+r*sin(a),(2.13+r*cos(a))*cos(b)+.08
    rings('Parted roll',green,[i/100 for i in range(101)],18,roll)
    for j in range(5):
        def wave(t,a):
            b=1.24+t*1.88
            r=.35+.02*sin(79*t+sin(a)*2)
            x=(1.94+r*cos(a))*sin(b)
            return s*x,.83-j*.47+.22*sin(t*7+j*.31)-.71*t+r*sin(a),-.09+(2.7+r*cos(a))*cos(b)
        rings('Swept waves',shade,[i/40 for i in range(41)],12,wave)
    for j in range(2):
        def curl(t,a):
            r=.075+.29*sin(pi*t)**.6+.014*cos(t*83+1.5*sin(a))
            return s*(1.84+.46*t+.13*sin(5*t)+r*sin(a)),.4-2.23*t,.46-.77*j+.16*cos(t*6)+r*cos(a)
        rings('Pendant curl',green,[i/38 for i in range(39)],14,curl)

# The crown is tilted down at the sides. Twenty-five arched openings
# on the forward arc with a raised copper reveal and dark inner face.
def crown(a,r,y):
    return r*sin(a),1.56+.65*cos(a)+y,r*cos(a)-.13
for name,col,rows in [('Drum',shade,[(0,2.51),(.16,2.57),(.92,2.76),(1,2.68)]),
                      ('Sill',green,[(-.09,2.58),(.01,2.66),(.11,2.66),(.16,2.59)]),
                      ('Cornice',rim,[(.91,2.77),(.96,2.84),(1.09,2.84),(1.13,2.68),(1.16,2.43)])]:
    rings(name,col,rows,96,lambda row,a:crown(a,row[1],row[0]))
for j in range(-12,13):
    a=j*.143
    def arch(w,pad):
        outline=[(-w,.16),(w,.16)]+[(w*cos(i*pi/8),.684+w*sin(i*pi/8)) for i in range(9)]
        return [crown(a+x/2.7,2.55+.234*y+pad,y) for x,y in outline]
    outside=arch(.175,.079)
    inside=arch(.137,.077)
    part('Window surround',rim,outside+inside,[(k,k+1,k+12,k+11) for k in range(10)],False)
    part('Glazing','172e31',arch(.142,.058),[tuple(range(11))],False)
# Each ray has a ridge along its length. Seen from the front the outside
# rays are nearly horizontal while the central one rises above the crown.
for j in range(-3,4):
    a=j*.61
    h=2.41+.65*cos(a)
    corners=[(2.52,-.46,0),(2.52,0,.23),(2.52,.46,0),(2.52,0,-.18),
             (6.57,0,.04+2.63*max(0,cos(a)))]
    pts=[(r*sin(a)+x*cos(a),h+y,r*cos(a)-x*sin(a)-.13) for r,x,y in corners]
    part('Crown ray',green,pts,[(0,1,2,3)]+[(k,(k+1)%4,4) for k in range(4)],False)
export('libertyHead',1,'LibertyHead.blend')
