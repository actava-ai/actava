"""One quadrant of the coronation pavement of Whitewatch, carved from slate."""
from common import *
from relief import output,cells
from PIL import ImageDraw
import math
from math import cos,sin,pi

def pavement():
    S=3
    W=1024
    size=S*W
    slab=Image.new('L',(size,size),0)
    brush=ImageDraw.Draw(slab)
    def points(a):return [(round(x*S),round(y*S)) for x,y in a]
    def line(a,code,width):brush.line(points(a),code,round(width*S),joint='curve')
    def fill(a,code):brush.polygon(points(a),code)
    def disk(x,y,r,code):brush.ellipse(points([(x-r,y-r),(x+r,y+r)]),fill=code)
    def arc(radius,code,width):brush.ellipse(points([(-radius,-radius),(radius,radius)]),outline=code,width=round(width*S))
    def radial(t,x,y):return (y*sin(t)+x*cos(t),y*cos(t)-x*sin(t))
    def poly(t,pts,code,edge=0):
        xy=[radial(t,x,y) for x,y in pts]
        if edge:line(xy+[xy[0]],13,edge)
        fill(xy,code)
    def mark(t,pts,code,width):
        line([radial(t,x,y) for x,y in pts],code,width)
    def circle(t,r,w,code):disk(*radial(t,0,r),w,code)
    def point(t,base,tip,w):
        poly(t,[(-w,base),(0,tip),(w,base),(0,base-24)],4,7)
        poly(t,[(-w+7,base),(0,tip-11),(w-7,base),(0,base-24)],6)
        poly(t,[(-w+11,base),(0,tip-34),(0,base-13)],2)
    def rosette(t,y,r):
        x,z=radial(t,0,y)
        for i in range(8):
            a=t+i*pi/4.
            def q(b,k):return (x+cos(a+b)*k*r,z+sin(a+b)*k*r)
            fill([(x,z),q(-pi/8,.386),q(0,1 if i%2==0 else .677),q(pi/8,.386)],8)
        disk(x,z,.237*r,2)
        disk(x,z,.112*r,6)

    # Rings of voussoirs, graphite bedding and old brass.
    for r,c in [(1024,1),(970,0),(917,2),(863,0),(824,2),(701,1),(641,0),
                (612,1),(352,2),(338,0),(229,1),(198,2),(137,0),(87,1)]:
        disk(0,0,r,c)
    for start,end,count in [(0,126,3),(126,205,4),(206,346,6),(343,626,7),(630,827,10),(831,1007,12)]:
        for i in range(count+1):
            t=pi*.5*i/count
            mark(t,[(0,start),(0,end)],13,2)
    for r in [63,88,131,142,209,223,261,344,356,626,642,697,712,718,831,841,861,918,936,976,992,1003]:
        arc(r+3,13,9)
        arc(r,4 if r%2 else 5,3.6)
    arc(648,7,3)
    arc(846,7,4)
    arc(989,7,4)
    # A chain of alternating lunettes, each with a separate pale inlay.
    for i in range(13):
        t=i*pi/24
        for j in [1,-1]:
            xy=[radial(t+v*pi/48,0,885+j*24*cos(pi*v)) for v in np.linspace(-1,1,31)]
            line(xy,13,10)
            line(xy,4,4)
        circle(t,885,9,5)
        circle(t,885,6,7)
    for i in range(41):
        t=i*pi/80
        mark(t,[(0,939),(0,963 if i%2 else 952)],4,4)
        if i%4==0:circle(t,961,5.1,7)
    for i in range(33):
        t=i*pi/64
        for j in [-1,1]:
            poly(t,[(j*3,658),(j*4,683),(j*13,677),(j*15,671)],5)
        if i%4==0:circle(t,670,9,7)
    # Memorial marks in the eight long bands.
    for j in range(20):
        t=pi*.5*(j+.5)/20
        mark(t,[(0,742),(0,804)],13,11)
        mark(t,[(0,742),(0,804)],7,4.6)
        for s in [-1,1]:
            which=(j*13+3+(s>0)*3)%8
            runes=[[(0,802),(16,784),(0,768)],[(0,771),(17,792)],
                [(0,789),(16,801),(17,774),(0,761)],[(0,793),(16,776),(16,751)],
                [(0,762),(17,749)],[(0,747),(18,767),(0,787)],
                [(0,768),(16,785),(16,801)],[(0,777),(14,763),(15,751)]]
            path=[(s*x,y) for x,y in runes[which]]
            mark(t,path,13,10)
            mark(t,path,7,4)
        circle(t,807,3.,6)
        circle(t,737,4.,4)
    for i in range(5):
        t=pi*i/8
        end=804 if i%2==0 else 603
        point(t,308,end,61 if i%2==0 else 32)
        circle(t,326,33,13)
        circle(t,326,29,4)
        circle(t,326,24,0)
        rosette(t,326,21)
    # Two ravens face out across the snow, diamond eyes set in chased brass.
    for i in range(2):
        t=pi*(.125+i*.25)
        for y,r,c in [(478,136,13),(478,132,5),(478,124,2),(478,114,13),(478,111,0)]:
            circle(t,y,r,c)
        for s in [-1,1]:
            def wing(points,c):poly(t,[(s*a,b) for a,b in points],c)
            wing([(0,512),(42,502),(109,571),(91,500),(46,444),(0,429)],4)
            wing([(6,514),(54,500),(99,556),(89,507),(36,450),(13,462)],5)
            for k in range(5):
                wing([(18,489-k*9),(58+k*11,506-k*19),(68+k*6,485-k*19),(28,459-k*11)],4)
                mark(t,[(s*26,479-k*9),(s*(71+k*8),490-k*21)],2,3)
            wing([(3,461),(39,392),(6,409)],5)
        poly(t,[(-15,436),(-26,493),(-15,528),(12,527),(49,504),(19,507),(13,477),(19,429)],5,5)
        poly(t,[(-12,511),(-2,518),(13,512),(-1,505)],2)
        circle(t,512,4,7)
        poly(t,[(-34,563),(-15,547),(0,578),(17,549),(35,563),(24,536),(-25,536)],6)
        mark(t,[(-21,542),(22,542)],2,2.5)
    for i in range(5):
        t=i*pi/8
        point(t,101,313 if i%2==0 else 225,32)
    for i in range(3):
        t=i*pi/4
        poly(t,[(-49,56),(0,218),(49,56),(0,8)],4,5)
        poly(t,[(-34,62),(0,176),(0,17)],6)
        poly(t,[(34,62),(0,176),(0,17)],5)
    for r,c in [(47,13),(41,4),(37,2),(31,6),(23,0),(16,7)]:
        disk(0,0,r,c)
    for j in range(9):rosette(j*pi/16,281,12)

    x,y=grid(W)
    low=fbm(x,y,8,6,412)
    grain=fbm(x,y,144,4,879,.59)
    rng=np.random.default_rng(772)
    sand=rng.standard_normal(x.shape,dtype='f')
    high=fbm(x,y,46,5,917,.62)
    weather=fbm(x+.014*low,y+.027*high,21,6,832,.53)
    # Crisp edges become soft rolls in the normal field. Chips break the
    # silhouette of individual letters and collect in the burin cuts.
    a=np.array(slab,'uint8')
    pal=['394954','787d7a','222e39','464642','c9974e','bfc8bd','eabb69','94cbe3','cae9ee',
         '7d634b','554433','554433','555555','171f25']
    pigment=np.array([rgb(k) for k in pal],dtype='uint8')[a]
    levels=np.array([0,.27,-.4,0,.36,.266,.47,-.479,-.34,0,0,0,0,-1.24],dtype=np.float32)[a]
    metall=np.array([0,0,.0,0,.627,.392,.719,.996,.99,.64,.64,0,0,0],dtype=np.float32)[a]
    def small(k):return cv2.resize(k,(W,W),interpolation=cv2.INTER_AREA).astype('f')
    def warp(k):
        return cv2.remap(small(k),x*W+.34*low+.36*grain,y*W+.32*high+.316*sand,
                         cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    tint=warp(pigment)
    etched=warp(levels)
    metal=sat(warp(metall))
    burn=smooth(.961,2.067,.876*grain+.39*high+.33*sand-.04*weather)
    crack,_,_=cells(x+.0042*low+.0014*grain,y+.0053*high+.0007*sand,5,6)
    split=smooth(.052,.0,crack)*smooth(-.25,.211,.43*low+.41*weather)
    rim=smooth(.072,.0,crack)
    chip=sat(burn*.87+.716*split)
    dust=smooth(.43,1.85,-.81*low+.266*high+.569*weather)
    metal*=1.-chip
    tint=mix(tint,rgb('807f71'),dust[:,:,None]*.53)
    tint=mix(tint,rgb('33373a'),chip[:,:,None]*.741)
    tint*=np.clip(1.+.093*low+.086*weather+.077*high+.047*grain+.044*sand,.63,1.456)[:,:,None]
    h=etched+.229*low+.196*weather+.084*grain-.76*chip-.31*rim
    output(28,tint,h,1.437,relief=metal)

if __name__=='__main__':
    pavement()
