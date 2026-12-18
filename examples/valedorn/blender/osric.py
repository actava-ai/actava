"""Osric, the White King. Draw the contours in the armourer's rest frame."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from knight import cuisse
from person import *

RAVEN=170
ICE=174
FROST=175
GLAZE=176
SAPPHIRE=177
RUNE=178
SKY=0x8ef0ff
SLOE=0x52657c
BONE=0xd4dbda
SLATE=0x43566b
PITCH=0x1a212b
RICH=0xeabb65
AGED=0xa1743f
BRIGHT=0xf7d999
MIST=0x96b6c8
IVORY=0xf4efe0
COLD=0x7393aa

class Regalia(Figure):
    def face(self,ids,uv,mat,c,smooth=True,flip=False):
        if mat==IRON:
            mat=FROST
            c={SILVER:MIST,STEEL_C:SLOE,BLACKENED:SLATE}.get(c,c)
        super().face(ids,uv,mat,c,smooth,flip)

def gem(f,p,r,j):
    f.ball(p,(.94*r,1.17*r,.633*r),GOLD,AGED,j,10,6)
    x,y,z=p
    f.ball((x,y,z-r*.417),(.677*r,.901*r,.481*r),ENAMEL,0x24697c,j,10,6)
    f.ball((x,y,z-r*.741),(.521*r,.778*r,.317*r),SAPPHIRE,SKY,j,13,7)

def antlers(f,s):
    j='head'
    # Brow tines branch above a beaten mount. Older antler shows
    # through the silver plating at the fork of the principal beam.
    beam=[(.112,1.829,-.029,.034),(.137,1.885,-.017,.032),(.201,1.942,.017,.024),
          (.238,1.957,.049,.022),(.267,1.989,.076,.02),(.301,2.071,.101,.017),
          (.324,2.119,.102,.011),(.312,2.174,.086,.006),(.279,2.229,.054,.0009)]
    forks=[[(.165,1.917,0,.02),(.171,1.953,-.018,.017),(.158,2.017,-.039,.014),
            (.157,2.059,-.043,.01),(.142,2.13,-.049,.0009)],
           [(.225,1.951,.038,.018),(.244,1.995,.013,.015),(.231,2.053,-.013,.009),(.19,2.091,-.047,.0009)],
           [(.261,1.983,.068,.017),(.32,2.017,.124,.014),(.354,2.073,.146,.009),(.371,2.146,.138,.0009)],
           [(.312,2.094,.099,.014),(.283,2.136,.088,.012),(.246,2.157,.062,.007),(.223,2.203,.066,.0009)],
           [(.145,1.901,-.019,.012),(.161,1.94,-.089,.008),(.162,1.974,-.13,.0009)]]
    for i,pts in enumerate([beam]+forks):
        p=[(x*s,y,z) for x,y,z,w in pts]
        widths=[w for x,y,z,w in pts]
        f.tube(p,widths,GOLD,RICH if i==0 else AGED,j,11,ref=(0,0,1),caps=True)
        for k in range(4 if i==0 else 2):
            t=k*1.401+i*.38
            arr=[(x*s+sin(t+y*2)*w,y,z+cos(t+y*2)*w) for x,y,z,w in pts]
            f.tube(arr,[max(.00046,w*.109) for w in widths],STEEL,BONE,j,5)
        f.tube(p[-2:],[widths[-2]*1.083,.001],GLAZE,MIST,j,7)
    for jx in [0,1,3,4]:
        x,y,z,w=beam[jx]
        f.ring((s*x,y,z),w+.004,w+.003,.004,GOLD,BRIGHT,j,11,5,rot=(.18,.1,-s*.483))

def helmet(f):
    f.group('Funerary mask')
    j='head'
    f.shell([(1.481,.102,.111),(1.568,.101,.124),(1.651,.097,.11),(1.728,.104,.12)],MAIL,0x46505b,'neck',23,caps=True)
    # An unbroken black mail hood lies beneath the open eye-slots.
    f.ball((0,1.732,-.014),(.14,.189,.163),BLACK,PITCH,j,32,21)
    f.shell([(1.765,.138,.173,-.023),(1.798,.148,.169,-.017),
        (1.87,.129,.148,-.006),(1.913,.084,.112),(1.947,.041,.057),(1.96,.011,.024)],
        FROST,COLD,j,41,caps=True)
    for s,k in SIDES:
        # A frozen glint lies under a wide, dropped brow.
        f.ball((s*.056,1.741,-.163),(.052,.022,.012),BLACK,0x101318,j,18,7,rot=(0,0,s*.174))
        f.ball((s*.052,1.744,-.174),(.037,.0048,.007),ICE,0x3894cb,j,14,6,rot=(0,0,.211*s))
        f.ball((s*.045,1.741,-.179),(.006,.008,.004),ICE,0xafddff,j,9,5)
        edge=[(.008,1.76,-.212),(.043,1.765,-.204),(.089,1.785,-.176),(.132,1.812,-.127),(.167,1.842,-.092)]
        f.tube([(s*x,y,z) for x,y,z in edge],[.014,.013,.016,.012,.002],GOLD,RICH,j,9,caps=True)
        cheek=[(.014,1.717,-.191),(.049,1.719,-.189),(.099,1.741,-.154),(.129,1.792,-.105),(.154,1.826,-.091)]
        f.tube([(s*x,y,z) for x,y,z in cheek],[.008,.009,.012,.009,.001],GOLD,RICH,j,8,caps=True)
        def lower(u,v,i,l):
            a=[.029,.21,.547,.93,1.41,2.047,2.867,pi][i]
            z=[-.069,-.057,-.043,-.03,-.014][l]
            y=[1.558,1.593,1.656,1.69,1.717][l]+v*.041*(sin(a)*1.21)**3
            x=[.087,.111,.144,.147,.144][l]
            d=[.10,.139,.153,.157,.159][l]
            return (s*sin(a)*x,y,z-d*cos(a)-.01*(1.-cos(9*a)))
        f.surface(lower,7,4,FROST,SLATE,j,flip=s>0,smooth=False)
        for m in range(4):
            pts=[(s*(.037+.018*m),1.69+.009*m,-.198+.0067*m),
                 (s*(.032+.016*m),1.651,-.202+.0058*m), (s*(.022+.016*m),1.599+.008*m,-.197+.0046*m)]
            f.tube(pts,[.0031,.0067,.0021],GOLD,BRIGHT if m==0 else AGED,j,6)
        # Spun rondels are held by the pins behind the ears.
        f.ball((s*.136,1.731,-.027),(.039,.079,.081),GOLD,AGED,j,15,10)
        f.ball((s*.162,1.736,-.029),(.025,.058,.059),FROST,COLD,j,13,8)
        f.ball((s*.186,1.742,-.034),(.012,.021,.019),SAPPHIRE,SKY,j,8,5)
        for a in arc(0,TAU,11):
            f.ball((s*.158,1.736+.063*sin(a),-.029+.063*cos(a)),(.006,.005,.005),GOLD,BRIGHT,j,6,4)
        for h in range(5):
            z=.059-h*.024
            f.tube([(s*.142,1.721,z),(s*.159,1.644,z+.029),(s*(.118+.009*h),1.548-.011*h,z+.086)],
                   [.022,.019,.0012],FROST,MIST,j,6)
    # The central ridge echoes the beaks on the braziers.
    f.tube([(0,1.889,-.148),(0,1.803,-.194),(0,1.747,-.211),(0,1.695,-.242),
            (0,1.644,-.256),(0,1.594,-.239)],[.016,.028,.017,.023,.018,.001],GOLD,RICH,j,8,oval=1.51)
    f.tube([(0,1.69,-.212),(0,1.61,-.216),(0,1.574,-.19),(0,1.513,-.172)],
           [.028,.037,.029,.002],FROST,SLOE,j,9)
    for s in [-1,1]:
        for a in [.21,.35,.52,.665,.84,1.,1.16]:
            x=sin(a)*s;z=-cos(a)
            p0=(x*.139,1.796,-.029+z*.17)
            p1=(x*.144,1.834,-.033+z*.174)
            f.tube([p0,p1],.0024,GOLD,AGED,j,5)
        for i in range(6):
            x=.019+.014*i
            f.ball((s*x,1.712+.0044*i,-.206+.005*i),(.0028,.0028,.003),GOLD,BRIGHT,j,6,4)
        for i in range(4):
            t=i/4
            f.tube([(s*.013,1.702-.02*i,-.255-t*.006),
                    (s*.006,1.694-.02*i,-.265-t*.006),
                    (0,1.689-.02*i,-.272-t*.006)],.0021,GOLD,BRIGHT,j,5)
    f.group('The hoarfrost crown')
    for y,w,d in [(1.812,.161,.208),(1.835,.154,.197),(1.858,.151,.188),(1.883,.142,.176)]:
        f.ring((0,y,-.014),w,d,.009,GOLD,RICH,j,36,6)
    f.shell([(1.804,.151,.202,-.012),(1.861,.146,.187,-.012),(1.89,.134,.164,-.012)],
            GOLD,AGED,j,36,caps=False)
    for a in arc(0,TAU,14)[:-1]:
        x,z=sin(a),cos(a)
        height=.11+.04*cos(a*7)+.129*abs(z)**21
        x0=x*.147;z0=z*.19-.014
        def spike(t):
            return V((x*(.145+.032*t),1.839+height*t,z*(.18-.023*t)+.025*t))
        f.tube([spike(b) for b in (0,.19,.33,.76,1)],[.023,.028,.021,.008,.001],GOLD,RICH,j,7,smooth=False)
        f.ball((x0,1.84,z0),(.018,.026,.016),ENAMEL,0x254958,j,9,5)
        f.ball((x0+x*.008,1.841,z0+z*.01),(.009,.016,.01),SAPPHIRE,SKY,j,8,5)
    for i in range(91):
        a=TAU*i/91
        f.ball((.157*sin(a),1.819,-.012+.199*cos(a)),(.003,.004,.004),GOLD,BRIGHT,j,6,4)
    gem(f,(0,1.845,-.215),.043,j)
    for s in [-1,1]:antlers(f,s)


def cuirass(f):
    f.group('Cuirass of the winter court')
    j='pelvis'
    f.shell([(.839,.231,.15,.013),(.945,.233,.162),(1.046,.196,.144),(1.143,.183,.129)],MAIL,0x818795,j,24,caps=True)
    for i in range(4):
        y=.868+.054*i
        width=.263-.012*i
        def lip(a,k,p):
            p.y-=.027*abs(sin(a*2))+.007*sin(5*a)
            return p
        f.shell([(y,width,.164),(y+.017,width+.006,.169),(y+.072,width-.01,.147)],
                FROST,SLATE if i%2 else COLD,j,32,shape=lip)
        f.tube([lip(a,0,V((width*sin(a),y,.167*cos(a)))) for a in arc(0,TAU,36)],.0047,GOLD,RICH,j,6,ref=(0,1,0))
    f.shell([(1.011,.222,.184),(1.08,.219,.179)],LEATHER,0x412f27,j,30,caps=True)
    for i in range(20):
        a=i*TAU/20
        f.box((.221*sin(a),1.054,.178*cos(a)),(.051,.064,.019),GOLD,AGED,j,rot=(0,a,0))
        f.ball((.231*sin(a),1.05,.19*cos(a)),(.009,.009,.009),GOLD,RICH,j,7,4)
    gem(f,(0,1.046,-.19),.059,j)
    j='spine'
    f.shell([(1.05,.202,.151),(1.113,.204,.14),(1.241,.222,.163),(1.347,.247,.187),(1.461,.251,.151),
        (1.501,.229,.14),(1.532,.176,.137)],LINEN,NAVY,j,24,caps=True)
    profile=[(1.109,.213,.151),(1.213,.236,.182),(1.323,.269,.211),(1.413,.277,.212),(1.489,.249,.164),(1.538,.18,.141)]
    def breast(a,i,q):
        q.y-=.077*max(-cos(a),0)**4*(1-i/5)
        q.z-=.033*max(-cos(a),0)**16
        q.z+=cos(a)*.0049*cos(a*24)
        q.x+=sin(a)*.0041*cos(a*24)
        return q
    f.shell(profile,FROST,SLOE,j,72,shape=breast,caps=True)
    def edge(i,a):
        y,w,d=profile[i]
        return breast(a,i,V(((w+.008)*sin(a),y,(d+.008)*cos(a))))
    for s,k in SIDES:
        for i in range(6):
            az=pi+s*(.17+.217*i)
            pts=[edge(n,az+s*.091*n) for n in range(5)]
            f.tube(pts,[.002,.003,.004,.004,.002],GOLD,AGED,j,5)
        # The breast badge is assembled from paired engraved feathers.
        for i in range(6):
            y=1.328-.024*i
            z=-.246+.005*i
            quill=[(s*.012,y,z-.012),(s*.069,y+.017,z-.006),(s*(.12-.008*i),y+.043,z+.016),
                   (s*(.173-.011*i),y+.086,z+.036),(s*(.198-.013*i),y+.131,z+.069)]
            f.tube(quill,[.013,.016,.014,.012,.001],GOLD,RICH if i%2 else BRIGHT,j,6,ref=(0,1,0),oval=.479)
        f.tube([(s*.11,1.29,-.222),(s*.116,1.343,-.222),(s*.154,1.369,-.192)],
            [.004,.007,.002],FROST,BONE,j,6)
    for idx in [0,5]:
        f.tube([edge(idx,a) for a in arc(0,TAU,65)],.009,GOLD,RICH,j,7,ref=(0,1,0))
    f.shell([(1.48,.211,.172),(1.532,.18,.187),(1.574,.166,.172),(1.594,.156,.17)],FROST,COLD,j,36)
    for h in [1.567,1.593]:f.ring((0,h,0),.166,.177,.007,GOLD,BRIGHT,j,36)
    gem(f,(0,1.333,-.256),.056,j)
    f.tube([(0,1.334,-.271),(0,1.173,-.235),(0,1.121,-.205)],[.028,.02,.002],GOLD,RICH,j,8)
    f.group('Split skirts')
    for s,k in SIDES:
        # Narrow flexible panels follow the thigh across a stride.
        for i in range(3):
            a=pi-.397*s-i*.821*s
            def flap(u,v,ii,jj):
                t=a+(u-.5)*(.831-.136*v)
                d=1.+.043*sin(1.641*t+43.3*u+.4*v)
                return (sin(t)*(.256+.084*v)*d,1.04-v*(.502-.024*i)+v**3*(.117*abs(u-.5)+.013*sin(29*u)),cos(t)*(.194+.103*v)*d)
            f.surface(flap,11,9,LINEN,0x16293f,lambda u,v,i,j:('pelvis','thigh.'+k,ease(v)),flip=True)
            for side in [.057,.943]:
                f.tube([flap(side,i/10,0,i) for i in range(11)],.004,GOLD,AGED,
                       lambda u,v,i,j:('pelvis','thigh.'+k,ease(v)),5)


def spaulder(f,s,k):
    j='upper.'+k
    f.group('Lamellar spaulder '+k)
    sleeve(f,[(1.129,.302,-.016,.073,.073),(1.228,.298,-.011,.089,.092),
        (1.396,.27,.013,.096,.111),(1.51,.247,.021,.104,.129)],s,MAIL,LINK,j,17,caps=True)
    for i in range(5):
        y=1.26+i*.057
        def ridges(a,k,p):
            p.x+=.006*sin(a)*sin(a*11.)
            p.z+=.006*cos(a)*sin(a*11.)
            p.y+=.076*i*.25*sin(a)*s-.036*cos(a*4)
            return p
        w=.103+.012*i
        x=s*(.296-i*.007)
        d=.114+i*.021
        f.shell([(y,w,d,0,x),(y+.024,w+.01,d+.01,0,x),
            (y+.087,w-.017,d-.011,0,x)],FROST,SLOE if i%2 else COLD,j,33,shape=ridges,caps=True)
        f.tube([ridges(a,0,V((x+(w+.014)*sin(a),y+.017,(d+.014)*cos(a)))) for a in arc(0,TAU,35)],
                .006,GOLD,RICH,j,6,ref=(0,1,0))
    f.ball((.283*s,1.528,.008),(.161,.123,.206),FROST,SLOE,j,28,13,rot=(0,0,.25*s))
    for i in range(5):
        a=TAU*(i-2)/15
        x=s*(.356+.024*cos(a));z=.21*sin(a)
        p=[(x-.013*s,1.48,z*.728),(x+.041*s,1.532,z*.883),(x+.078*s,1.573,z),
           (x+.11*s,1.61+.048*cos(a),z+.009),(x+.153*s,1.736-.031*i+.03*cos(3*a),z+.051)]
        f.tube(p,[.041,.031,.024,.018,.002],FROST,MIST,j,8,smooth=False)
        f.tube([(q+s*.017,h,v) for q,h,v in p],[.005,.006,.004,.004,.0007],GOLD,RICH,j,5)
        f.ball(p[1],(.035,.026,.026),GOLD,AGED,j,8,5)
    for i in range(4):
        a=1.316+i*.066
        gem(f,(s*(.278+.026*cos(i)),a,-.132-i*.021),.021,j)
    j='lower.'+k
    f.group('Arm of winter '+k)
    f.ball((.299*s,1.181,-.013),(.099,.108,.116),FROST,SLATE,j,16,9)
    f.ball((.378*s,1.19,-.016),(.051,.096,.094),GOLD,AGED,j,11,6)
    f.ball((.41*s,1.184,-.002),(.041,.077,.079),FROST,COLD,j,11,7)
    sleeve(f,[(.909,.317,-.098,.056,.059),(.994,.311,-.071,.062,.069),(1.129,.301,-.033,.084,.081),
              (1.219,.295,-.017,.076,.081)],s,LEATHER,0x342e2b,j,14,caps=True)
    for i in range(4):
        y=.957+i*.052
        w=.06+.007*i
        x=.312-i*.004
        z=-.074+i*.017
        sleeve(f,[(y,x,z,w,w),(y+.038,x,z+.004,w+.013,w+.012),(y+.084,x,z+.027,w+.006,w)],
                s,FROST,MIST if i%2 else SLOE,j,15,caps=True)
        f.ring((s*x,y+.032,z+.004),w+.014,w+.014,.0051,GOLD,RICH,j,15,5)
        f.tube([(s*(x+w),y,z),(s*(x+w+.023),y+.045,z),(s*(x+w+.073),y+.109,z+.071)],
               [.024,.021,.001],FROST,MIST,j,7)
    glove(f,s,k,True,PITCH)

def winterCloak(f):
    f.group('Shroud of the watch')
    def cloth(u,v,i,j):
        side=2*u-1
        edge=abs(side)**1.553
        fold=.031*sin(29.*u+2.4*v)+.019*cos(61.*u+v)+.008*cos(121*u+1.61*v)
        x=side*(.243+.289*v)+.049*v*v+fold*.53
        z=.203+.49*v+.126*sin(v*pi)-.121*edge+fold
        y=1.567-1.368*v-.047*edge
        y+=v**7*(.114*sin(6.*u+2)+.049*cos(31*u)+.069*abs(sin(u*55))**5+.162*abs(sin(u*18+1))**23)
        return x,y,z
    def joint(u,v,i,j):
        t=v*6
        k=min(5,int(t))
        return ('cape.'+str(k),'cape.'+str(k+1),t-k)
    f.surface(cloth,56,39,RAVEN,IVORY,joint,flip=True,
        ao=lambda u,v,i,j:clamp(.717+.19*sin(29*u+2.*v)+.144*v))
    f.group('Winter fox collar')
    j='spine'
    f.ball((0,1.557,.04),(.381,.101,.217),LINEN,0xa1acac,j,36,18)
    r=random.Random(571)
    for i in range(406):
        a=r.uniform(-2.331,2.331)
        level=r.uniform(-.027,.052)
        x=(.297+level)*sin(a);z=(.213+level)*cos(a)+.043
        start=V((x*.79,1.567+r.uniform(-.031,.023),z*.77))
        end=V((sin(a)*r.uniform(.09,.184),-r.uniform(.132,.293),cos(a)*.137+.017))
        tip=r.uniform(.032,.099)*V((cos(a),r.uniform(-.163,.163),-sin(a)))
        fur=r.choice([IVORY,BONE,MIST,0xafbfcd,0xc7d4dc,0xe5d8bd])
        sweep=V((sin(a)*.04,.086,cos(a)*.06))
        f.strip([start,start+end*.17+sweep,start+end*.55+sweep*.77,start+end],lambda n:tip*[.331,1.,.91,.327][n],
                FUR,fur,j,flip=True,ao=lambda u,v,i,k:.561+.423*v)
    for s in [-1,1]:
        # Clustered guard hairs arc from roots hidden in the collar.
        # A few silver hairs escape above the wool and catch the rim light.
        f.ball((.179*s,1.542,-.127),(.125,.084,.094),LINEN,0x909ca1,j,21,9,rot=(.091,.31*s,.149*s))
        for h in range(297):
            a=r.uniform(.294,1.407)
            b=sin(a)
            extent=r.uniform(.61,1.271)
            n=r.uniform(-.69,.91)
            p=V((s*(.202+.033*n)*b,1.526+r.uniform(-.019,.063),-.151*cos(a)))
            sweep=V((s*.061*b,.073+.016*n,-.074*cos(a)))
            step=V((s*.157*b+n*.023,-.148*extent*(.669+.331*b),-.135*cos(a)-.014*n))
            width=V((s*cos(a),r.uniform(-.22,.198),sin(a)))*r.uniform(.022,.063)
            curl=V((s*.038*extent*extent,.008*n,.027*n))
            points=[p,p+sweep*.743+step*.071,p+sweep+step*.327,p+sweep*.72+step*.643,p+step+curl*.38]
            f.strip(points,lambda o:width*[.38,.88,1.,.712,.189][o],
                    FUR,r.choice([IVORY,BONE,MIST,0xc3c7bc,0xf6e5d3]),j,flip=s>0,ao=lambda u,v,i,k:.541+.431*v)
            if h%3==0:
                pts=[a+V((0,.013*sin(n*pi/4.),-.009)) for a in points]
                f.strip(pts,lambda o:width*[.101,.241,.279,.117,.019][o],
                        FUR,IVORY,j,flip=s>0,ao=lambda u,v,i,k:.517+.468*v)
        gem(f,(s*.177,1.509,-.252),.048,j)
    for i in range(41):
        a=i/40
        p=(.356*(a-.5),1.521-.129*sin(pi*a),-.257-.031*sin(pi*a))
        f.ring(p,.014,.011,.0032,GOLD,BRIGHT,j,9,4,rot=(pi*.5 if i%2 else .26,0,-1.1*cos(a*pi)))


def heartwinter(f):
    f.group('Heartwinter')
    hand=V((.317,.877,-.121))
    f.transform=lambda x,y,z:hand+V((x,y,z))
    j='blade'
    f.tube([(0,0,-.079),(0,0,.23)],.022,LEATHER,PITCH,j,13,caps=True)
    for u in arc(0,1.,18):
        z=-.079+u*.292
        f.tube([(0,0,z),(0,0,z+.0051)],.024,GOLD,AGED,j,9)
    f.ball((0,0,.252),(.047,.051,.067),GOLD,RICH,j,14,9)
    f.ball((0,0,.257),(.053,.033,.044),SAPPHIRE,SKY,j,11,7)
    f.ball((0,0,-.102),(.061,.081,.088),GOLD,RICH,j,15,8)
    # Pointed lugs hold a translucent blue crystal to either side of
    # the forte. The ice seal continues down both channels.
    for s,k in SIDES:
        f.tube([(0,s*.042,-.098),(0,s*.124,-.126),(0,s*.177,-.113),(0,s*.223,-.062),(0,s*.241,.009)],
            [.049,.033,.022,.023,.001],GOLD,RICH,j,8)
        f.tube([(0,s*.111,-.119),(0,s*.136,-.209),(0,s*.103,-.311),(0,s*.089,-.426)],
            [.031,.022,.016,.002],FROST,MIST,j,7,smooth=False)
        for h in [-1,1]:
            f.tube([(h*.019,s*.061,-.098),(h*.018,s*.149,-.111),(h*.004,s*.181,-.079)],
                [.009,.014,.001],ICE,SKY,j,6)
            f.tube([(h*.013,s*.109,-.122),(h*.016,s*.122,-.201),(h*.011,s*.099,-.263)],
                [.011,.01,.001],GOLD,RICH,j,6)
            def blade(u,v,i,k):
                length=[.106,.198,.289,.351,.399,.471,1.101,1.274,1.394][k]
                width=[.056,.063,.079,.067,.087,.064,.041,.033,.001][k]
                return (h*[.018,.013,.016,.011,.0006][i]*(1.-.677*v),s*width*[0,.193,.431,.779,1.][i],-length)
            f.surface(blade,4,8,GLAZE,BONE,j,flip=h*s>0,smooth=False)
        f.ball((s*.043,0,-.109),(.027,.067,.062),FROST,MIST,j,12,6)
        f.ball((s*.064,0,-.109),(.018,.038,.042),SAPPHIRE,SKY,j,12,6)
        f.tube([(s*.019,0,-.107),(s*.019,0,-.42),(s*.011,0,-1.154),(s*.007,0,-1.292)],
                [.017,.006,.004,.001],RUNE,SKY,j,6)
        for m in range(11):
            z=-.266-m*.0791
            x=s*(.021-m*.0007)
            d=.039-.0021*m
            for sign in [-1,1]:
                shape=[[(0,0),(1,.51),(0,1)],[(0,.24),(1,.427),(1,.989)],
                    [(0,.51),(1,.143)],[(0,.061),(.71,.427),(0,.681),(1.,.839)],
                    [(.711,0),(.711,.578),(0.,.821)]][(m*3+sign*2)%5]
                f.tube([(x,sign*d*u,z-.056*v) for u,v in shape],.0031,RUNE,SKY,j,5)
    f.transform=None

def make():
    start()
    f=Regalia('Osric')
    bodyRig(f,True)
    cuirass(f)
    for s,k in SIDES:
        cuisse(f,s,k)
        spaulder(f,s,k)
    helmet(f)
    winterCloak(f)
    heartwinter(f)
    f.write()

if __name__=='__main__':make()
