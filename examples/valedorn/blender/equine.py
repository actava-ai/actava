"""Rowan's poll, muzzle, lids and tack in a frame following the nasal bone.
s runs down the face towards the upper lip and a turns from nose to cheek."""
from forge import *
COAT=131
IRIS=132
SIDE=[(-1,'L'),(1,'R')]
S=V((0,-.80394,-.59471)).normalized()
D=V((0,.59471,-.80394)).normalized()
X=V((1,0,0));O=V((0,2.017,-1.088))
CHESTNUT=0x7f3e24
DARK=0x3a2821
GILT=0xcb9250
BRONZE=0xa07241
BROWN=0x4a2920
LINE=0xa9774e

def dye(c,d,t):
    return sum(int(lerp(a,b,clamp(t)))<<k for a,b,k in zip(C(c),C(d),(16,8,0)))
def ramp(x,a,b):return ease((x-a)/(b-a))
def bell(x,w):return exp(-(x/w)**2)
def fall(x,y,u,v,a,b):return bell(x-u,a)*bell(y-v,b)
def bicubic(values,x):
    # Nonuniform stations with relaxed tangents for the nasal dip.
    j=0
    while j+2<len(values) and x>values[j+1][0]:j+=1
    p=values[max(0,j-1)]
    a,b=values[j],values[j+1];q=values[min(len(values)-1,j+2)]
    scale=b[0]-a[0]
    t=clamp((x-a[0])/scale)
    return tuple(lerp(a[k],b[k],ease(t))+scale*t*(1-t)*((1-t)*(b[k]-p[k])/(b[0]-p[0])+t*(a[k]-q[k])/(q[0]-a[0])) for k in range(1,len(a)))
# station, half width, crest, throat. The cheek swells behind the socket
# then draws in towards the narrow space where the bit lies.
sections=[
    (-.085,.007,.018,-.017),(-.07,.054,.092,-.074),(-.03,.098,.132,-.117),
    (.018,.116,.152,-.156),(.085,.128,.177,-.179),(.149,.136,.182,-.196),
    (.205,.139,.176,-.214),(.274,.129,.164,-.204),(.32,.117,.157,-.166),
    (.391,.098,.142,-.127),(.463,.088,.133,-.103),(.512,.085,.121,-.089),
    (.551,.089,.113,-.086),(.591,.104,.114,-.093),(.628,.11,.111,-.101),
    (.657,.104,.108,-.104),(.683,.093,.098,-.095),(.711,.067,.074,-.067),
    (.728,.038,.048,-.031),(.734,.011,.021,-.004),(.735,.002,.009,.005)]
def nostril(a,s):
    # The medial wall is almost vertical. The lateral flap curls back
    # towards the ear, over a recessed comma-shaped passage.
    j=(s-.622)/.045
    x=(a-.851+.123*j+.044*j*j)/(.276+.046*clamp(j,-1,1))
    return sqrt(x*x+j*j),x,j
def lip(s):
    return 1.87-.264*ramp(s,.551,.654)-.132*ramp(s,.68,.726)
def orbit(a,s):
    w=(a-1.209)*.183;ds=s-.186
    return .8*w-.6*ds,-.6*w-.8*ds
def base(a,s):
    w,r,l=bicubic(sections,s)
    p=abs(a)
    # A broad brow gives way to a narrower, slightly convex bridge.
    c=cos(p);sn=sin(p)
    taper=1-.172*ramp(p,1.516,2.64)*ramp(s,.264,.511)
    x=sin(a)*w*(1+.068*c*c)*taper
    d=(r+l)*.5+(r-l)*.5*c
    d+=.008*fall(p,s,.48,.24,.296,.163)+.005*fall(p,s,.48,.399,.222,.09)
    xSign=1 if a>=0 else -1
    # Zygomatic crest, masseter and a shallow channel around the jaw.
    delta=.014*fall(p,s,2.072,.241,.468,.095)
    delta+=.01*fall(p,s,1.693-(s-.27)*1.673,.294,.124,.088)
    delta+=.006*fall(p,s,1.973-(s-.3)*.548,.386,.12,.132)
    delta-=.011*fall(p,s,1.719,.431,.248,.105)
    delta-=.007*fall(p,s,.71,.39,.115,.129)
    # A ridge above and a shallow depression around the globe.
    u,v=orbit(p,s)
    delta+=.015*fall(u,v,.001,.023,.047,.017)
    delta-=.009*fall(u,v,.0,.049,.037,.013)
    delta-=.008*fall(u,v,.001,-.002,.032,.018)
    delta+=.006*fall(u,v,-.009,-.024,.038,.01)
    # Muzzle cartilage and the crease separating the two lips.
    radius,n,j=nostril(p,s)
    delta+=.008*fall(p,s,1.2,.632,.289,.048)
    delta+=.0092*bell(radius-1.077,.349)-.039*(1.-ramp(radius,.33,.956))
    delta+=.0042*bell(radius-1.57,.112)*ramp(p,1.092,.84)*ramp(s,.641,.584)
    delta-=.0068*bell(p-lip(s),.127)*ramp(s,.532,.562)*ramp(s,.721,.69)
    delta-=.0047*fall(p,s,.0,.672,.154,.043)
    delta+=.0048*fall(p,s,1.324,.679,.824,.037)
    delta+=.003*fall(p,s,2.024,.678,.429,.03)
    x+=xSign*sn*delta
    d+=c*delta
    upper=ramp(s,.656,.728)*(.011*bell(d-.044,.031)+.004*bell(d+.031,.021)-.004*bell(d-.008,.012))
    return O+X*x+S*(s+upper)+D*d
def normal(a,s):
    h=.00033
    return (base(a+h,s)-base(a-h,s)).cross(base(a,s+h)-base(a,s-h)).normalized()
def at(a,s,height=0.):
    p=base(a,s)
    return p+height*normal(a,s) if height else p

def coat(a,s):
    p=abs(a)
    u,v=orbit(p,s)
    c=dye(CHESTNUT,0x9b5936,fall(p,s,.472,.32,.592,.22)*.669)
    c=dye(c,0x542c22,fall(p,s,1.775,.251,.804,.207)*.37)
    c=dye(c,0x38211b,fall(u,v,0.,0.,.056,.052)*.868)
    c=dye(c,0x3f2821,ramp(s,.448,.629)*.581)
    c=dye(c,0x453532,ramp(s,.545+.008*sin(6*a),.606+.01*cos(7*p)))
    mouth=bell(p-lip(s),.105)*ramp(s,.537,.562)
    c=dye(c,0x180e0a,mouth*.953)
    r,x,y=nostril(p,s)
    c=dye(c,0x231817,bell(r-1.3,.394)*.61)
    c=dye(c,0x0e0908,ramp(r,1.022,.53))
    return tint(c,.956+.043*cos(11.19*a+37.86*s)+.035*sin(a*3.54+19.4*s))

def skin(f):
    f.group('Forehead, nasal bone and muzzle')
    rings=[(-.085,0),(-.015,6),(.103,10),(.254,23),(.433,14),(.532,9),(.68,28),(.712,6),(.728,4),(.735,4)]
    axis=[rings[0][0]]
    for s,count in rings[1:]:axis+=arc(axis[-1],s,count)[1:]
    n=122 if f.detail else 32
    if not f.detail:axis=axis[::4]+[axis[-1]]
    # Concentrate rings where the mobile nostrils and eyelids are shaped.
    angles=[-pi+i*TAU/n for i in range(n+1)]
    angles=[a-.24*sin(a) for a in angles]
    def point(u,v,i,k):return base(angles[i],axis[k])
    def joint(u,v,i,k):
        a=angles[i];s=axis[k]
        w=fall(abs(a),s,.918,.618,.526,.059)
        return ('poll','flare.'+('L' if a<0 else 'R'),w) if w>.005 else 'poll'
    f.surface(point,n,len(axis)-1,COAT,CHESTNUT,joint,closed=True,caps=True,
        uv=lambda u,v,i,k:(angles[i],axis[k]))
    for k,s in enumerate(axis):
        for i,a in enumerate(angles[:n]):
            idx=k*n+i
            f.info[idx]+=(coat(a,s),)
    if not f.detail:return
    f.group('Lower lip and sensory hairs')
    r=random.Random(9327)
    for side,key in SIDE:
        track=[at(side*lip(s),s,.0016) for s in arc(.543,.734,29)]
        thick=[.00151+.00276*sin(pi*i/29)**.51 for i in range(30)]
        f.tube(track,thick,MATTE,0x1c100d,'poll',7,ref=(0,1,0))
        for i in range(53):
            a=side*r.uniform(.08,1.84);s=r.uniform(.651,.716)
            if nostril(abs(a),s)[0]<1.05:continue
            p=base(a,s)
            q=normal(a,s)
            length=r.uniform(.006,.031)
            toward=q+S*r.uniform(.167,.531)+X*side*r.uniform(.192,.372)
            f.tube([p-.0014*q,p+toward*length*.53,p+toward*length+S*.006],[.00049,.000353,.000133],HAIR,
                r.choice([0x7c6152,0x403128,0x392c27,0x9e8c76]),'poll',3)

def eye(f,side,key):
    f.group('Eye and mobile lids '+key)
    lid='eyelid.'+key
    radius=.0301
    # A stable, convex cornea. Offsetting the skin along the cheek normals
    # would fold the lens back through itself below the brow.
    front=V((side*.947,0,-.321)).normalized()
    tangent=V((side*.321,0,.947)).normalized()
    up=V((0,1,0))
    center=base(side*1.209,.186)+front*.0207+up*.0014
    if not f.detail:
        f.ball(center-front*.008,(.014,.018,.029),MATTE,0x201613,'globe.'+key,9,6,rot=(.0,side*.311,0))
        return
    def point(u,h,pad=0.):
        q=u*radius
        convex=sqrt(max(.00003,.041**2-q*q-h*h))-.041
        return center+tangent*q+up*h+front*(convex+pad)
    def coords(t,v,top):
        w=t*(1.+.647*v)*radius
        h=margin(t,top)+(.036 if top else -.031)*v*max(0,1-t*t)**.502
        return side*(1.209+(.80*w-.6*h)/.183),.186-.60*w-.80*h
    def margin(u,top):
        return u*.0013+(.01661 if top else -.012714)*max(0,1-u*u)**.698
    def globe(u,v,i,k):
        t=2*u-1
        return point(t,lerp(margin(t,False),margin(t,True),v))
    def iris(u,v,i,k):
        t=2*u-1
        return t*1.236*side,(lerp(margin(t,False),margin(t,True),v)-.0013)/.021
    f.surface(globe,32,16,IRIS,0x5d3720,'globe.'+key,flip=side==1,uv=iris)
    for top in [True,False]:
        def attach(t,q=0.):
            weight=max(0.,1.-t*t)**.705*(1.-q)
            return ('poll',lid,weight) if top else 'poll'
        def rim(u,v,i,k):
            t=u*2-1
            q=max(0.,1.-t*t)**.763
            eye=point(t,margin(t,top),.00226+(.00245 if top else -.00032)*q)
            cheek=at(*coords(t,1.,top),-.00461)
            fold=sin(v*pi)*(.00268+(.00551 if top else .00046)*q)-.00138*bell(v-.53,.114)*q
            return eye.lerp(cheek,v)+front*fold+up*(1 if top else -1)*.0019*sin(v*pi*1.7)*q
        rimIds=f.surface(rim,32,11,COAT,0x633321,
            lambda u,v,i,k:attach(u*2-1,(.48*v+.52*ease(v))),flip=(side==1)==top,
            uv=lambda u,v,i,k:coords(2*u-1,v,top))
        for k,row in enumerate(rimIds):
            for i,idx in enumerate(row):
                c=coat(*coords(i/16-1,k/11,top))
                f.info[idx]+=(dye(0x36211d,c,ramp(k,1,10)),)
        def lidJoint(u,v,i,k):return attach(2*v-1)
        edge=[point(t,margin(t,top),.004563 if top else .00323) for t in arc(-1.,1.,29)]
        f.tube(edge,.00214 if top else .00148,HAIR,0x261811,lidJoint,6,ref=(0,1,0))
        if top:
            r=random.Random(31)
            for i in range(27):
                u=r.uniform(-.84,.98)
                root=point(u,margin(u,True),.00455)
                length=r.uniform(.005,.014)
                v=V((side*length,r.uniform(-.006,.002),length*(-.276+.62*u)))
                f.tube([root,root+.56*v,root+v+V((0,.003,0))],[.00081,.000513,.000159],HAIR,0x2c1f18,attach(u),4)
        else:
            path=[point(t,margin(t,False)+.000433,.0028) for t in arc(-.89,.814,19)]
            f.tube(path,.000874,GLASS,0x8b6860,'poll',6)


def ears(f):
    for side,key in SIDE:
        ear='ear.'+key
        f.group('Pinna '+key)
        profiles=[(0,.034,.044),(.16,.047,.056),(.39,.049,.045),(.59,.041,.038),
                  (.78,.029,.026),(.934,.014,.014),(.994,.004,.004),(1,.001,.001)]
        def outer(a,t):
            x,z=bicubic(profiles,t)
            hollow=bell(a,1.055)*ramp(t,.05,.33)*ramp(t,.971,.8)
            return V((side*(.084+.056*t+.011*t*t+x*sin(a)),2.018+.205*t+.009*sin(a)*t,
                -1.111-.029*t+.016*sin(t*pi)-z*(cos(a)-hollow*.969)+.016*sin(a)))
        n,rows=(27,16) if f.detail else (9,6)
        f.surface(lambda u,v,i,k:outer((u-.5)*TAU,v),n,rows,118,0x583424,ear,closed=True,caps=True,flip=side>0,
            uv=lambda u,v,i,k:(.44*u,.338*v))
        for k in range(rows+1):
            for i in range(n):
                t=k/rows;a=(i/n-.5)*TAU
                c=dye(0x8a4732,0x211b1a,ramp(t,.16,.9))
                c=dye(c,0x352421,ramp(abs(a),1.53,.42))
                c=dye(c,0xa5734f,.643*bell(abs(a)-1.07,.32)*ramp(t,.14,.39)*ramp(t,1,.7))
                f.info[k*n+i]+=(c,)
        if not f.detail:continue
        rng=random.Random(903+side*91)
        for i in range(43):
            h=rng.uniform(.152,.836);rim=rng.choice([-1,1])
            a=rim*rng.uniform(.358,1.173)
            p=outer(a,h)
            dr=V((-side*rim*rng.uniform(.004,.02),rng.uniform(.012,.039),-rng.uniform(.008,.021)))
            f.tube([p+V((0,0,.001)),p+dr*.67+X*(.004*side),p+dr],[.00134,.00077,.000072],
                117,rng.choice([0x604537,0x81644e,0xad875f,0x704734]),ear,4)

def bands(f):
    f.group('Padded browband, cheekpieces and cavesson')
    joint='poll'
    # Sweep a flat bridle with a convex crown and turned-under edge, following
    # the horse's face. UVs preserve the pitch of the saddle stitches.
    def strap(points,w,h=0,color=BROWN):
        if not f.detail:points=points[0:-1:3]+[points[-1]]
        spine=[(at(a,s,h+.0092),normal(a,s)) for a,s in points]
        width=[];length=[0]
        for i,(p,n) in enumerate(spine):
            t=spine[min(len(spine)-1,i+1)][0]-spine[max(0,i-1)][0]
            width.append(t.cross(n).normalized())
            if i:length.append(length[-1]+(p-spine[i-1][0]).length)
        radius=[(-1,0),(-.973,.0027),(-.859,.004),(-.581,.00429),(0,.00447),(.58,.00429),(.852,.004),(.97,.0027),(1,0),(.964,-.005),(0,-.0077),(-.968,-.005)]
        if not f.detail:radius=[(-1,0),(0,.005),(1,0),(0,-.005)]
        def sweep(u,v,i,k):
            lateral,z=radius[i];p,n=spine[k]
            return p+width[k]*lateral*w+n*z
        f.surface(sweep,len(radius),len(points)-1,133,color,joint,closed=True,caps=True,
            uv=lambda u,v,i,k:(radius[i%len(radius)][0]*.5+.5,length[k]))
        return spine
    def brow(a):return .061-.036*ramp(abs(a),.0,1.337)
    b=strap([(a,brow(a)) for a in arc(-1.736,1.736,46)],.0167,.005)
    nose=strap([(a,.485-.015*cos(a)) for a in arc(-pi,pi,71)],.0159,.0046)
    for i in range(2,len(b)-1,2) if f.detail else []:
        p,n=b[i]
        f.ball(p+n*.0057,(.004,.004,.0045),GOLD,GILT,joint,8,4)
    for side,key in SIDE:
        track=[(0.,1.341),(.021,1.554),(.077,1.644),(.164,1.693),(.274,1.641),
               (.35,1.58),(.433,1.573),(.501,1.629),(.556,1.722)]
        pieces=[(side*bicubic(track,s)[0],s) for s in arc(.001,.556,48)]
        cheek=strap(pieces,.014,.001)
        throat=strap([(side*a,.029+.279*ramp(a,1.421,3.23)) for a in arc(1.436,pi,31)],.0114,.005)
        for j,rad in [(4,.015),(8,.0067),(18,.0072),(37,.0064),(42,.0121),(47,.0068)] if f.detail else []:
            p,n=cheek[j]
            center=p+n*.0097
            f.ball(center,(.0077,rad,rad),GOLD,GILT,joint,11,6)
            if rad>.011:
                f.ring(center+V((side*.005,0,0)),rad*.76,rad*.74,.0029,GOLD,BRONZE,joint,14,5,rot=(0,0,pi/2))
                f.ball(center+n*.0079,(.0037,.0049,.0049),ENAMEL,0x962c22,joint,9,5)
        p=cheek[-1][0]+X*side*.013+S*.023
        f.ring(p,.036,.036,.0052,GOLD,GILT,joint,23 if f.detail else 9,6 if f.detail else 3,rot=(0,0,pi/2))
        end=at(side*lip(.58),.58,.003)
        f.tube([end,p],.0083,IRON,0x8d7254,joint,9,caps=True)
        if f.detail:f.ball(p,(.0087,.012,.012),GOLD,BRONZE,joint,10,6)
        take=p+V((side*.003,.005,.036))
        f.tube([p+D*.009,take],.0047,IRON,0xaea38d,joint,8,caps=True)
        # Fit the rein through a small keeper at the side of the bit.
        if f.detail:f.ring(take,.0124,.013,.0038,GOLD,GILT,joint,14,5,rot=(.34,0,pi/2))
        pts=spline([take,(.195*side,1.559,-1.154),(.253*side,1.491,-.85),(.252*side,1.53,-.569),(.136*side,1.753,-.321)],6)
        def rein(u,v,i,k):return ('poll','barrel',ease(v*1.65)) if v<.61 else ('barrel','rein.'+key,ease((v-.61)/.39))
        if not f.detail:pts=pts[::2]
        f.tube(pts,.009,LEATHER,BROWN,rein,8 if f.detail else 4,oval=1.379)
        if f.detail:f.tube([v+V((.007*side,.005,0)) for v in pts],.0022,GOLD,BRONZE,rein,4)

def features(f):
    for side,key in SIDE:
        f.joint('eyelid.'+key,tuple(at(side*1.209,.186)),'poll')
        f.joint('globe.'+key,tuple(at(side*1.209,.186)),'poll')
        f.joint('flare.'+key,tuple(at(side*.91,.622)),'poll')
    skin(f)
    for side,key in SIDE:eye(f,side,key)
    ears(f)
    bands(f)
