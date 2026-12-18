"""Continuous facial surface and features on the shared head pivot."""
from forge import *

# elevation, bizygomatic half-width, front, back. Nose and brows are
# continuous displacements in the frontal region of this Catmull-Rom loft.
cranium=[
    (1.582,.019,-.087,-.046),(1.588,.031,-.114,-.028),
    (1.597,.043,-.125,.0),(1.613,.058,-.124,.029),
    (1.624,.065,-.126,.048),(1.637,.071,-.125,.062),
    (1.65,.074,-.124,.072),(1.665,.079,-.122,.079),
    (1.681,.085,-.12,.088),(1.694,.086,-.118,.094),
    (1.703,.086,-.119,.096),(1.716,.085,-.12,.097),
    (1.728,.085,-.121,.098),(1.743,.085,-.121,.099),
    (1.764,.085,-.12,.096),(1.789,.082,-.114,.087),
    (1.818,.071,-.092,.069),(1.841,.042,-.063,.051),
    (1.852,.003,-.008,.013)]
def sampleHead(y):
    i=next((i for i in range(len(cranium)-1) if cranium[i+1][0]>=y),len(cranium)-2)
    a,b,c,d=[cranium[max(0,min(len(cranium)-1,i+off))] for off in [-1,0,1,2]]
    t=clamp((y-b[0])/(c[0]-b[0]))
    def sample(a,b,c,d):
        return b+.5*t*((c-a)+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a)))
    return [sample(a[j],b[j],c[j],d[j]) for j in range(1,4)]
def bell(x):
    return exp(-x*x)
def face(f,width):
    j='head'
    skin=f.skin
    street=f.middle
    close=not street and f.idx in (0,2,3,4,5,6,7,8,12,13,15,16,17,20,22,23,24)
    male=not f.female
    # The underlying landmarks vary with the character. Dimensions are in m.
    # Keep the resting lids and the nasal / orbital forms on one surface.
    seed=random.Random(1331+f.idx*53)
    nose,eyes,jaw,chisel,arch,slant,full,cheek,chin={
        'Elowen':(.988,.03231,.971,1.117,1.7168,.00014,1.018,1.041,.98),
        'Ysra':(.942,.03105,1.009,1.033,1.71477,.00184,1.098,.967,1.047),
        'Mara':(1.138,.0327,.959,.744,1.718,-.00046,1.144,1.189,1.047),
        'Davia':(.908,.0311,.916,1.071,1.718,.00196,1.088,.91,.823),
        'Aldren':(1.145,.0321,1.079,1.233,1.713,.00108,.911,1.085,1.287)
    }.get(f.name.removesuffix('Street'),(seed.uniform(.982,1.246) if male else seed.uniform(.88,1.16),
        seed.uniform(.0294,.034),seed.uniform(.93,1.119) if male else seed.uniform(.894,1.052),
        seed.uniform(.755,1.189),seed.uniform(1.712,1.717),seed.uniform(-.00086,.00284),
        seed.uniform(.756,1.117),seed.uniform(.826,1.187),seed.uniform(.881,1.247)))
    skew=seed.uniform(-.0016,.0023)
    def shape(y):
        w,a,b=sampleHead(y)
        taper=bell((y-1.627)/.039)
        w*=width*(1.+(jaw-1.)*taper+.019*(cheek-1.)*bell((y-1.674)/.025))
        return w,a,b
    def offset(x,y):
        u=abs(x)
        # A shallow temporal hollow and an oblique cheek plane, tapering
        # into the lower cheek and the masseter at the mandibular corner.
        cheeks=.0105*cheek*bell((y-1.678-(u-.046)*.206)/.026)*bell((u-.046)/.026)
        cheeks+=.0037*bell((y-1.668-(u-.033)*.337)/.016)*bell((u-.031)/.014)
        cheeks-=.00176*bell((y-1.684-(u-.02)*.117)/.0049)*bell((u-.025)/.01)
        cheeks-=.0022*chisel*bell((y-1.648-(u-.049)*.206)/.02)*bell((u-.057)/.016)
        cheeks+=.0051*bell((y-1.631)/.017)*bell((u-.057)/.017)
        planes=.0098*bell((u-.04)/.032)*bell((y-1.707)/.101)
        planes-=.0024*bell((u-.074)/.013)*bell((y-1.709)/.025)
        planes-=.0023*chisel*bell((u-.0199-.488*(1.654-y))/.0043)*bell((y-1.641)/.016)
        planes+=.00353*bell((u-.038)/.023)*bell((y-1.642)/.031)
        planes+=.00147*bell((u-.003)/.016)*bell((y-1.736)/.014)
        if f.idx==24:
            planes-=.00094*bell((u-.0194-.419*(1.654-y))/.00471)*bell((y-1.643)/.019)
            planes-=.00135*bell((u-.042)/.014)*bell((y-1.648-(u-.042)*.472)/.014)
            planes+=.00166*bell((u-.034)/.022)*bell((y-1.676)/.021)
            planes-=.00134*bell((u-.00999)/.00364)*bell((y-1.724)/.014)
        a=abs(x-skew*bell((y-1.67)/.036))
        bridge=bell(a/.0109)*(.0168*bell((y-1.674)/.0333)+.00647*bell((y-1.714)/.021))
        bridge+=.0039*bell(a/.0163)*bell((y-1.675)/.026)
        tip=.0128*bell((y-1.658)/.0091)*bell(a/.0127)+.00186*bell((y-1.655)/.0066)*bell((a-.0061)/.0038)
        wings=.0138*bell((a-.0121)/.00677)*bell((y-1.655)/.00686)
        wings-=.0028*bell((a-.0191)/.00234)*bell((y-1.653)/.0068)
        septum=.0062*bell(a/.00437)*bell((y-1.649)/.00548)
        nostrils=.00536*bell((a-.0091)/.00427)*bell((y-1.65031-.386*(a-.0096))/.00221)
        hollow=-.0098*bell((u-eyes)/.02)*bell((y-1.702)/.0132)
        hollow-=.0033*bell((u-eyes)/.023)*bell((y-1.691-(u-eyes)*.109)/.0091)
        hollow+=.0016*bell((u-eyes)/.019)*bell((y-1.69)/.0036)
        hollow-=.00156*bell((u-eyes)/.016)*bell((y-1.687-.011*((u-eyes)*53)**2)/.0027)
        brow=(.0061 if f.female else .0084)*bell((u-.029)/.032)*bell((y-arch-(u-.02)*.067)/.0096)
        brow-=.00164*bell((u-.009)/.0025)*bell((y-arch)/.0134)
        chinLine=.0056*chin*bell((y-1.599)/.012)*bell(u/.022)-.005*bell((y-1.614)/.0051)*bell(u/.022)
        lips=.0077*full*bell((y-1.628)/.018)*bell(u/.027)
        lips+=.00184*bell((y-1.628)/.012)*bell((u-.017)/.017)
        lips+=.0022*bell((u-.0054)/.0032)*bell((y-1.641)/.0087)
        lips-=.00252*bell((u-.026)/.0044)*bell((y-1.624)/.00523)
        lips-=.00089*bell(u/.00312)*bell((y-1.639)/.00744)
        return cheeks+planes+nose*(bridge+tip+wings+septum-nostrils)+hollow+brow+lips+chinLine
    def frontal(x,y):
        w,a,b=shape(y)
        t=sqrt(clamp(1-(x/w)**2))
        return (a+b)*.5-(b-a)*.5*t-offset(x,y)*ease(t*2)
    f.faceDepth=frontal
    f.faceWidth=lambda y:shape(y)[0]
    def xyz(x,y,gap=0):
        return (x,y,frontal(x,y)-gap)
    elev=[1.582,1.588,1.595,1.604,1.612,1.619,1.624,1.629,1.638,
         1.646,1.65,1.653,1.656,1.659,1.663,1.667,1.674,1.683,1.691,1.697,1.703,1.708,1.714,1.72,1.726,1.733,1.748,1.769,1.792,1.814,1.832,1.846,1.852]
    if street:elev=elev[0::2]+([] if len(elev)%2 else [elev[-1]])
    if close:
        elev=sorted(set(elev+[(a+b)*.5 for a,b in zip(elev,elev[1:])]+
                    [1.647,1.649,1.65075,1.65225,1.654,1.65525,1.66,1.688,1.6924,1.6955]))
    def head(u,v,i,k):
        t=u*2-1
        # Extra loops in the centre of the face for the nasal bridge.
        angle=.923*t+2.21859265*t**3+pi
        y=elev[k]
        w,a,b=shape(y)
        x=w*sin(angle)
        h=(a+b)/2+cos(angle)*(b-a)*.5-offset(x,y)*ease(-cos(angle)*2)
        return (x,y,h)
    def shade(u,v,i,k):
        x,y,z=head(u,v,i,k)
        eye=.271*bell((y-1.702)/.016)*bell((abs(x)-eyes)/.023)
        a=abs(x-skew*.739)
        hole=.489*bell((y-1.65044-.317*(a-.01))/.0032)*bell((a-.0095)/.0045)+.116*bell((y-1.648)/.004)*bell(x/.019)
        mouth=.094*bell((y-1.626)/.006)*bell(x/.026)
        hair=.21*ease((y-1.735)/.051)+.214*ease((abs(x)-.068)/.022)
        return clamp(1.-eye-hole-mouth-hair-.17*(1-ease((y-1.581)/.028)))
    def texture(u,v,i,k):
        x,y,z=head(u,v,i,k)
        return .5+x/.23,(y-1.58)/.28
    def lower(u,v,i,k):
        x,y,z=head(u,v,i,k)
        t=ease((1.633-y)*59)*ease((.002-z)*16)
        if close and z<-.074 and 1.702<y<1.737:
            amount=bell((y-arch-.0034)/.00931)*bell((abs(x)-.03)/.033)
            return (j,'brow.'+('L' if x<0 else 'R'),amount*.657)
        return (j,'jaw',t*.917)
    bearded=male and f.hat not in ('cap','mask','kettle','spikes')
    if f.idx==24:layer=182
    elif f.female:layer=56 if f.idx==0 else 154 if f.idx%2 else 58
    elif bearded:layer=156 if f.idx in (5,9,10,20) else 155
    else:layer=157 if f.idx==17 else 57+2*(f.idx%2)
    f.surface(head,124 if close else 36 if street else 58,len(elev)-1,layer,skin,lower,closed=True,ao=shade,caps=True,uv=texture)
    def blend(c1,c2,amt):
        return sum(round(lerp(i,j,amt))<<k for i,j,k in zip(C(c1),C(c2),(16,8,0)))
    lip=blend(skin,0xa13d42,.623 if f.female else .42)
    rng=random.Random(7319+f.idx*418)
    for s in [-1,1]:
        # Mesh the visible cornea between two independently shaped arcs.
        # Its UV coordinates are distances from the optical axis in cm.
        aperture=(.03092 if f.female else .03062)+(cheek-1.)*.0021
        base=1.69987+s*skew*.34
        # A tilted chord through the two canthi, the bulge of the globe and
        # a second, smaller radius at the transparent cornea. A displacement
        # along the nasal slope alone would give nearly planar eyes.
        inner=frontal(s*(eyes-aperture*.5),base-slant*.5)-.000561
        outer=frontal(s*(eyes+aperture*.5),base+slant*.5)-.000493
        wide=(1.+.029*s*sin(1.16*f.idx+1.76)+.022*cos(f.idx*2.7))*(1 if f.female else .912)
        if f.idx==24:wide*=.917
        def eye(u,v,i,k):
            x=s*(eyes+(u-.5)*aperture)
            arch0=sin(pi*u)**.724
            upper=.00571*arch0*(1.276-u*.523-.151*bell((u-.084)/.094))
            lower=-.00429*arch0*(.641+.69*u+.063*bell((u-.12)/.16))
            dy=lerp(lower,upper,v)*wide
            y=base+slant*(u-.5)+dy
            axis=lerp(inner,outer,u)
            cx=x-s*(eyes-.000631)
            cap=.00101*bell(cx/.00512)*bell((y-base-.00031)/.00596)
            sag=arch0*(.00651+(outer-inner)*(u-.5)*.822)
            z=axis-sag-cap+dy*dy*42.
            return x,y,z
        def eyeUV(u,v,i,k):
            x,y,z=eye(u,v,i,k)
            return (x-s*(eyes-.000631))*99,(y-base-.000726)*91.5
        iris=[0x526752,0x745238,0x5a321e,0x4f2d19,0x476268][f.idx%5]
        f.surface(eye,28 if close else 12,11 if close else 4,115,iris,j,flip=s>0,uv=eyeUV,
            ao=lambda u,v,i,k:(.431+.563*sin(pi*u)**.67)*(.948-.67*ease((v-.527)*2.07)))
        if street:
            def eyebrow(u,v,i,k):
                h=(.00381 if male else .00264)*(.261+.765*sin(pi*u))
                return xyz(s*(.012+.049*u),arch+.00448*sin(u*pi)+(v*2-1)*h,.00234)
            f.surface(eyebrow,8,1,HAIR,tint(f.hair,.84),j,flip=s>0)
            f.ball((s*.083*width,1.677,-.011),(.0124,.032,.02),SKIN,skin,j,8,5)
            f.ball(xyz(s*.00966+skew*.76,1.65013,.001),(.00348,.00161,.00166),MATTE,tint(skin,.293),j,6,3)
            continue
        x,y,z=eye(.046,.413,0,0)
        f.ball((x,y,z-.00048),(.00161,.001311,.00093),SKIN,blend(lip,skin,.207),j,8,5)
        def blink(u,v,i,k):
            return (j,'eyelid',sin(pi*u)**.692*(1-v)**1.174)
        def cover(u,v,i,k):
            x,y,z=eye(u,1,0,0)
            y+=(.0071+.00456*sin(pi*u)**.571)*v
            # The crease sits in the shadow beneath the brow. Widen the
            # arc over the inner corner, taper it towards the temple.
            wrinkle=.00187*sin(v*pi*1.117)*bell((v-.312)/.442)
            wrinkle-=.00166*bell((v-.548-.037*cos(pi*u))/.092)
            wrinkle+=.00063*bell((v-.77)/.136)
            return x,y,lerp(z-.001113,frontal(x,y)+.000239,ease(v))-wrinkle*sin(u*pi)**.561
        def margin(u,v,i,k):
            x,y,z=eye(u,0,0,0)
            y-=(.00503+.00534*sin(pi*u)**.74)*v
            reach=sin(u*pi)**.651
            swell=.000947*bell((v-.343)/.334)-.00021*bell((v-.734)/.164)
            return x,y,lerp(z-.000622,frontal(x,y)+.000431,ease(v))-reach*swell
        f.surface(cover,23,11,SKIN,blend(skin,lip,.258),blink,flip=s>0,
            ao=lambda u,v,i,k:.762+.171*v-.324*bell((v-.529)/.128))
        f.surface(margin,21,8,SKIN,blend(skin,lip,.165),j,flip=s<0,
            ao=lambda u,v,i,k:.771+.184*sin(v*pi)-.071*bell((v-.753)/.154))
        for i in [0,1]:
            pts=[eye(a,i,0,0) for a in arc(0,1,21)]
            qs=[(x,y+(2*i-1)*.000843,z-.000435) for x,y,z in pts]
            joint=(lambda u,v,i,k:(j,'eyelid',sin(pi*v)**.692)) if i else j
            f.tube(qs,[.000161+.000861*sin(t*pi)**.69 for t in arc(0,1,21)],SKIN,blend(skin,lip,.191 if i else .335),joint,6,ref=(0,1,0))
            f.tube([(x,y,z-.00034) for x,y,z in pts],[.000146+(.000584 if i else .000269)*sin(t*pi)**.743 for t in arc(0,1,21)],HAIR if i else SKIN,tint(f.hair,.279) if i else blend(skin,lip,.347),joint,5,ref=(0,1,0))
        crease=[cover(a,.549,0,0) for a in arc(.064,.968,20)]
        f.tube(crease,.000284,SKIN,tint(skin,.457),j,5,ref=(0,1,0))
        if close:
            # Moist meniscus on the lower lid and a fine line of lashes.
            marginPath=[]
            for t in arc(0,1,23):
                x,y,z=eye(.113+.823*t,0,0,0)
                marginPath.append((x,y+.000131,z-.000716))
            f.tube(marginPath,[.000089+.000141*sin(t*pi)**.76 for t in arc(0,1,23)],116,blend(skin,lip,.496),j,4,ref=(0,1,0))
            for t in arc(.132,.974,29):
                x,y,z=eye(t,0,0,0)
                l=sin(pi*t)**.63
                tip=(x+s*rng.uniform(.00023,.00244),y-l*rng.uniform(.00155,.00293),z-.00259*l)
                f.tube([(x,y-.00051,z-.00123),tip],[.000174,.000033],HAIR,tint(f.hair,.667),j,3)
        start=arch-.00163-.00079*s+skew*.386*s+.0006*cos(f.idx*1.37+s)
        bend=.00471+.00117*sin(f.idx*6.84)+.00055*s
        if f.idx==24:bend+=.0021;start-=.0007
        span=.04578+.0032*cos(f.idx*8.17)
        def at(u):
            x=.01112+span*u
            y=start+bend*(.617*sin(u*2.767)+.396*ease(u*1.703))+.00127*u-.00314*ease((u-.634)*2.71)
            return x,y
        browID='brow.'+('L' if s==-1 else 'R')
        def brow(u,v,i,k):
            x,y=at(u)
            h=(.00377 if male else .00283)*(.088+.883*sin((.177+.815*clamp(u))*pi*.995)**.681)
            return xyz(s*x,y+(v*2-1)*h,-.00026+.00139*sin(v*pi))
        f.surface(brow,24,5,SKIN,blend(tint(f.hair,.698),skin,.412),browID,flip=s>0,ao=lambda u,v,i,k:.71+.27*(2*v-1)**2)
        if close:
            for i in range(236):
                u=rng.uniform(-.057,1.012)
                x,y,z=brow(u,rng.uniform(-.143,.972),0,0)
                dy=rng.uniform(-.00037,.00196)-.00267*u+.00262*(1.-u)
                reach=rng.uniform(.00331,.00834)*(.54+.46*ease((u+.01)*6.8))
                b=[(x,y,z-.00026),xyz(x+reach*.45*s,y+dy*.756,.001823),xyz(x+reach*s,y+dy,.001177)]
                f.tube(b,[.000096,.000147,.000018],117,tint(f.hair,rng.uniform(.451,1.003)),browID,3,ref=(0,1,0))
            for u in arc(.14,.978,58):
                x,y,z=eye(u,1,0,0)
                l=sin(u*pi)**.52
                tip=(x+rng.uniform(.00094,.00478)*s*u,y+l*rng.uniform(.00214,.00449),z-rng.uniform(.00511,.00662)*l-.00043)
                f.tube([(x,y,z-.00054),(x+.00074*s,y+.000118,z-.00386*l),tip],[.000294,.000182,.000027],HAIR,0x271a12,(j,'eyelid',sin(u*pi)**.692),3)
        # A hooded nostril runs under the alar wing.
        rim=[]
        for t in arc(0.,1.,12):
            x=s*(.00521+t*.00783)+skew*.701
            y=1.64932+.00252*t+.000743*sin(t*pi)
            rim.append(xyz(x,y,.00053))
        f.tube(rim,[.000171+.00112*sin(t*pi)**.676 for t in arc(0,1,12)],MATTE,tint(skin,.343),j,7,ref=(0,.7,.7))
        auricle(f,s,width,blend(skin,lip,.194),close)
        if f.female and f.hat not in ['wimple','coif']:
            f.ring((s*.09*width,1.639,-.012),.012,.014,.00142,GOLD,0xe9af52,j,23,6,rot=(pi/2,0,0))
            f.ball((s*.094*width,1.651,-.014),(.0029,.0034,.0027),GOLD,0xfacf78,j,9,5)
            f.ball((s*.09*width,1.625,-.012),(.0031,.0049,.0033),GOLD,0xb24b28,j,8,6)
    def mouth(u,v,i,k):
        t=2*u-1
        x=t*(.02749 if f.idx==24 else .02579 if f.female else .02831)
        a=(1-abs(t)**1.74)**.726
        center=bell(t/.28)
        peaks=bell((abs(t)-.274)/.194)
        corner=abs(t)**1.714
        b=1.62567-.00106*center+.000484*peaks+.00049*sin(t*1.89)+.000331*corner-.00114*bell((abs(t)-.81)/.193)
        if f.idx==24:b-=.00116*corner
        y=b+a*full*[-.006474,-.0051,-.00368,-.00113,0,.00128,.00381,.00568+.00147*peaks-.00073*center][k]
        depth=[.000096,.00231,.00438,.003017,.00237,.00442,.00483,.00064][k]
        y+=.000234*sin(x*153.38+.351*f.idx)*sin(pi*u)
        return xyz(x,y,.000198+a*full*depth*(1.+.083*center))
    def lipJoint(u,base):
        side='corner.'+('L' if u<.5 else 'R')
        return (base,side,ease((abs(u-.5)*2-.19)/.823))
    def lowerLip(u,v,i,k):
        return lipJoint(u,'jaw')
    def lipuv(u,v,i,k):
        return (u,v*.52)
    f.surface(mouth,34,4,116,lip,lowerLip,flip=True,ao=lambda u,v,i,k:.967-.236*ease((v-.68)*3.14),uv=lipuv)
    f.surface(lambda u,v,i,k:mouth(u,v,i,k+4),34,3,116,tint(lip,.883),lambda u,v,i,k:lipJoint(u,'lip'),flip=True,
        ao=lambda u,v,i,k:.718+.27*v,uv=lambda u,v,i,k:(u,.52+.48*v))
    def seam(u,v,i,k):
        x,y,z=mouth(u,.5,i,4)
        return x,y+(.000194+.000437*sin(u*pi)**.649)*(2*v-1),z-.000324
    f.surface(seam,34,1,MATTE,0x441d19,lambda u,v,i,k:lipJoint(u,'lip' if k else 'jaw'),flip=True)
    if close:
        # The upper incisors are only visible through the opened lip seam.
        for tooth in range(8):
            def teeth(u,v,i,k):
                x=.5+(tooth-4+.013+u*.974)*.0831
                a,b,c=seam(x,.77,0,0)
                return a,b-.000118*(1-v)+.000093*sin(pi*u),c-.000153
            f.surface(teeth,4,1,MATTE,0xbdab90,lambda u,v,i,k:('lip','jaw',(.039+.304*(1-v))*(1.-.031*(tooth-3.5)**2)),flip=True,
                ao=lambda u,v,i,k:.571+.346*sin(pi*u))

def auricle(f,s,width,col,close):
    """One continuous pinna from the ear canal to the rear of the lobe."""
    def pt(x,y,z):
        return V((s*width*(.089+.001*x+.000281*z+.000056*y),
                  1.677+.001*y,-.012+.001*z+.000097*y))
    profile=[(.014,-5.2,.246),(.236,-2.4,.453),(.327,.74,.633),(.46,2.44,.738),(.56,3.11,.866),
        (.626,2.3,.744),(.685,1.26,.661),(.738,2.11,.819),(.825,6.224,.96),(.896,6.681,.974),
        (.962,4.931,.961),(1,2.37,.818),(.918,-3.09,.682),(.75,-7.531,.539),(.04,-14.1,.26)]
    def at(u,v,i,k):
        t,d,_=profile[k];a=u*TAU
        c=cos(a);sn=sin(a)
        z=sn*(16.68+3.6*c)+2.66*c+1.673*cos(a*2.423)*sn*sn
        y=31.4*c+1.61*sn+1.16*sn*sn
        # The lobule has no cartilage, so the rim flattens at the bottom.
        soft=ease((-c-.384)*2.1)
        x=lerp(d,3.19-.641*t*t,soft*ease((d+3)*.272))
        x-=1.537*ease((-sn-.612)*3.546)
        return pt(x,t*y-(1-t)*4.31,t*z-(1-t)*4.86)
    f.surface(at,32 if close else 20,len(profile)-1,SKIN,col,'head',closed=True,flip=s>0,caps=True,ao=lambda u,v,i,k:profile[k][2])
    def piece(ps,diam,dye):
        path=spline([pt(*p) for p in ps],3)
        radius=[diam*.001*(.344+.653*sin(pi*t)**.381) for t in arc(0,1,len(path)-1)]
        f.tube(path,radius,SKIN,tint(col,dye),'head',7 if close else 5)
    # The fork of the antihelix and the ridge above the concha.
    piece([(1,-16,-4),(2.1,-11,3),(3.71,-2,7),(4.14,6,7),(4.05,13,5),(2,20,3)],2.049,.994)
    piece([(3.37,5,7),(3.96,9,3),(3,10,-.6),(2.32,9,-4)],1.583,.971)
    piece([(1.97,8,-1),(4.13,9,-6),(4.682,9,-11),(3.927,6,-13)],1.844,1.)
    f.ball(pt(.541,-3,-5),(.0029,.00534,.00454),SKIN,tint(col,.458),'head',9,6)
    f.ball(pt(3.982,-4,-11),(.004384,.00578,.00417),SKIN,col,'head',9,6)
    f.ball(pt(.878,-22,-2.924),(.00773,.01184,.00951),SKIN,col,'head',13,8)
