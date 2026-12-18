"""Patterns in metres. Cloth is built over the same upper body used by
each portrait, with extra cloth gathered at seams and a visible selvedge."""
from person import *
from groom import lock

def mantle(f):
    j='spine'
    gold=tint(f.trim,.957)
    captain=f.job=='captain'
    # A slack cowl. Four overlapping arcs of wool are gathered at the pins.
    rings=[(1.454,.24,.216,-.016),(1.454,.251,.224,-.016),(1.461,.253,.225,-.016),
           (1.472,.251,.221,-.016),(1.482,.239,.209,-.016),
           (1.479,.251,.216,-.016),(1.49,.25,.215,-.016),(1.506,.222,.194,-.012),
           (1.501,.229,.201,-.013),(1.513,.231,.203,-.013),(1.524,.222,.189,-.011),
           (1.546,.181,.15,-.005),(1.537,.198,.166,-.006),(1.549,.196,.162,-.005),
           (1.56,.171,.144,-.006),(1.577,.121,.106,-.004),(1.576,.126,.119,-.007),
           (1.586,.123,.114,-.006),(1.593,.104,.099,-.004),(1.596,.082,.076,0),
           (1.592,.061,.06,.002),(1.568,.047,.046,.004)]
    def point(a,k,offset=0):
        y,w,d,z=rings[k]
        sn,cs=sin(a),cos(a)
        t=k/(len(rings)-1)
        sway=(.0079*sin(5*a+6.61*t)+.0033*sin(11*a-2*t)+.0071*sin(a*3-3.49*t))*(1-t*.646)
        r=sway+.00361*cos(a*9.2+1.89*sin(5*a))*sin(pi*t)+offset
        drop=.049*max(0,-cs)**3*(1-t*.841)
        easeback=ease(t*3.7)*ease((1-t)*4.7)
        wave=(.0108*sin(3*a-2.74*t)+.0043*sin(7*a+t*1.29))*(.993-.824*t)
        wave+=easeback*(.0067*sin(a*4-6*t)+.0076*cos(2*a+8*t))
        return V(((w+r)*sn,y-drop+wave,z+(d+r)*cs))
    n=65 if f.detail and captain else 44 if f.detail else 14
    levels=range(len(rings)) if f.detail else (0,2,6,9,13,17,19,21)
    f.surface(lambda u,v,i,k:point(TAU*u,levels[k]),n,len(levels)-1,LINEN,f.wool,j,closed=True,
        uv=lambda u,v,i,k:(u*2.53,v*.64),ao=lambda u,v,i,k:.686 if levels[k] in [4,7,11,15] else .934)
    if f.middle and captain:
        f.ball(point(pi,6,.013),(.032,.034,.009),GOLD,gold,j,8,5)
        for side in [-1,1]:
            arcpts=[point(pi-side*a,6,.012) for a in arc(.0,.775,9)]
            f.tube(arcpts,.00511,GOLD,gold,j,5,ref=(0,1,0))
    if not f.detail:return
    # The welts follow the exact profile even as it sweeps down in front.
    for level in (2,3) if captain else (2,):
        f.tube([point(a,level,.0026) for a in arc(0,TAU,n)],.00253 if level==2 else .00167,
            GOLD if captain else LINEN,gold if captain else tint(f.wool,1.42),j,5,ref=(0,1,0))
    if not captain:return
    # Chased brooch with eight leaves and an enamel cabochon.
    def ornament(origin,r,tilt=0):
        def at(x,y,z):
            return V(origin)+spin((r*x,r*y,r*z),tilt)
        f.ball(origin,(r,r,.009),GOLD,gold,j,19,8,rot=(0,tilt,0))
        f.ball(at(0,0,-.162),(.91*r,.91*r,.004),BLACK,OX,j,17,6,rot=(0,tilt,0))
        for a in arc(0,TAU,8)[:-1]:
            f.ball(at(.641*cos(a),.641*sin(a),-.228),(.285*r,.124*r,.0047),GOLD,RIM,j,7,4,
                rot=Matrix.Rotation(tilt,3,'Y')@Matrix.Rotation(a,3,'Z'))
        f.ball(at(0,0,-.284),(.489*r,.489*r,.009),GOLD,0xf7d590,j,15,6,rot=(0,tilt,0))
        f.ball(at(0,0,-.38),(.38*r,.38*r,.0139),ENAMEL,0x356270,j,16,8,rot=(0,tilt,0))
    centre=point(pi,6,.013)
    ornament(centre,.033)
    for side in [-1,1]:
        end=point(pi-side*.775,7,.011)
        ornament(end,.0197,-side*.63)
        # The links bend over the folds, two twisted cords between the pins.
        for k in range(2):
            path=[]
            for t in arc(.05,.97,68):
                a=pi-.775*t*side
                q=point(a,6,.009)
                q.y=lerp(centre.y,end.y,t)-(.016+.019*k)*sin(pi*t)+.0019*cos(t*74)
                q.z+=.0019*sin(t*74)
                q.z-=.01*sin(pi*t)
                path.append(q)
            f.tube(path,.0036 if k==0 else .0024,GOLD,RIM,j,5,ref=(0,1,0))

def kirtle(f,s,k):
    j='upper.'+k
    fore='lower.'+k
    high=f.detail
    n=28 if high else 9
    # The sleeve cap is tucked into the shoulder at the inner edge.
    def joint(u,v,i,l):
        inner=(1.-s*sin(TAU*u))*.5
        return (j,'spine',ease((v-.38)*1.78)*(.31+.689*inner))
    rows=[(1.305,.28,-.001,.091,.094),(1.319,.279,-.001,.095,.097),
          (1.334,.277,-.002,.094,.095),(1.338,.277,-.002,.097,.097),
          (1.345,.274,-.003,.11,.107),(1.366,.272,-.004,.113,.114),
          (1.411,.251,0,.115,.119),(1.449,.244,0,.117,.119),
          (1.485,.227,0,.117,.111),(1.513,.208,0,.103,.098),
          (1.533,.186,0,.093,.081),(1.548,.159,0,.074,.062),
          (1.554,.14,0,.057,.053),(1.552,.109,0,.026,.033)]
    puffed=f.female or f.job in ('purse','lute')
    if not puffed:
        tightened=[]
        for i,(y,x,z,w,d) in enumerate(rows):
            u=ease((i-2)*.29)
            tightened.append((y-.009*u,x-.008*u,z,w*(1-.126*u),d*(1-.114*u)))
        rows=tightened
    def gather(a,i,p):
        if not high:return p
        t=i/(len(rows)-1)
        amount=ease((i-2)/2)*(.0018+.0101*exp(-((t-.304)*7)**2)+.00453*sin(t*pi)**2)
        wrinkle=amount*(.77*cos(10*a-t*3.34+s)+.596*sin(a*6+t*4.17)+.261*sin(14*a-t*5.7))
        return p+V((wrinkle*sin(a),.0027*cos(a*3+t*4)*t,wrinkle*cos(a)))
    sleeve(f,rows if high else [rows[i] for i in [0,2,5,7,9,11,13]],s,LINEN,f.wool,joint,n,shape=gather,caps=True)
    sleeve(f,[(.938,.314,-.087,.055,.063),(.944,.314,-.086,.059,.066),
        (.979,.312,-.078,.063,.071),(1.008,.309,-.068,.075,.077),(1.017,.31,-.067,.074,.075)],s,LINEN,f.wool,fore,n)
    if f.middle:
        f.ring((s*.278,1.326,-.002),.096,.099,.00486,LINEN,f.trim,j,13,5)
    if not high:return
    edge=tint(f.trim,.861)
    for y,x,z,w,d,bind in [(1.31,.28,-.001,.094,.097,j),(1.329,.278,-.002,.096,.099,j),
                            (.947,.314,-.085,.06,.067,fore),(1.006,.31,-.068,.075,.078,fore)]:
        f.ring((s*x,y,z),w,d,.00358,LINEN,edge,bind,n,5)
    for i in range(3):
        f.ball((s*(.376+.005*i),.956+.021*i,-.083+.007*i),(.006,.0066,.007),GOLD,COPPER,fore,7,4)

def headdress(f):
    # Linen coif with inset crown, self-binding, cords and a gathered back panel.
    j='head';high=f.detail;n=58 if high else 12
    wimple=f.hat=='wimple'
    col=f.trim
    rows=[(1.634,.101,.124,.003),(1.629,.107,.132,.002),(1.632,.112,.137,.001),
        (1.641,.113,.138,.002),(1.65,.114,.138,.004),(1.713,.117,.148,.006),
        (1.778,.118,.151,.008),(1.814,.114,.145,.013),(1.851,.094,.117,.022),
        (1.878,.065,.087,.032),(1.89,.029,.04,.037),(1.894,.003,.006,.042)]
    def point(a,k,r=.0):
        y,w,d,z=rows[k]
        cs,sn=cos(a),sin(a)
        fade=ease((10.7-k)*.153)
        raiseEdge=[.139,.139,.14,.14,.14,.097,.059,.032,.01,0,0,0][k]
        top=max(0,-cs)**1.677*(raiseEdge-.0059*sin(a*3))
        bottom=fade*(.0051*cos(4*a+.24*k)+.0019*cos(9*a-.633))
        gather=(.0023+.0041*max(0,cs))*sin(14*a+.52*k)*sin(.29*k)**2
        gather+=.0036*cos(a*7-.383*k)*fade+.00193*sin(21*a+.236*k)*fade
        fall=.039*ease((cs+.53)*1.83)*ease((7-k)/5.6)
        return V(((w+gather+r-fall*.278)*sn,y+top+bottom-fall,z+(d+gather+r)*cs+.021*cs*max(0,cs)**2*fade-.513*fall))
    f.surface(lambda u,v,i,k:point(TAU*u,k),n,len(rows)-1,LINEN,col,j,closed=True,
              uv=lambda u,v,i,k:(u*1.47,v*.571))
    def edge(u,v,i,l):
        a=TAU*u
        q=point(a,0)
        r=.032*ease((cos(a)+.77)*2.68)
        return q+V((-sin(a)*r*v,.012*v,-cos(a)*r*v))
    f.surface(edge,n,2,LINEN,tint(col,.857),j,closed=True,flip=True)
    if high:
        for i,level in enumerate([2,4]):
            pts=[point(t,level,.0014) for t in arc(0,TAU,n)]
            f.tube(pts,.00217 if i else .0031,LINEN,tint(col,.748 if i else .941),j,5,ref=(0,1,0))
        # An embroidered stripe over the forehead.
        for i in range(47):
            a=pi-1.48+i*2.96/46
            f.tube([point(a-.019,2,.0035),point(a+.017,4,.0026)],.00128,LINEN,tint(f.wool,1.24),j,4)
        rng=random.Random(363+f.idx)
        for s,k in SIDES:
            for i in range(18):
                t=rng.uniform(-1.,1.)
                w=.0049*t
                guide=[(.022*s,1.785,-.116),(.044*s,1.769+w,-.111+w),
                       (.069*s,1.748+w,-.09+w),((.087+w)*s,1.712,-.065+w),
                       ((.094+w)*s,1.667+t*.013,-.049+w),((.087+w)*s,1.626+t*.031,-.061+w)]
                lock(f,guide,rng.uniform(.00055,.00342),.68,rng,segments=5,steps=3,strays=1,ref=(.87*s,0,-.73))
            a=pi-s*1.053
            q=point(a,3,.0064)
            f.ball(q,(.0053,.0058,.0063),GOLD,COPPER,j,8,5)
            f.cord([q,(.098*s,1.666,-.056),(.09*s,1.619,-.018),(.075*s,1.566,-.014),(.103*s,1.523,.026)],.0029,LINEN,col,j)
    if wimple:
        f.shell([(1.403,.251,.181,.068),(1.524,.193,.161,.031),(1.576,.154,.163,.036),
                 (1.698,.119,.164,.012),(1.814,.109,.141)],LINEN,col,j,38 if high else n,phase=-2.307,span=4.614,
                shape=lambda a,k,p:p+V((.009*sin(a*17),.021*cos(a*3),.011*cos(a*11))))

def workApron(f):
    j='spine'
    high=f.detail;dress=f.female;smith=f.job=='smith'
    mat=LEATHER if smith else LINEN
    col=0x81533d if smith else f.trim
    if f.middle:
        f.shell([(1.447,.194,.149),(1.533,.184,.113),(1.561,.094,.084),(1.558,.052,.059)],
                LINEN,f.wool,j,17)
    if high:
        # Raised collar, neckline and ties. The shirt closes below the neck.
        rows=[(1.467,.216,.148,-.008),(1.506,.207,.115,-.006),
              (1.531,.187,.103,-.006),(1.544,.163,.096,-.004),(1.553,.128,.092,-.004),
              (1.56,.11,.084,-.004),(1.557,.094,.079,-.005),(1.552,.085,.074,-.004),
              (1.558,.077,.071),(1.569,.071,.069),(1.571,.066,.063),(1.565,.053,.051)]
        def draw(a,i,q):
            k=ease((i+.3)*.2)
            q.y-=k*(.028*max(0,-cos(a))**4+.008*sin(2*a+.21))
            q.z-=.034*k*max(0,-cos(a))**5
            q.z+=.0031*cos(a*6+i*.4)
            return q
        f.shell(rows,LINEN,tint(f.wool,.969),j,42,shape=draw)
        def at(a,r,h):
            return draw(a,5,V((.112*sin(a),1.561+h,.085*cos(a)-.006)))+V((sin(a)*r,.0,cos(a)*r))
        f.tube([at(a,.002,.0014) for a in arc(0,TAU,47)],.00334,LINEN,tint(col,.713),j,5,ref=(0,1,0))
        for s,k in SIDES:
            for i in range(2):
                y=1.526-i*.02;z=-.137-.008*i
                f.ball((s*.017,y,z),(.0057,.006,.0048),GOLD,COPPER,j,7,4)
                f.cord([(s*.017,y,z),(.0,y-.01,z-.012),(-s*.017,y-.02,z-.009)],.0026,LEATHER,OX,j,4)
            f.cord([(s*.016,1.506,-.145),(s*.014,1.481,-.16),(s*.019,1.453+s*.008,-.176)],.0029,LEATHER,OX,j,4)
    # Width, centre depth and falloff of the bib. A light cotton tab drapes
    # lower over the skirt. The smith wears a narrower leather bib.
    low=.391 if dress else .602
    depth=.012 if dress else 0
    rows=[(low,.265,-.377 if dress else -.261,.093),
          (.642 if dress else .73,.248,-.362 if dress else -.302,.063),
          (.804,.228,-.296 if dress else -.299,.058),(.898,.195,-.244,.051),(.978,.184,-.217,.047),
          (1.048,.163,-.209,.041),(1.094,.139,-.179,.032),(1.169,.115,-.177,.024),
          (1.24,.11,-.171+depth*.641,.023),(1.292,.116,-.192+depth*.897,.024),
          (1.355,.119,-.208+depth,.024),(1.397,.123,-.198+depth,.024),
          (1.417,.125,-.195+depth,.025),(1.421,.125,-.194+depth,.025)]
    def panel(x,q,forward=.0):
        y,w,z,l=rows[q]
        waist=ease((6.-q)*.37)
        outside=pow(abs(x),2.27)
        folds=(.003+.0097*waist)*(sin(9*x+q*.29)+.527*sin(14*x-.34*q))
        folds+=.006*exp(-((q-6.)*.566)**2)*cos(x*3+1.)
        if smith:folds*=.614
        tuck=.011*waist*sin(x*4-.437*q)+.019*outside*(1-waist)
        return V((x*w,y+tuck-.006,z+l*outside+folds-forward))
    def body(x,v,i,q):
        if q>=7:return 'spine'
        if q>4:return ('pelvis','spine',.161 if q==5 else .727)
        weight=ease((4.5-q)*.257)*(.393+.311*abs(x))
        return ('pelvis','thigh.'+('L' if x<0 else 'R'),weight)
    f.surface(lambda u,v,i,q:panel(2*u-1,q),28 if high else 6,len(rows)-1,mat,col,
        lambda u,v,i,q:body(2*u-1,v,i,q),flip=True,uv=lambda u,v,i,k:(u*.961,v*1.72))
    if high:
        for level,offset in [(13,.003),(12,-.006)]:
            f.tube([panel(t,level,.0026)+V((0,offset,0)) for t in arc(-1,1,33)],
                .00291,mat,tint(col,.69 if level==12 else .919),j,5,ref=(0,1,0))
        if not smith:
            # Interlocking stitches down the bib.
            for i in range(12):
                path=[panel(-.71+.115*i+dt,12,.0038)+V((.0,dy,.0))
                    for dt,dy in [(0,0),(.057,.009),(.115,0)]]
                f.tube(path,.00124,LINEN,tint(f.wool,1.22),j,4,ref=(0,1,0))
    for s,k in SIDES:
        x=.864*s
        centre=panel(x,12,.01)
        strap=[(centre.x-s*.003,centre.y-.024,centre.z-.004),centre,
               (s*.122,1.468,-.148+depth),(s*.139,1.506,-.109+depth*.392),
               (s*.15,1.537,-.078),(s*.157,1.553,-.044),(s*.161,1.558,-.007),
               (s*.157,1.551,.041),(s*.16,1.522,.087),(s*.148,1.471,.11),
               (s*.13,1.41,.145),(s*.103,1.24,.127),(s*.08,1.083,.126)]
        pts=spline(strap,3 if high else 1)
        def ribbon(u,v,i,l):
            side=V((s,0,.42*(1.-ease(v*1.97))-.456*ease((v-.471)*2.04))).normalized()
            tangent=(pts[min(l+1,len(pts)-1)]-pts[max(l-1,0)]).normalized()
            out=tangent.cross(side)*s
            x=u*2-1
            return pts[l]+side*(x*.0199)+out*(.0038-.0034*x*x)
        f.surface(ribbon,7 if high else 2,len(pts)-1,mat,col,j,flip=s>0,
                  uv=lambda u,v,i,k:(.067*u,v*1.046))
        if high:
            for pos in [0.,1.]:
                f.tube([ribbon(pos,i/(len(pts)-1),0,i) for i in range(len(pts))],.00287,mat,
                        tint(col,.77),j,5,ref=(1,0,0))
            f.ball(centre+V((0,0,-.003)),(.0138,.0148,.006),GOLD,COPPER,j,10,6,rot=(0,-s*.4,0))
            f.ball(centre+V((s*.003,.0,-.009)),(.0077,.008,.0032),GOLD,RIM,j,9,5)
    # Wide waist tie covering the ends of the bib, knotted behind the back.
    def belt(a,i,q):
        q.y+=.0117*sin(2*a+.32)+.0053*sin(5*a+.31*i)
        q.z-=.034*max(0,-cos(a))**2
        return q
    f.shell([(.996,.218,.199),(.998,.224,.209),(1.007,.226,.21),(1.018,.226,.205),
             (1.027,.229,.212),(1.052,.228,.211),(1.058,.219,.202)],
        mat,tint(col,.891),'pelvis',38 if high else 12,shape=belt)
    if high:
        f.ball((-.067,1.022,.192),(.044,.038,.034),mat,col,'pelvis',9,7)
        for s,k in SIDES:
            f.cord([(-.067,1.022,.192),(-.069+.038*s,.976,.204),(-.055+.061*s,.846,.238),
                    (-.037+.083*s,.772+.061*s,.253)],.023,mat,col,'pelvis',7,oval=.327)

def capelet(f):
    # Doubled wool over the shoulder. The cords on the front lie along
    # the same surface as the cloth, following its pleats over the chest.
    j='spine'
    turned=f.job in ('purse','lute','satchel')
    high=f.detail
    border=tint(f.trim,.938)
    levels=[(1.393,.212,.172,-.021),(1.402,.231,.189,-.022),(1.407,.234,.193,-.022),
            (1.416,.237,.194,-.021),(1.427,.239,.192,-.021),(1.449,.241,.182,-.02),
            (1.484,.241,.159,-.015),(1.518,.237,.14,-.011),(1.547,.204,.123,-.009),
            (1.556,.177,.116,-.006),(1.561,.156,.111,-.004),(1.559,.168,.115,-.006),
            (1.565,.162,.117,-.006),(1.568,.141,.109,-.004),(1.58,.112,.095,-.003),
            (1.589,.093,.087,-.002),(1.592,.076,.074,-.002),(1.58,.054,.053,-.002)]
    def pos(a,i,r=0.):
        y,x,z,b=levels[i]
        t=i/(len(levels)-1)
        if f.hat=='hood':
            inset=ease((y-1.436)*14.)
            x*=1.-.238*inset
            z*=1.-.182*inset
        cs=cos(a)
        sn=sin(a)
        amt=1-t*.84
        gathered=sin(9*a+.532*sin(a*4+t)+.561*t)+.34*sin(a*17-t*2-.824*sin(a*7))
        wave=(.0036+.0024*sin(pi*t))*gathered*amt+.00314*sin(4*a-5*t)*sin(t*pi)
        y+=(.0038*sin(6*a+5*t)+.0057*sin(3*a-t*4))*amt
        y-=(max(0,-cs)**3*.053+.036*abs(sn)**4)*amt**2
        y+=.0033*sin(7*a-2.76*t)*sin(t*pi)
        return V(((x+r+wave)*sn,y,b+(z+r+wave)*cs))
    n=56 if high else 17 if f.middle else 11
    rows=range(len(levels)) if high else (2,5,7,9,12,15,17)
    f.surface(lambda u,v,i,k:pos(TAU*u,rows[k]),n,len(rows)-1,LINEN,f.under,j,
        closed=True,uv=lambda u,v,i,k:(u*2.38,.549*v),ao=lambda u,v,i,k:.791 if rows[k] in (0,10,13) else .97)
    if not high:return
    for k in (2,4,12) if turned else (2,):
        path=[pos(a,k,.00131) for a in arc(0,TAU,n)]
        col=border if k==2 else tint(f.under,1.49)
        f.tube(path,.00312 if k==2 else .00217,LINEN,col,j,6,ref=(0,1,0))
    if not turned:return
    for sign in (-1,1):
        f.tube([pos(pi+.031*sign,k,.00234) for k in range(2,14)],.00234,LINEN,tint(f.under,1.279),j,6)
    for k in (4,6,8,10):
        p=pos(pi,k,.0046)
        f.ball(p,(.008,.008,.0054),GOLD,0xceb179,j,10,6)
        f.ball(p+V((0,.001,-.0047)),(.0047,.0047,.0039),GOLD,0xe8d194,j,8,5)
        f.tube([pos(pi+t,k,.0043) for t in arc(-.172,.172,8)],.00284,LEATHER,0x765135,j,5,ref=(0,1,0))
    if f.job=='purse' and not f.female:
        # Two looping rows of trade links join the pewter studs.
        for turn in (0,1):
            def chain(a):
                p=pos(a,7,.0095)
                t=(a-pi)/.97
                sag=(.053+.021*turn)*(1.-t*t)
                return p+V((0,-sag,-.831*sag))
            path=[chain(t) for t in arc(pi-.97,pi+.97,39)]
            f.tube(path,.00271,GOLD,0xb59457,j,5,ref=(0,1,0))
            for p in path:
                f.ball(p,(.00496,.00496,.00496),GOLD,0xd4b872,j,7,4)
        for s in (-1,1):
            p=chain(pi+s*.97)
            f.ball(p,(.0164,.0164,.01),GOLD,0xd1b372,j,9,7)
