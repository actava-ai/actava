"""The Sun Court. Elowen's coronet, fur tippet, collar of office and
a seated gown. The contours are individual pieces of the character rig.
"""
from person import *
from groom import tress

DAMASK=165
GILT=0xfac66c
REPOUSSE=0xaf6e2c
PEARLS=0xfff3d7
RUBY=0x992439
BALTIC=0x206273
SILK=0x2e4f71
LINING=0x152634
JET=0x372424


def droplet(f,p,j,rad,colour,angle=0,wide=.788):
    def loc(depth):
        return V(p)+V((-sin(angle)*depth,0,-cos(angle)*depth))
    a=(0,angle,0)
    n=15 if f.detail else 8
    f.ball(p,(wide*rad,rad,.323*rad),GOLD,GILT,j,n,6,rot=a)
    f.ball(loc(.206*rad),(.767*wide*rad,.782*rad,.374*rad),ENAMEL,colour,j,n,6,rot=a)


def coronet(f):
    f.group('Headdress')
    j='head';d=f.detail
    n=96 if d else 36 if f.middle else 16
    def band(a,y,r=.0):
        delta=.018*ease(abs(sin(a*.5))*1.218)
        return V(((.112+r)*sin(a),1.767+y+delta,-.003-(.128+r)*cos(a)))
    # The headband follows the hairline. Two raised lips and two twisted
    # wires enclose cabochons and panels of peacock-blue enamel.
    f.surface(lambda u,v,i,k:band(u*TAU,v*.036,-.0011),n,1,GOLD,REPOUSSE,j,closed=True,flip=True)
    circ=arc(-pi,pi,n)
    for offset in (.001,.035):
        f.tube([band(a,offset,.0014) for a in circ],.00411,GOLD,GILT,j,7 if d else 4,ref=(0,1,0))
    if d:
        f.surface(lambda u,v,i,k:band(u*TAU,.009+v*.018,.0008),n,1,ENAMEL,0x162e36,j,closed=True,flip=True)
        for y in [.007,.029]:
            f.tube([band(a,y,.0023) for a in circ],.00146,GOLD,GILT,j,6,ref=(0,1,0))
    for i in range(-6,6):
        a=i*pi/6
        scale=1.13 if i==0 else 1. if i%2==0 else .653
        if d or i%2==0:
            droplet(f,band(a,.018,.0047),j,.0121 if i==0 else .0097,RUBY if i%2==0 else BALTIC,-a)
        if d:
            for k in [-1,1]:
                f.ball(band(a+k*.107,.019,.004),(.0036,)*3,PEARL,PEARLS,j,7,5)
        foot=band(a,.031)
        def node(x,y,r):
            return band(a+x*scale,.032+scale*y,r*scale)
        f.tube([node(0,y,r) for y,r in [(0,.0),(.018,.003),(.035,.006),(.068,.018)]],
            [.013*scale,.006*scale,.012*scale,.0019],GOLD,GILT,j,8 if d else 5,ref=(cos(a),0,sin(a)),oval=.427)
        f.ball(node(0,.071,.018),(.0052*scale,)*3,PEARL,PEARLS,j,8 if d else 5,4)
        if not d and not f.middle:continue
        for s in [-1,1]:
            # Forked fleur-de-lis, swept out from the central thorn.
            points=[node(s*x,y,r) for x,y,r in [(.0,.004,0),(.116,.019,.004),
                (.139,.033,.009),(.083,.045,.011),(.077,.048,.012)]]
            f.tube(points,[.0031,.0053*scale,.0062*scale,.0022,.0009],GOLD,GILT,j,7 if d else 4)
            if d:
                f.tube([node(s*t,.001+.021*sin(pi*t/.243),.004) for t in arc(0,.243,9)],.0019,GOLD,GILT,j,5)
                f.ball(node(s*.234,.004,.006),(.0036,)*3,GOLD,GILT,j,6,4)
        if d:
            droplet(f,node(0,.034,.0127),j,.0071*scale,RUBY if i==0 else BALTIC,-a)
    if d or f.middle:
        for s in [-1,1]:
            # Gold and freshwater pearl earrings hanging in front of the plaits.
            q=V((.099*s,1.631,-.039))
            f.ball(q,(.0059,.0064,.0073),GOLD,GILT,j,9,6)
            f.ring(q+V((0,-.011,0)),.0068,.0105,.00128,GOLD,GILT,j,13,5,rot=(pi/2,-.724*s,0))
            f.ball(q+V((0,-.025,0)),(.0054,.0093,.0054),PEARL,PEARLS,j,11,7)
        for i in range(17):
            a=(i-8)*.056
            t=1-abs(i-8)/8
            f.ball(band(a,.001-.013*t*t,.0),(.00243,.003,.00246),PEARL,PEARLS,j,7,4)
        droplet(f,band(0,-.006,.003),j,.0119,RUBY)


def mantle(f):
    f.group('Winter mantle')
    d=f.detail;j='spine'
    n=62 if d else 27 if f.middle else 14
    # An opening at the throat exposes the high velvet neck.
    f.shell([(1.341,.193,.177,-.018),(1.434,.202,.165,-.016),(1.467,.199,.155,-.016),
        (1.496,.196,.131,-.008),(1.512,.177,.109),(1.528,.106,.089),
        (1.541,.083,.082),(1.563,.077,.076),(1.584,.071,.068),(1.585,.052,.053)],
        LINEN,SILK,j,n,shape=lambda a,k,p:p+V((sin(a),.23,cos(a)))*(.0063*sin(19*a+.397*k)*ease((7.87-k)*.416)))
    for y,w,r in [(1.565,.079,.079),(1.581,.074,.071)]:
        f.ring((0,y,0),w,r,.0031,GOLD,GILT,j,n,5)
    if d:
        for sign in [-1,1]:
            f.tube([(.078*sin(a),1.573+sign*.0031*sin(a*29.),-.077*cos(a))
                    for a in arc(-1.94,1.94,142)],.00108,GOLD,GILT,j,5,ref=(0,1,0))
        # A garnet and three little pearls over the velvet pleats.
        f.tube([(.084*sin(a),1.528+.021*abs(a),-.101*cos(a)) for a in arc(-1.527,1.527,39)],
               .00257,GOLD,REPOUSSE,j,7,ref=(0,1,0))
        droplet(f,(0,1.524,-.108),j,.0136,RUBY)
        for k in [-1,0,1]:f.ball((k*.0061,1.504+.004*abs(k),-.142),(.00374,)*3,PEARL,PEARLS,j,8,4)
    rows=[(1.431,.341,.191),(1.432,.364,.21),(1.453,.378,.219),
          (1.481,.366,.218),(1.513,.334,.206),(1.54,.284,.181),
          (1.548,.186,.147),(1.556,.143,.117),(1.553,.094,.101),(1.531,.081,.091)]
    def point(a,k,r=.0):
        y,w,h=rows[k]
        t=k/9
        fr=max(cos(a),.0)
        dh=.0038*cos(7*a+t*6.94)+.0051*sin(13*a-t*4.97)
        low=fr**5*(.144-.081*t)
        return V(((w+r+dh)*sin(a),y-low+dh*.94,-.017-(h+r+dh)*cos(a)))
    f.surface(lambda u,v,i,k:point(u*TAU,k),n,9,LINEN,0xffedce,j,closed=True,flip=True,
        uv=lambda u,v,i,k:(u*3,v*.65))
    for k,r,s in [(1,.003,REPOUSSE),(1,.008,GILT),(8,.003,REPOUSSE)]:
        f.tube([point(a,k,r) for a in arc(-pi,pi,n)],.00417,GOLD,s,j,6,ref=(0,1,0))
    if d:
        rng=random.Random(170113)
        # The coat follows the changing slope of the stole. A scattered
        # outer layer of shorter silk fibres overlaps the white underfur.
        def at(a,h,reach=0):
            k=int(clamp(h,0,8))
            vert=V((sin(a),.581+.081*h,-cos(a))).normalized()
            return point(a,k).lerp(point(a,k+1),clamp(h-k))+vert*reach
        palette=[0xf9ebd2,0xf2e1c9,0xf4e2c1,0xe1ceb4,0xfff4df,0xeed9bf,0xf9e9cf]
        for i in range(1068):
            a=rng.uniform(-pi,pi) if i<747 else rng.uniform(-1.491,1.491)
            k=rng.uniform(1.44,9.067)
            depth=rng.uniform(.0021,.0094)
            broad=i%3!=0
            spread=rng.uniform(.0082,.0172) if broad else rng.uniform(.0071,.0124)
            spread*=1.21-.076*k
            advance=rng.uniform(.609,1.456)*(.894 if broad else .736)
            drift=rng.uniform(-.079,.081)-.042*sin(a*7+k)
            out=(sin(a),.381+k*.074,-cos(a))
            q=at(a,k,depth*.27)
            mid=at(a+drift*.47,k-advance*.571,depth+.00469)
            tip=at(a+drift,k-advance,depth+.00651)
            tip.y-=rng.uniform(.00181,.00971)
            col=rng.choice(palette)
            tress(f,[q,mid,tip],spread,rng,67 if broad else 68,out,col,steps=1,part=j)
        # Ermine spots taper towards the tips of the dark guard hairs.
        for i in range(-16,16):
            a=i*pi/16
            for k in ([4.51,7.437] if i%2==0 else [6.21]):
                for n0 in range(5):
                    arc0=a+rng.uniform(-.022,.022)
                    l=k+rng.uniform(-.169,.131)
                    p=at(arc0,l,.0097)
                    q=at(arc0+.027,l-rng.uniform(.81,1.321),.0184)
                    q.y-=.0068
                    m=p.lerp(q,.527)+V((.0036*sin(a),.0056,-.0034*cos(a)))
                    tress(f,[p,m,q],lambda t:.00221+.00238*t,rng,
                          68 if n0 else 67,(sin(a),.476,-cos(a)),rng.choice([JET,0x493327,0x322022]),steps=1,part=j)
    # A double row of pearls hangs between the shoulder clasps.
    def loop(a,low=.0):
        t=a/.844
        q=point(a,2,.018)
        q.y=1.286-low+(.174+low)*t*t
        return q
    if d or f.middle:
        for q in [.0,.028]:
            f.tube([loop(a,q) for a in arc(-.844,.844,38)],.0031,GOLD,GILT,j,6,ref=(0,1,0))
        if d:
            for a in arc(-.804,.804,36):
                f.ball(loop(a,.028),(.00667,)*3,PEARL,PEARLS,j,8,5)
            for a in arc(-.75,.75,18):
                q=loop(a)
                f.ball(q,(.008,.008,.0041),GOLD,GILT,j,8,5)
                f.ball(q+V((0,0,-.0037)),(.0045,.0044,.0037),ENAMEL,BALTIC,j,7,5)
    for side in (-1,1):
        droplet(f,loop(.844*side),j,.0263,BALTIC,-side*.736,.96)
    center=loop(0,.014)
    center.z-=.014
    f.ball(center,(.043,.039,.009),GOLD,REPOUSSE,j,n//2,7)
    if d:
        for a in arc(0,TAU,12)[:-1]:
            at=center+V((.033*sin(a),.036*cos(a),-.0078))
            f.ball(at,(.0094,.016,.0063),GOLD,GILT,j,7,4,rot=(0,0,-a))
            f.ball(at+V((0,0,-.0043)),(.0049,.0063,.0037),PEARL,PEARLS,j,7,4)
    droplet(f,center+V((0,0,-.0117)),j,.032,RUBY)
    droplet(f,center+V((0,-.061,-.001)),j,.017,BALTIC)


def train(f):
    f.group('The long gown')
    d=f.detail;j='pelvis'
    n=96 if d else 40 if f.middle else 21
    # Cross sections over a seated lap. Back of the skirt gathers on the
    # cushion and the hem breaks on the carpet over the edge of the apron.
    # Height, half span, back, front, fall at the side, rear offset in Y.
    rows=[
        (.269,.679,-.481,-.94,.0,.162),
        (.272,.669,-.477,-.911,.0,.186),
        (.287,.648,-.452,-.883,.003,.212),
        (.307,.619,-.418,-.858,.012,.218),
        (.352,.582,-.391,-.82,.019,.253),
        (.406,.548,-.369,-.801,.031,.304),
        (.568,.494,-.291,-.762,.05,.319),
        (.723,.434,-.104,-.692,.061,.168),
        (.852,.383,.021,-.611,.051,.052),
        (.972,.346,.137,-.567,.079,-.057),
        (1.017,.324,.142,-.527,.112,-.096),
        (1.042,.304,.144,-.465,.11,-.118),
        (1.051,.293,.151,-.414,.095,-.12),
        (1.043,.277,.154,-.356,.082,-.096),
        (1.035,.252,.154,-.296,.061,-.082),
        (1.047,.239,.157,-.233,.037,-.069),
        (1.062,.21,.146,-.184,.011,-.029),
        (1.109,.167,.127,-.127,.0,.0),
        (1.143,.144,.118,-.129,.0,.0)]
    def point(a,k,delta=0):
        y,w,back,front,fall,up=rows[k]
        sn=sin(a);cs=cos(a);t=k/18
        u=(1-cs)*.5
        x=w*sn
        z=lerp(back,front,u)
        # The hem splays out over the step with diminishing vertical folds.
        ridges=sin(17*a+2.3*t+1.26*sin(6*a-3.7*t))+.51*cos(9*a-5*t)+.29*sin(27*a+1.36*t)
        wv=.0303*(1.-.779*t)*ridges+.0083*cos(8*a+13*t)
        pool=(1-ease(k*.171))*(.024*cos(8*a)+.021*sin(12*a+.39))
        knees=ease((k-8)*.274)*ease((17-k)*.271)*u**3
        y+=up*max(0,cs)**2-fall*sn**2
        y+=ease(k*.127)*wv*.292+.013*pool
        y+=knees*(.0227*sin(a*9)**2+.0145*ridge(a,t)-.024*cos(a*4))
        radial=wv+pool+delta
        x+=sn*radial
        z+=cs*radial
        y+=delta*knees
        return V((x,y,z))
    def ridge(a,t):return .418*cos(a*18+t*26)+sin(31*t-4*a)
    levels=range(len(rows)) if d else (0,2,4,6,8,9,11,13,15,17,18)
    f.surface(lambda u,v,i,k:point(TAU*u,levels[k]),n,len(levels)-1,DAMASK,SILK,j,closed=True,
        ao=lambda u,v,i,k:.82+.12*v+.054*sin(17*u*TAU+v*2.3),
        uv=lambda u,v,i,k:(u*2.,levels[k]/18))
    # Woven patterned orphrey. Match the rim to the actual seam vertices.
    f.surface(lambda u,v,i,k:point(TAU*u,[1,2,3,4][k],.0041),n,3,LINEN,0xbb8242,j,closed=True,
        uv=lambda u,v,i,k:(u*4,v*.137))
    for k in (1,3,4):
        f.tube([point(a,k,.005) for a in arc(0,TAU,n)],.0041,GOLD,GILT,j,6 if d else 4,ref=(0,1,0))
    if d:
        for i in range(-23,24):
            p=point(pi+i*TAU/n,2,.008)
            f.ball(p,(.0122,.0072,.0063),ENAMEL,RUBY if i%3==0 else BALTIC,j,6,4)
        for sign in [-1,1]:
            for tilt in [.0,.063]:
                f.tube([point(pi+sign*(.263+tilt),k,.007) for k in range(1,18)],.0038,GOLD,GILT,j,5)
            for k in range(5,16):
                p=point(pi+sign*.295,k,.007)
                f.ball(p,(.0077,.0088,.007),PEARL,PEARLS,j,7,5)
    # Belt lies between bodice and full skirt.
    f.shell([(1.081,.215,.177),(1.129,.191,.161),(1.156,.187,.163)],LINEN,LINING,j,n)
    for y,w,h in [(1.083,.215,.177),(1.154,.187,.163)]:
        f.ring((0,y,0),w,h,.0068,GOLD,GILT,j,n,6)
    droplet(f,(0,1.122,-.179),j,.039,BALTIC,0,1.097)


def regalia(f):
    train(f)
    mantle(f)
    for s,k in SIDES:
        j='lower.'+k
        for q in (0,.021):
            f.ring((.312*s,.947+q,-.086+q*.28),.063,.069,.0054,GOLD,GILT,j,16,6)
        if f.detail:
            for a in arc(-pi,pi,14)[:-1]:
                f.ball((.313*s+.066*sin(a),.956,-.081-.069*cos(a)),(.006,)*3,PEARL,PEARLS,j,7,4)
            f.ball((.372*s,.959,-.106),(.009,.016,.014),GOLD,GILT,j,11,7)
            f.ball((.377*s,.959,-.106),(.008,.011,.009),ENAMEL,RUBY,j,10,6)


def hands(f,s,k):
    j='hand.'+k
    f.group('The right of seal '+k)
    skin=f.skin; d=f.detail
    n=16 if d else 9
    # Wrist, thumb pad, knuckles. Local palm normal points towards -s X.
    def q(x,y,z):
        return V((s*(.313+x/.775),.944-y,-.088+z/.952))
    f.shell([(.944-y,rx/.775,rz/.952,-.088+z/.952,s*(.313+x/.775))
        for y,rx,rz,z,x in [(.094,.008,.033,-.003,.002),(.08,.015,.038,-.002,.003),
            (.064,.017,.039,0,.002),(.052,.0185,.039,-.001,0),
            (.034,.019,.037,0.,-.001),(.019,.017,.033,0,-.0015),(.0,.019,.032,.0,0),
            (-.021,.023,.033,.0,0)]],SKIN,skin,j,n,caps=True)
    f.ball(q(-.011,.038,-.021),(.018,.031,.019),SKIN,skin,j,n,8)
    thumb=[q(x,y,z) for x,y,z in [(-.005,.018,-.027),(-.016,.044,-.034),(-.026,.059,-.042),
        (-.033,.075,-.046),(-.036,.093,-.048),(-.035,.099,-.047)]]
    f.tube(thumb,[.016,.015,.013,.011,.009,.004],SKIN,skin,j,10 if d else 6,caps=True)
    if d:f.ball(q(-.029,.091,-.056),(.0091,.0071,.0023),SKIN,tint(skin,1.045),j,8,6,rot=(0,.411*s,0))
    for i in range(4):
        z=-.0291+i*.0189
        m=[1.,1.08,.974,.796][i];r=[.0091,.00936,.00868,.00797][i]
        cy=.081-.004*(i==3)
        curl=[.74,.899,.978,1.009][i]
        def digit(x,y):
            return q(x*curl,cy+y*m,z+.114*(i-1.5)*y)
        pts=[digit(x,y) for x,y in [(.002,-.017),(.002,.003),(.0004,.019),(-.002,.028),
            (-.006,.039),(-.0121,.047),(-.014,.054),(-.0189,.064),(-.021,.069)]]
        widths=[1.19,1.127,.947,1.011,.86,.874,.747,.787,.331]
        if d:
            f.tube(pts,[r*t for t in widths],SKIN,skin,j,9,caps=True)
            f.ball(digit(-.0079,.0594),(.00196,.00721*m,r*.621),SKIN,tint(skin,1.039),j,9,6,rot=(0,0,-s*.453))
            # Long extensor lines taper into the knuckle.
            f.tube([q(.014,.018,z*.61),q(.017,.053,z*.9),q(.017,.066,z),q(.014,.083,z)],
                [.0001,.0023,.003,.0002],SKIN,skin,j,6)
        else:
            f.tube(pts[::2],[r*t for t in widths[::2]],SKIN,skin,j,6,caps=True)
        if i==(2 if s>0 else 1):
            f.ring(digit(.0001,.012),r*1.16,r*1.11,.0024,GOLD,GILT,j,n,6)
            f.ball(digit(.015,.013),(.0042,.0059,.0062),GOLD,GILT,j,9,5)
            f.ball(digit(.0186,.013),(.0047,.0041,.0047),ENAMEL,BALTIC if s>0 else RUBY,j,8,5)
