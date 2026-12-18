"""Crown scales and the pleated, vascular sails of a highland drake."""
from common import *
from relief import hash2,cells,output

N=1024
x,y=grid(N)
ridge=fbm(x,y,5,6,688,.47)
furrow=fbm(x,y,4,7,581,.51)
grain=fbm(x,y,112,4,214,.72)
freckle=fbm(x,y,22,5,396)
def color(a,b,ratio):
    return mix(rgb(a),rgb(b),sat(ratio)[:,:,None])

# Staggered scutes with raised central keels, overlapping free edges
# and a band of new horn where each plate grows out of its socket.
u=x+.008*ridge+.001*freckle
v=y+.006*furrow+.00049*grain
a=u*26;b=v*22
joint=np.zeros_like(x)
shade=np.zeros_like(x)
cut=np.zeros_like(x)
base=np.zeros_like(x)
for shift in (-1,0,1):
    row=np.floor(b)+shift
    col=np.floor(a+.5*(row%2))
    seed=hash2(col%26,row%22,1597)
    dx=a+.5*(row%2)-col-.5
    dy=b-row-.255-.12*seed
    r=(abs(dx*2.083)**1.73+abs(dy*1.266)**1.43)**.7
    body=smooth(1.027,.915,r)
    tip=smooth(.71,.997,r)
    keel=np.exp(-55*dx**2)*smooth(-.61,.4,dy)
    h=body*(.55+.54*dy+.183*keel+.047*freckle+.114*seed-.119*tip)
    joint=mix(joint,h,body)
    shade=mix(shade,seed,body)
    cut=mix(cut,tip,body)
    base=mix(base,keel,body)
cracks,_,_=cells(u,v,52,58,451)
seams=smooth(.053,.007,cracks)*.55
h=7.13*joint+.51*freckle+.21*grain-.79*seams
glint=.34*shade+.47*joint+.156*base+.129*cut+.07*ridge+.05*freckle-.147*seams+.02*grain
output(19,color('735562','fff7d6',glint),h,1.22)

# Large and small blood vessels. Stretched Voronoi boundaries follow
# the same chords as the furrows, curving into each other at forks.
s=x+.017*ridge+.005*furrow
t=y+.031*ridge+.006*freckle+.00071*grain
large,area,_=cells(s,t,8,19,855)
small,_,_=cells(s,t,25,51,521)
veins=smooth(.046,.002,large)+.49*smooth(.042,.003,small)
fold=fbm(s,t,3,6,319,.52,11)
pleat=np.sin(2*np.pi*(y*13+ridge*.214+.217*furrow)+.127*fold)
flow=fbm(s,t,7,5,218,.62,6)
h=pleat*1.832+flow*.356+.22*grain+1.83*veins+.567*freckle
red=.692+.131*ridge+.034*fold+.04*freckle+.043*flow+.104*area+.041*grain-.413*veins
output(20,color('7b4951','ffe6c1',red),h,.82)
