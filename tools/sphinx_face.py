"""Secondary weathering of the Giza portrait, in the local photo projection."""
from math import sin,cos,exp
from sculpture import ramp,sweep

def erosion(x,y):
    u=abs(x)
    def g(x0,y0,s,t): return exp(-((u-x0)/s)**2-((y-y0)/t)**2)
    # Irregular broken edge across the bridge, wider on the viewer's right.
    scar=ramp(15.3,15.64,y)*ramp(17.1,16.6,y)*ramp(.77,.34,abs(x-.09)+.2*(y-15.6))
    chip=.094*sin(17*x+4*y)*cos(8*y)+.082*sin(23*y+6*x)
    nose=scar*(-.085+chip*1.23)+.09*g(.58,15.61,.22,.18)
    band=ramp(18.03,18.21,y)*ramp(19.65,19.12,y)
    crest=band*(.084+.021*sin(14*x)+.16*g(0,19.24,.37,.65))
    cut=-.085*exp(-((y-15.61-.095*x+.045*sin(4*x))/.060)**2)
    # Keep the eroded lip line asymmetric, with the left corner turning up.
    seam=-.052*g(.56,14.67+.085*u-.024*x,.53,.064)
    return nose+crest+cut+seam-.062*g(1.6,14.84,.42,.62)

def ear_detail(s):
    sweep('Antihelix','d1a979',[(s*x,y,z,r) for x,y,z,r in
          [(3.05,16.64,12.15,.077),(2.89,16.6,12.32,.107),(2.78,16.36,12.39,.111),
           (3.04,16.07,12.39,.123),(2.91,15.72,12.45,.105),(2.76,15.56,12.35,.08)]])
