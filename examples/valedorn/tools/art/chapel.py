"""Lead came, flashed colour, worn silk, and two seams of palace marble."""
from common import *
from relief import output
from PIL import ImageDraw
from math import pi,sin,cos
import random,json

lead='#180e17'
amber='#f89c2a'
sun='#ffe7a0'
ruby='#d23125'
claret='#822442'
azure='#2167aa'
blue='#194393'
aqua='#58abba'
ivory='#fff1b5'
wine='#93152a'
gold='#f3c167'
indigo='#161b47'
R=random.Random(1138)

def begin(w,h,c):
    global panel,pen
    panel=Image.new('RGB',(w,h),c)
    pen=ImageDraw.Draw(panel)
def disc(x,y,r,c,edge=lead,w=5):
    pen.ellipse((x-r,y-r,x+r,y+r),fill=c,outline=edge,width=w)
def shape(pts,fill,edge=lead,w=5):
    pen.polygon(pts,fill=fill,outline=edge,width=w)
def star(x,y,r,c,tips=8,scale=.384,line=4):
    shape([(x+cos(k*pi/tips)*r*(scale if k%2 else 1),y+sin(k*pi/tips)*r*(scale if k%2 else 1))
        for k in range(tips*2)],c,w=line)
def wheel(x,y,r,count,bright):
    discs=(azure,indigo,aqua,ruby) if bright else (wine,indigo,azure,amber)
    disc(x,y,r,sun)
    disc(x,y,r*.94,discs[2])
    disc(x,y,r*.9,discs[1])
    for k in range(count):
        a=k*2*pi/count
        def p(u,t):
            angle=a+2*pi*t/count
            return x+r*cos(angle)*u,y+r*sin(angle)*u
        shape([p(.33,0),p(.711,-.436),p(.871,0),p(.711,.436)],amber if k%2 else ruby)
        shape([p(.398,0),p(.637,-.181),p(.771,0),p(.637,.181)],sun if k%2 else aqua,w=2)
        disc(*p(.806,.5),r*.035,ivory,w=2)
    disc(x,y,r*.399,amber)
    disc(x,y,r*.345,discs[0])
def stag(x,y,w,h,colors):
    for c,pts in json.loads((ROOT/'src/ui/hart.json').read_text()):
        for sign in (-1,1):
            p=[(x+sign*(a/100-.5)*w,y+(b/100-.5)*h) for a,b in zip(pts[::2],pts[1::2])]
            shape(p,colors[c],w=2)
def glass(index):
    # Each piece has its own transmission. Dark came remains opaque.
    glass=panel.resize((1024,1024),Image.Resampling.LANCZOS)
    u,v=grid(1024)
    source=np.asarray(glass,dtype='f')
    lead=smooth(92,18,np.max(source,axis=2))
    ripple=fbm(u,v,14,5,89,.561)
    excess=fbm(u+.013*ripple,v,37,5,81,.49)
    grain=noise(u,v,311,seed=94)
    rough=fbm(u,v,5,6,99,.69)
    lum=.946+ripple*.084+excess*.102+rough*.061+grain*.074
    a=source*lum[:,:,None]+(excess*rough*5)[:,:,None]
    a=mix(a,a*.76,lead[:,:,None])
    a=Image.fromarray(u8(a)).resize((512,512),Image.Resampling.LANCZOS)
    a.save(OUT/f'maps/leaf{index}.png')
    return a
def lancet():
    begin(1024,3912,indigo)
    for j in range(40):
        for i in range(12):
            x=104*i+52*(j%2)
            y=98*j
            shape([(x-49,y),(x,y-94),(x+49,y),(x,y+94)],R.choice([blue,aqua,azure,azure,indigo]),w=5)
            disc(x,y,11,amber,w=3)
    for x in (0,1024):
        s=1 if x==0 else -1
        for k,c,w in ((39,sun,37),(76,ruby,31),(102,amber,11),(124,aqua,11)):
            pen.line((x+s*k,0,x+s*k,3912),fill=c,width=w)
        for n in range(41):
            y=100*n
            disc(x+s*75,y,34,indigo)
            star(x+s*75,y,33,sun,4,line=2)
    for y in (191,746,1281,1816,2351,2886,3421,3956):
        for s in (-1,1):
            u=512+286*s
            disc(u,y,114,lead)
            disc(u,y,104,ruby)
            disc(u,y,89,gold)
            disc(u,y,76,azure)
            star(u,y,71,ivory,6,line=4)
            disc(u,y,21,ruby,w=3)
    wheel(512,431,218,12,True)
    star(512,431,79,sun,6)
    for y,c in [(1023,ruby),(2094,blue),(3162,ruby)]:
        for w,h,q in ((386,688,sun),(362,654,c),(336,588,amber),(316,561,indigo)):
            shape([(512-w,y),(512,y-h),(512+w,y),(512,y+h)],q)
        wheel(512,y,276,12,c==ruby)
        disc(512,y,153,c)
        if c==blue:
            disc(512,y,141,indigo)
            stag(512,y,281,246,(gold,ivory,lead))
        else:
            star(512,y,131,sun,8,.53)
            star(512,y,88,amber,8,.47)
            disc(512,y,35,ivory,w=3)
    for y in (1559,2627,3690):
        disc(512,y,151,amber)
        disc(512,y,133,indigo)
        star(512,y,125,aqua,6,.581)
        star(512,y,93,ivory,6,.381)
        disc(512,y,27,ruby)
    return glass(56)
def rose():
    begin(2048,2048,lead)
    for rad,col in [(1020,gold),(987,ruby),(916,sun),(891,azure),(864,indigo)]:
        disc(1024,1024,rad,col,w=12)
    for i in range(96):
        a=2*pi*i/96
        disc(1024+948*cos(a),1024+948*sin(a),26,ivory if i%2 else blue,w=4)
    for i in range(16):
        a=2*pi*i/16
        def p(t,r):return (1024+cos(a+t*pi/8)*r,1024+sin(a+t*pi/8)*r)
        for u,col in [(0,sun),(.082,ruby),(.136,indigo)]:
            shape([p(-.476+u,685),p(-.301+u,442),p(0,254+u*500),p(.301-u,442),
                   p(.476-u,685),p(0,849-u*330)],col,w=7)
        for t in (-1,1):
            disc(*p(.225*t,631),61,amber,w=6)
            disc(*p(.225*t,631),44,azure,w=5)
        for rad,col in ((117,sun),(96,aqua),(77,ruby)):
            disc(*p(0,502),rad,col,w=7)
        star(*p(0,502),65,ivory,6)
        disc(*p(0,502),24,amber)
        star(*p(0,719),69,sun,4)
        wheel(*p(.5,797),101,8,False)
    wheel(1024,1024,418,24,False)
    disc(1024,1024,191,blue)
    star(1024,1024,174,ivory,16,.663)
    star(1024,1024,129,amber,16,.65)
    disc(1024,1024,81,ivory)
    return glass(57)

def marble(light):
    u,v=grid(1024)
    t=1 if light else 20
    drift=fbm(u,v,3,6,62+t)
    fine=fbm(u+.037*drift,v,31,5,932+t,.611)
    a=u+.068*drift+.0071*fine
    b=v+.038*fbm(u,v,4,5,144+t)
    bands=fbm(a,b,4,7,t,.617,.74)+fine*.038
    body=fbm(a,b,9,5,t*14,.54,2.317)
    veins=(.531*np.exp(-np.abs(bands)*7.36)+.773*np.exp(-abs(bands-.014)*29.5))
    veins+=.271*np.exp(-abs(bands-.71)*112.)
    veins+=.371*np.exp(-abs(bands+.632)*62.)*sat(.57+fine)
    vein2=.73*np.exp(-abs(body)*15)*sat(.386+.39*drift)
    dust=noise(u,v,671,seed=929)
    fine2=fbm(a,b,96,4,34+t,.541)
    glaze=body*.063+bands*.06+drift*.038+fine2*.035+dust*.028
    edge=sat(veins*.662+.273*vein2+veins*.345*body)
    c=rgb('ece1c6' if light else '384249')*(.926+glaze*(1 if light else 3.1))[:,:,None]
    c=mix(c,rgb('826951' if light else '919591'),edge[:,:,None])
    c=mix(c,rgb('b98448'),(vein2*.396)[:,:,None])
    chips=sat((fine-1.)*1.287)*sat((dust-1.04)*1.52)
    height=.15*fine+.042*dust+.461*drift-.872*edge-1.643*chips
    output(24 if light else 25,c,height,.56,sat(.81-edge*.296+.081*fine-.41*chips))

def woven(index):
    # Double warp, lighter weft, hand spun variation along the grain.
    im=panel.resize((1024,1024),Image.Resampling.LANCZOS)
    x,y=grid(1024)
    nap=fbm(x,y,11,5,index,.557)
    twist=noise(x,y,273,12,index+2)
    thread=noise(x,y,4,417,index+3)
    intensity=.921+.061*twist+.042*thread+.059*nap
    result=np.asarray(im,dtype='f')*intensity[:,:,None]
    im=Image.fromarray(u8(result)).resize((512,512),Image.Resampling.LANCZOS)
    im.save(OUT/f'maps/leaf{index}.png')
def brocade():
    deep='#681526'
    begin(1024,1024,deep)
    for k in range(-1,17):
        for j in range(-1,9):
            x=j*128+(k%2)*64;y=k*64
            shape([(x-62,y),(x,y-62),(x+62,y),(x,y+62)],'#802031',edge='#912939',w=3)
            star(x,y,24,'#a03232',6,line=1)
    for k in range(-1,3):
        x=512
        y=512*k
        for r,col in [(293,'#cb7d44'),(271,'#461c28'),(246,deep),(191,'#e99555'),(169,deep)]:
            shape([(x-r,y),(x,y-r*.743),(x+r,y),(x,y+r*.743)],col,edge='#97402c',w=4)
        star(x,y,114,'#e2a653',8,.416,line=3)
        star(x,y,71,'#781b23',8,.416,line=3)
        disc(x,y,21,gold,w=2)
        for s in [-1,1]:
            for t in [-1,1]:
                star(x+s*214,y+t*151,63,'#d68e47',4,line=2)
    for side in [-1,1]:
        a=63 if side<0 else 961
        pen.rectangle((a-58,0,a+58,1024),fill='#1f3744')
        for z in [-58,-49,49,58,84,98]:
            x=a+z*(-side)
            pen.line((x,0,x,1024),fill=gold,width=6)
        for k in range(-1,17):
            y=k*64
            x=a
            shape([(x-34,y),(x,y-31),(x+34,y),(x,y+31)],'#e5a544',w=2)
            star(x,y,21,deep,4,line=2)
            star(x-side*137,y,16,'#e5aa60',4,line=2)
    woven(58)
    begin(1024,2048,'#123343')
    for i in range(12):
        for j in range(25):
            x=i*87+42*(j%2)
            y=j*89
            star(x,y,28,'#2e5160',4,.39,line=1)
    for x in [16,27,74,92,932,954,995,1007]:
        pen.line((x,0,x,2048),fill=gold,width=5)
    for y in [49,66,1992,2004]:
        pen.line((21,y,1002,y),fill=gold,width=5)
    for i in range(24):
        for x in (52,972):star(x,99+i*81,26,gold,4,line=3)
    for i in range(7):
        for y in (150,1874):star(157+i*118,y,47 if i==3 else 31,ivory,8)
    for r,col in ((409,'#d88e4f'),(389,'#752537'),(371,wine),(361,indigo),(334,'#173044')):
        disc(512,936,r,col)
    for k in range(36):
        a=k*pi/18
        shape([(512+r*cos(a+t),936+r*sin(a+t)) for r,t in [(411,-.049),(459 if k%3 else 514,0),(411,.049)]],gold,w=3)
    stag(512,966,712,933,(gold,ivory,lead))
    for y in (343,1553):
        star(512,y,113,amber,8)
        star(512,y,69,sun,8)
    woven(59)
    begin(1024,1536,'#981d26')
    for j in range(32):
        for i in range(12):
            x=92*i+46*(j%2)
            y=j*48
            star(x,y,24,'#ba3339',6,line=0)
    for x in [9,19,63,78,947,962,1005,1015]:
        pen.line((x,0,x,1536),fill=gold,width=5)
    for y in (1496,1514,1526):
        pen.line((0,y,1024,y),fill=gold,width=6)
    for i in range(13):
        x=i*79+39
        star(x,1452,33,gold,4,line=2)
    woven(60)

def damask():
    # One half-drop repeat of a pomegranate cut velvet. Draw the curling
    # leaves as closed spindles and follow their spine with narrow thread.
    ground='#162849';sky='#315070';halo='#387287';jade='#325671'
    braid='#9c713e';glint='#f5c57a';leaf='#c49251'
    begin(1024,1024,ground)
    def suture(points,colour,width):
        pen.line(points,fill=colour,width=width,joint='curve')
    def sprig(x,y,lw,lh,k,c,stem,sw):
        left=[];right=[];mid=[]
        for i in range(50):
            t=i/49
            a=sw*sin(t*pi)
            d=lw*(sin(t*pi)**.831)*(1-.57*t)
            def node(delta):
                return (x+(a+delta)*cos(k)+t*lh*sin(k),
                        y+(a+delta)*sin(k)-t*lh*cos(k))
            left.append(node(d));right.append(node(-d));mid.append(node(0))
        pen.polygon(left+right[::-1],fill=c)
        if stem:suture(mid[:44],stem,max(1,int(lw*.19)))
    for j in range(-1,4):
        for i in range(-1,2):
            x=i*1024+512*(j%2);y=j*512
            for s in (-1,1):
                # The outer ogive curls into a palmette at each join.
                def bow(k,l=-1):
                    return [(x+s*(294+k)*sin(pi*t)**1.24,y+l*425+850*t)
                        for t in np.linspace(0,1,171)]
                suture(bow(30),sky,39)
                suture(bow(29),halo,6)
                suture(bow(5),ground,8);suture(bow(0),braid,15)
                suture(bow(0),glint,4)
                for a in [-1,1]:
                    for k in range(3):
                        at=x+s*(327-20*k*k)
                        sprig(at,y+a*(k*98+29),49-k*4,139-6*k,pi*.5*s*a*a,sky,halo,-s*a*21)
                        disc(at+s*59,y+a*(k*98+63),7,leaf,edge=ground,w=3)
                    sprig(x+s*31,y+a*376,38,172,s*.744+(pi if a==1 else 0),sky,leaf,23*s)
                sprig(x,y+147,64,221,1.11*s,sky,halo,29*s)
                sprig(x,y+203,48,176,.76*s,leaf,ground,46*s)
                sprig(x+125*s,y+23,41,204,.382*s,halo,ground,31*s)
                sprig(x+s*124,y-81,36,187,-.431*s,sky,leaf,46*s)
                sprig(x,y-101,38,182,.564*s,braid,glint,-17*s)
            sprig(x,y-73,59,257,0,halo,glint,0.)
            sprig(x,y+314,44,173,0,sky,leaf,0.)
            disc(x,y-7,137,sky,ground,9)
            disc(x,y-7,119,halo,braid,9)
            disc(x,y-7,101,ground,glint,3)
            for k in range(8):
                a=k*pi/4
                sprig(x,y-7,26,92,a,jade,leaf,0)
                disc(x+96*sin(a),y-7-96*cos(a),7,glint,ground,1)
            disc(x,y-7,26,braid,glint,4)
            disc(x,y-7,14,'#913b31',ground,3)
            for h in range(-2,3):
                disc(x,y+348+h*16,5,glint,ground,1)
    woven(61)

def royal():
    # A heavy surcoat woven with a rising sun and three gold watchfires.
    dark='#091733';navy='#183668';sapphire='#224e6f'
    old='#bd7636';fine='#edc27b'
    begin(1024,1024,navy)
    source=Image.open(OUT/'maps/leaf61.png')
    small=source.resize((214,239),Image.Resampling.LANCZOS)
    loom=Image.new('RGB',panel.size)
    for v in range(5):
        for u in range(5):
            loom.paste(small,(-23+u*214,v*239))
    panel.paste(Image.blend(panel,loom,.274))
    for step,c,width in [(0,dark,2),(4,gold,3),(13,old,9),(24,sun,4),(29,lead,2),
        (36,sapphire,32),(53,old,8),(59,ivory,4),(74,gold,3),(81,gold,2)]:
        pen.rectangle((step,step,1023-step,1023-step),outline=c,width=width)
    for i in range(17):
        q=54*i+77
        for j in [41,982]:
            star(j,q,21,fine,4,line=1)
            star(q,j,18,ivory,6,line=1)
    for x in [98,926]:
        for y in [98,926]:star(x,y,52,sun,8,line=2)
    for i in range(36):
        a=i*pi/18
        def pt(r,t=0):
            return (512+r*cos(a+t),412+r*.832*sin(a+t))
        y=328 if i%3==0 else 272 if i%2 else 249
        shape([pt(219,-.084),pt(y),pt(219,.084)],old if i%2 else ivory,w=3)
        if i%3==0:disc(*pt(339),7,ivory,w=1)
    for r,c in [(236,gold),(229,old),(219,dark),(213,fine),(207,sapphire),(193,dark)]:
        pen.ellipse([512-r,412-.83*r,512+r,412+.83*r],fill=c)
    slag='#743a21'
    stag(512,404,728,504,(ivory,old,lead))
    # The signal fires and their long shadows are visible in the lower folds.
    for k in (-1,0,1):
        x=512+k*164;y=824-41*(k!=0)
        for i in range(3):
            r=123-i*13
            shape([(x-r*.5,y),(x,y-r*.848),(x+r*.5,y),(x,y+r*.659)],[fine,dark,sapphire][i],w=2)
        shape([(x,y-73),(x-10,y-19),(x-29,y-32),(x-24,y+7),(x,y+31),(x+29,y+7),(x+26,y-17),(x+11,y-8)],old,w=2)
        shape([(x,y-39),(x+11,y+2),(x+16,y-3),(x,y+23),(x-22,y-6),(x-8,y+2)],ivory,w=1)
        for s in (-1,1):
            star(x+s*74,y+51,18,fine,5,line=1)
    for s in [-1,1]:
        path=[(512+s*(216+159*t),823-336*t**1.61) for t in np.linspace(0,1,54)]
        pen.line(path,fill=gold,width=5)
        for k in range(1,11):
            x,y=path[4*k]
            shape([(x,y),(x+s*17,y-1),(x+s*37,y-34),(x+s*12,y-26)],fine,w=2)
            shape([(x,y),(x-s*12,y-14),(x-s*22,y-56),(x+s*1,y-29)],old,w=2)
    woven(62)

if __name__=='__main__':
    damask()
    royal()
    brocade()
    lancet()
    rose()
    marble(True);marble(False)
