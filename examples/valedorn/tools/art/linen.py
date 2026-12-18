"""The striped canvas, waxed twine and gilt trade devices in Dawnmarket."""
from common import *
from relief import output
from PIL import ImageDraw
import math, random
pi=math.pi
def canvas():
    u,v=grid(1024)
    warp=(u+.00157*fbm(u,v,7,4,31,.45,.391))*181
    weft=(v+.00128*fbm(u,v,4,4,373,.47,2.11))*196
    a,b=np.floor(warp),np.floor(weft)
    even=(a+b)%2
    thread=np.abs(np.sin(warp*pi))**.44
    yarn=np.abs(np.sin(weft*pi))**.39
    height=mix(thread*(.861+.125*yarn),yarn*(.803+.17*thread),even)
    rough=fbm(u,v,37,5,61,.625)
    dry=fbm(u,v,8,5,53,.616)
    nap=noise(u,v,511,236,seed=718)
    coarse=noise(u,v,224,7,81)*.057+noise(u,v,17,196,51)*.041
    pile=height+.041*rough+.047*nap+.047*dry+.035*coarse
    fray=smooth(1.78,3.772,.73*dry+.439*rough+.19*nap)
    marks=smooth(1.,3.,noise(u,v,21,2,71)+dry*.638)*.153+.47*fray
    base=.692+.389*height+.029*rough+.049*nap+.029*dry+coarse
    dye=np.array([224,218,203])*base[:,:,None]*(1.-np.array([.73,1.,1.146])*marks[:,:,None])
    output(22,dye,pile,1.4)

# All the painted motifs fit a 256-pixel disc. Work at four times the
# resolution so the outlines of the ironwork survive texture minification.
def seal(n):
    im=Image.new('L',(1024,1024),0)
    pen=ImageDraw.Draw(im)
    def pt(x,y):return ((x+128)*4,(y+128)*4)
    def path(*pts,w=6,c=255):pen.line([pt(*p) for p in pts],fill=c,width=round(w*4),joint='curve')
    def poly(*pts,c=255):pen.polygon([pt(*p) for p in pts],fill=c)
    def oval(x,y,w,h,c=255,b=0):
        box=[pt(x-w,y-h),pt(x+w,y+h)]
        if b:pen.ellipse(box,outline=c,width=round(b*4))
        else:pen.ellipse(box,fill=c)
    def disc(x,y,r,c=255):oval(x,y,r,r,c)
    def leaf(x,y,dx,dy,wide=5):
        l=math.hypot(dx,dy)
        def p(t):return (x+dx*t-wide*dy/l*math.sin(t*pi),y+dy*t+wide*dx/l*math.sin(t*pi))
        def q(t):return (x+dx*t+wide*dy/l*math.sin(t*pi),y+dy*t-wide*dx/l*math.sin(t*pi))
        poly(*[p(i/12) for i in range(13)],*[q(i/12) for i in range(11,0,-1)])
    sides=[1,-1]
    if n==0: # mortar, pestle and healing sprigs
        poly((-61,-14),(61,-14),(44,21),(21,42),(26,54),(-26,54),(-21,42),(-46,21))
        path((-67,-23),(67,-23),w=10);path((-42,59),(42,59),w=9)
        path((14,-33),(54,-82),w=13);disc(54,-82,10)
        for x,y,h in [(-17,-27,-.3),(-21,-43,-.4),(-23,-59,-.8)]:
            for s in sides:leaf(x,y,24*s-8,-21,6)
        path((-7,-25),(-32,-78),w=3)
        path((0,-6),(0,26),w=6,c=0);path((-16,10),(16,10),w=6,c=0)
    if n==1: # sword and anvil
        poly((0,-91),(11,-68),(7,24),(-7,24),(-11,-68))
        path((0,-64),(0,15),w=3,c=0)
        path((-34,31),(-19,26),(19,26),(34,31),w=7)
        path((0,29),(0,65),w=9);disc(0,67,10)
        for s in sides:
            path((s*24,-12),(s*63,-51),w=9)
            path((s*43,-66),(s*78,-31),w=22)
            path((s*27,52),(s*45,43),(s*62,25),w=4)
    if n==2: # horseshoe
        oval(0,-1,68,81);oval(0,1,43,62,0)
        poly((-73,8),(-54,69),(-19,66),(-19,6),c=0)
        poly((73,8),(54,69),(19,66),(19,6),c=0)
        poly((-86,0),(86,0),(86,100),(-86,100),c=0)
        for s in sides:
            poly((s*42,3),(s*68,2),(s*53,54),(s*57,62),(s*20,62),(s*31,53))
            for x,y in [(22,-64),(48,-39),(56,-12),(48,23)]:disc(s*x,y,5,0)
        path((0,-19),(0,22),w=4);path((-14,2),(14,2),w=4)
    if n==3: # apple
        for s in sides:
            oval(s*23,-3,41,41);oval(s*17,25,35,36)
        oval(2,-51,13,19,0);leaf(0,-46,45,-32,13)
        path((1,-32),(-26,-73),w=7)
        path((-28,-24),(-42,-12),(-43,4),c=0,w=7)
    if n==4: # cloves and leaves
        path((0,-79),(-1,62),w=5)
        for i in range(5):
            for s in sides:leaf(0,-38+24*i,(36+i*3)*s,-34,8)
        leaf(0,-46,-7,-39,6)
    if n==5: # wheatsheaf
        for s in [-1,0,1]:
            x=42*s
            path((x,-39),(0,32),(-17*s,66),w=5)
            for i in range(3):
                for a in sides:leaf(x-s*5*i,-47+i*21,19*a+5*s,-31,6)
            leaf(x,-55,8*s,-33,5)
        path((-26,26),(26,31),w=11)
        path((-21,71),(20,71),w=6)
    if n==6: # yarn and needles
        disc(0,8,55)
        for i in range(6):path((-43,20-9*i),(-9,-23-4*i),c=0,w=3)
        for i in range(5):path((-31+12*i,45),(-5+12*i,-28),c=0,w=3)
        for s in sides:path((s*61,-59),(-s*52,59),w=6);disc(s*63,-62,8)
    if n==7: # cleaver
        path((-61,61),(18,-19),w=16)
        poly((-27,10),(47,-64),(81,-27),(13,45))
        disc(43,-43,6,0)
        path((14,33),(66,-19),c=0,w=3)
        disc(-47,47,4,0)
    if n==8: # three tapers
        for s in [-1,0,1]:
            x=35*s;y=-38+24*abs(s)
            leaf(x,y-8,5,-35,9)
            path((x,y),(x,43),w=17);path((x-14,43),(x+14,43),w=6)
        path((-46,44),(-31,58),(30,58),(46,44),w=5)
        path((-17,72),(17,72),w=7)
    if n==9: # fletcher
        for s in sides:
            path((s*58,-58),(-s*51,51),w=6)
            poly((s*72,-72),(s*61,-34),(s*32,-63))
            poly((-s*29,27),(-s*63,40),(-s*71,65),(-s*51,38))
            poly((-s*32,24),(-s*38,63),(-s*56,69),(-s*40,41))
    if n==10: # ewer
        oval(0,14,42,52)
        oval(37,-9,31,36,b=8)
        poly((-23,-26),(-36,-62),(29,-62),(22,-22))
        path((-41,-66),(35,-66),w=9);path((-32,67),(31,67),w=9)
        for h in (0,22):path((-37,h),(37,h),w=4,c=0)
        for k in range(4):disc(-24+16*k,11,4,0)
    if n==11: # silver fish
        oval(-4,-3,61,33)
        poly((41,-4),(82,-42),(81,35))
        disc(-41,-8,6,0)
        poly((-6,-17),(-37,-61),(14,-37),(22,-15))
        poly((3,11),(-33,51),(3,43),(23,14))
        for i in range(4):path((-29+15*i,-21),(-16+15*i,0),(-29+15*i,21),c=0,w=3)
    oval(0,0,98,98,b=3)
    oval(0,0,111,111,b=5)
    for i in range(32):
        a=pi*i/16
        disc(101.5*math.cos(a),101.5*math.sin(a),2.75 if i%4 else 4.7)
    return im.resize((256,256),Image.Resampling.LANCZOS)

def signs():
    x,y=grid(512)
    for i in range(3):
        mask=Image.new('L',(512,512),0)
        for j in range(4):mask.paste(seal(i*4+j),(j%2*256,j//2*256))
        dry=fbm(x,y,12,6,4+i*103,.635)
        crack=noise(x,y,247,37,seed=631)+.56*dry
        gold=(.959+.117*dry+.136*crack)[:,:,None]*rgb('ffcb6c')
        wear=np.array(mask)*(1.-smooth(1.52,2.892,crack)*.87)
        save('maps/leaf'+str(49+i)+'.png',np.dstack([gold,wear]),optimize=True)
if __name__=='__main__':
    canvas();signs()
