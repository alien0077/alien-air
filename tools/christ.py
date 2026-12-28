"""Corcovado, in metres. Run with Blender -b -P tools/christ.py."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from meshkit import begin, block, lathe, oval, part
from sculpture import profile, surface, rings, sweep, eyes, lips, ramp, export
from math import exp, sin, cos, pi

begin('christRio',(0,0,0))
stone='dadbd4'
edge='e3e3db'
# Ground skirt on the steep summit, with a dark faceted chapel above.
lathe('Summit','817e74',0,0,0,[(-9,11),(-1,10),(.3,9.95),(.42,10.1),(.58,10.1)],n=32)
for y,y2,r,r2 in [(.58,.95,7.4,7.4),(.95,1.25,7,7),(1.25,6.9,6.6,6.08),(6.9,7.12,6.13,6.13),(7.12,8.05,5.27,5.18)]:
    rings('Chapel','625f56',[y,y2],8,lambda t,a:((r if t==y else r2)*sin(a+pi/8),t,(r if t==y else r2)*cos(a+pi/8)),smooth=False)
block('Portal','343430',0,2.66,-6.03,2.3,3,.31,.05)
block('Lintel','8e897e',0,4.17,-5.95,2.9,.32,.35,.04)

# Vertically fluted tunic visible under the asymmetric outer mantle.
def tunic(y,a):
    t=(y-8)/17
    fold=.145*cos(28*a+.23*sin(y*.38))-.05*cos(56*a)
    return (3.62-.34*t+fold)*sin(a),y,(2.43-.16*t+fold)*cos(a)
rings('Fluted tunic',stone,[8+i*1.42 for i in range(13)],140,tunic)
for s in [-1,1]:
    oval('Sandal',stone,1.48*s,8.18,2.12,1.04,.29,1.05)
    for i in range(5):
        oval('Toe',edge,s*(.77+i*.33),8.27,3.04-.063*i,.19,.18,.27-.025*i)

def mantle(t,a):
    s,c=sin(a),cos(a)
    y0=17.6-2.4*s+.28*sin(4*a)
    y=y0+(33.82-1.18*s*s-y0)*t
    def pleat(line,width):
        return exp(-((y-line)/width)**2)
    # A broad cowl and a hanging panel over the left shoulder.
    drape=.68*pleat(30.65+2.6*(s-.21)**2,.55)+.24*pleat(31.57+2.9*s*s,.33)
    drape+=.36*pleat(22-5*s+1.5*s*s,.51)+.19*pleat(27.65-3*s+s*s,.35)
    panel=ramp(.3,.46,s)*ramp(.96,.82,s)
    drape=drape*(1-panel)+panel*(.46+.18*cos(38*s))
    d=(.086*cos(15*a+.17*y)+drape*max(0,c)+.11*cos(a*23)*max(0,-c))
    d+=.085*pleat(y0+.19,.12)
    w=3.84-.24*sin(pi*t)+.65*t**6
    return (w+d)*s,y,(2.64+d)*c
rings('Mantle',stone,[i/58 for i in range(59)],112,mantle)
# Heart in low relief above the curved fold.
def heart(t,a):
    return (.49*t*sin(a)**3,32.32+.031*t*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),2.89-.28*t*t)
rings('Sacred Heart',edge,[.01,.48,.8,.93,1,1.03],36,heart)
for s in [-1,1]:
    def sleeve(t,a):
        # Inclined cuff edge. Top of sleeve reaches the wrist, bottom hangs inboard.
        v=sin(a)
        x=2.6+t*(9.15+.73*v)
        top=33.65-1.04*t-.51*sin(t*pi)
        bottom=28.1+1.23*t+.24*sin(t*pi)
        y=bottom+(top-bottom)*(.5+.5*v)
        fold=.17*sin(9*v-6*t)+.08*sin(15*v-5*t)
        return s*x,y,(2.23-1.04*t+fold)*cos(a)
    rings('Sleeve',stone,[i/26 for i in range(27)],44,sleeve)
    def hand(x,a):
        y,ry,r=profile([(11,31.64,.53,.55),(12,31.7,.54,.44),(12.75,31.81,.62,.36),(13.15,31.86,.54,.25)],x)
        return s*x,y+ry*sin(a),.16+r*cos(a)
    rings('Palm',stone,[11,12,12.75,13.15],20,hand)
    for j,length in enumerate([.73,1.04,1.12,.94]):
        y=31.4+.282*j
        sweep('Finger',edge,[(s*(12.84+length*t),y+.13*t+.037*j*t,.22+.13*t,r)
              for t,r in [(0,.18),(.46,.143),(.92,.115),(1,.046)]])
    sweep('Thumb',edge,[(s*x,y,z,r) for x,y,z,r in [(12.14,31.96,.3,.26),(12.43,32.41,.43,.21),(12.94,32.73,.51,.145),(13.05,32.75,.55,.07)]])

lathe('Neck',stone,0,0,0,[(32.8,1.81,1.55),(33.92,1.19,1.43),(35.5,1.04,1.23)],n=36)
# Planar cheek and jaw with a slight forward inclination. Model the middle
# part and the grooved hair as a separate shell flowing onto the shoulders.
def face(y,a):
    a-=.54*sin(a)
    w,r,zc=profile([(33.85,.34,.53,1.15),(34.13,.84,1.06,.88),(34.46,1.04,1.32,.6),
                     (35.1,1.21,1.51,.48),(36.1,1.41,1.6,.4),(37.13,1.28,1.53,.53),
                     (37.66,.88,1.11,.62),(37.94,.17,.34,.66)],y)
    x=w*sin(a);u=abs(x)
    def g(h,k,wx,wy): return exp(-((u-h)/wx)**2-((y-k)/wy)**2)
    nose=(.432-.22*(y-35.66))*exp(-(x/.204)**2)*ramp(35.46,35.69,y)*ramp(36.79,36.44,y)
    nose+=.18*g(.18,35.65,.108,.12)-.16*g(.135,35.55,.065,.07)
    beard=.12*g(0,34.45,.76,.47)+.07*g(.28,35.22,.28,.17)
    depth=eyes(x,y-36.29,.61,.286)-.065*g(.57,36.3,.53,.18)+nose+.15*g(.85,35.88,.38,.41)+beard
    depth+=lips(x,y-35.04,.58,.177,-.155)+.1*g(0,34.35,.5,.35)
    return x,y,zc+r*cos(a)+ramp(0,.5,cos(a))*depth+.13*(y-36)
rings('Portrait',edge,[33.85+i*4.09/78 for i in range(79)],104,face)
def hair(t,a):
    # Parabolic hairline, center part and long side panels.
    v=abs(a-pi)/pi
    y=32.91+(37.97-32.91)*t
    gap=1.02*ramp(.99,.82,t)**.56
    b=gap+(2*pi-2*gap)*a/(2*pi)
    w,r=profile([(32.91,1.98,1.86),(34.5,1.65,1.81),(36.43,1.5,1.85),
                 (37.08,1.39,1.7),(37.59,1.02,1.3),(37.92,.46,.66),(37.97,.1,.2)],y)
    groove=.044*cos(a*22+.8*sin(2.8*y)*v)
    return (w+.064+groove)*sin(b),y,.33+.062*(y-33)+(r+.17+groove)*cos(b)
rows=[]
for i in range(52):
    row=[hair(i/51,j*pi/52) for j in range(105)]
    # Return under the hairline at the temples, without a sheet across the face.
    row+=[(.78*x,y,.8*z) for x,y,z in row[::-4]]
    rows.append(row)
surface('Parted hair','c9cbc5',rows)
export('christRio',2,'ChristRio.blend')
