import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from person import *

def cuisse(f,s,k):
    j='thigh.'+k
    f.group('Cuisse '+k)
    sleeve(f,[(.522,.12,-.018,.064,.063),(.632,.118,-.013,.082,.082),(.781,.115,.002,.098,.115),(.937,.111,.008,.11,.114),(.994,.111,.011,.105,.107)],s,LINEN,0x302c2a,j,16,caps=True)
    for i in range(4):
        t=i*.061
        x=.12*s
        y=.608+t
        size=.078+i*.0065
        f.shell([(y,x*0+size,.101,-.02,x),(y+.028,size+.006,.108,-.018,x),(y+.091,size+.004,.103,-.016,x)],IRON,BLACKENED if i%2 else STEEL_C,j,16)
        f.ring((x,y+.013,-.021),size+.002,.104,.004,GOLD if i==0 else BLACK,RIM if i==0 else BLACKENED,j,16,5)
    f.shell([(.817,.119,.146,.0,s*.116),(.903,.117,.128,.0,s*.116),(1.024,.095,.112,.0,s*.116)],MAIL,LINK,j,19)
    for i in range(3):
        y=.848+i*.065
        rx=.117-i*.008
        rz=.141-i*.01
        def deform(a,k,p):
            p.y-=.031*cos(a*.9)**2
            return p
        # Floating fauld plates hang from the belt over the upper thighs.
        f.shell([(y,rx+.007,rz+.008,0,.118*s),(y+.016,rx+.01,rz+.009,0,s*.118),(y+.087,rx-.001,rz-.006,0,s*.118)],IRON,tint(STEEL_C,.86+i*.057),j,16,shape=deform)
        for a in [pi+1.026*s,pi-.74*s]:
            f.ball((s*.118+(rx+.011)*sin(a),y+.018,cos(a)*(rz+.013)),(.008,.008,.008),GOLD,RIM,j,6,4)
    j='calf.'+k
    f.group('Greave and poleyn '+k)
    sleeve(f,[(.101,.125,0,.054,.058),(.152,.125,.004,.052,.061),(.242,.124,.011,.053,.069),(.371,.122,.019,.084,.092),(.424,.122,.016,.082,.089),(.5,.121,-.012,.065,.071),(.568,.121,-.016,.066,.067)],s,LEATHER,OX,j,16,caps=True)
    profile=[(.138,.057,.074,.0),(.186,.051,.068,0),(.269,.065,.076,.005),(.395,.087,.103,.006),(.476,.071,.087,-.007),(.52,.065,.082,-.011)]
    def rib(a,i,q):
        q.z-=max(0,-cos(a))**11*.013
        return q
    f.shell([(a,b,c,d,.124*s) for a,b,c,d in profile],IRON,STEEL_C,j,20,shape=rib)
    for a in [pi,.314,pi*.89,pi*1.11]:
        p=[rib(a,i,V((.124*s+sin(a)*b,y,cos(a)*c+d))) for i,(y,b,c,d) in enumerate(profile)]
        f.tube(p,.004 if a==pi else .0024,GOLD if a==pi else IRON,RIM if a==pi else SILVER,j,5)
    for y,w,d,z in [(.157,.058,.073,0),(.291,.073,.089,.006),(.44,.082,.098,0)]:
        for j2 in [-1,1]:
            f.ring((.124*s,y+j2*.012,z),w,d,.0038,GOLD,RIM,j,16,4)
        f.shell([(y-.011,w,d,z,.124*s),(y+.011,w,d,z,.124*s)],LEATHER,OX,j,16)
        f.box((.124*s+w*s,y,z),(.014,.038,.031),GOLD,RIM,j)
    f.ball((.121*s,.534,-.038),(.084,.091,.105),IRON,SILVER,j,18,9,rot=(.17,0,0))
    f.ball((.209*s,.543,-.019),(.025,.063,.079),BLACK,BLACKENED,j,12,6)
    f.ball((.23*s,.542,-.021),(.012,.032,.042),GOLD,RIM,j,8,6)
    f.cord([(.06*s,.559,-.089),(.121*s,.563,-.148),(.19*s,.551,-.084),(.212*s,.53,-.036)],.0044,GOLD,RIM,j)
    j='boot.'+k
    f.group('Sabatons '+k)
    x=.124*s
    f.shell([(.014,.066,.144,-.067,x),(.041,.071,.149,-.067,x),(.069,.069,.145,-.071,x),(.113,.064,.096,-.027,x),(.15,.054,.068,-.001,x)],LEATHER,OX,j,18,caps=True)
    f.shell([(.001,.072,.159,-.078,x),(.024,.073,.16,-.078,x),(.036,.071,.155,-.078,x)],BLACK,0x322521,j,18,caps=True)
    for i in range(5):
        f.ball((x,.057+i*.009,-.189+i*.033),(.058+i*.0039,.039+.003*i,.065),IRON,tint(SILVER,.78+.045*i),j,12,6)
    f.tube([(x,.114,.051),(x,.097,.109),(x,.094,.127)],.009,GOLD,RIM,j,6)
    f.ring((x,.093,.125),.017,.017,.004,GOLD,RIM,j,9,4,rot=(0,0,pi/2))
def arms(f,s,k):
    f.group('Arm harness '+k)
    j='upper.'+k
    sleeve(f,[(1.167,.291,-.016,.07,.077),(1.239,.284,-.005,.074,.084),(1.398,.275,.003,.085,.09),(1.488,.241,0,.09,.107)],s,MAIL,0x889097,j,16,caps=True)
    sleeve(f,[(1.219,.29,-.012,.077,.082),(1.324,.28,0,.091,.092),(1.411,.267,.004,.093,.094)],s,IRON,STEEL_C,j,17,caps=True)
    f.ring((s*.29,1.236,-.012),.079,.086,.004,GOLD,RIM,j)
    # Fluted overlapping spaulders. The outer lip flares past the rerebrace.
    for i in range(4):
        y=1.318+i*.057
        x=(.284-i*.009)*s
        w=.103+i*.009
        d=.116+i*.014
        def shoulder(a,k,p):
            p.y-=s*sin(a)*.037
            p.z+=cos(a)*.009
            p.x+=.004*sin(a)*cos(8*a)
            return p
        profile=[(y,w-.004,d,-.003,x),(y+.009,w+.004,d+.01,-.003,x),(y+.048,w-.002,d+.004,-.003,x),(y+.086,w-.024,d-.026,-.003,x)]
        f.shell(profile,IRON,[STEEL_C,SILVER,STEEL_C,SILVER][i],j,36,shape=shoulder,uv=lambda u,v,i,k:(u*2.1,v*.541))
        edge=[shoulder(a,0,V((x+sin(a)*(w+.005),y+.012,(d+.011)*cos(a)-.003))) for a in arc(0,TAU,31)]
        f.tube(edge,.0055,GOLD,RIM,j,5,ref=(0,1,0))
        for a in [0,.72*s,2.61*s,pi]:
            f.ball(shoulder(a,0,V((x+sin(a)*(w+.005),y+.026,(d+.014)*cos(a)-.003))),(.006,.006,.007),GOLD,0xefbe70,j,7,4)
    x=s*.247
    f.ball((x,1.514,.0),(.143,.094,.174),IRON,0xbfccd5,j,39,17,rot=(0,0,-.21*s))
    def arch(a,b):
        return V((x,1.514,0))+spin((.143*sin(a),.094*cos(a)*cos(b),.174*cos(a)*sin(b)),-.21*s,'Z')
    for a in [-.861,-.448,0,.448,.861,1.204]:
        wt=.00347 if a!=0 else .00451
        f.tube([arch(a*s,q) for q in arc(-1.461,1.461,24)],wt,GOLD if a==0 else STEEL,RIM if a==0 else SILVER,j,6)
    for splay in [-1,1]:
        for off in [-1,1]:
            start=.213*off
            for kx in range(3):
                a=.231+kx*.316
                f.tube([arch(s*(start+.157*off*sin(q*pi)),splay*(a+.254*q)) for q in arc(0,1,9)],.00122,GOLD,COPPER,j,5)
            f.ball(arch(s*start,splay*1.17),(.0047,.0047,.0047),GOLD,RIM,j,8,5)
    j='lower.'+k
    f.ball((s*.3,1.191,-.011),(.083,.089,.089),IRON,BLACKENED,j,14,7)
    f.ball((s*.369,1.187,-.011),(.033,.067,.084),GOLD,RIM,j,11,6)
    f.ball((s*.381,1.19,-.011),(.031,.058,.069),IRON,SILVER,j,11,6)
    sleeve(f,[(.925,.313,-.088,.044,.049),(.987,.311,-.071,.057,.056),(1.131,.301,-.036,.069,.076),(1.183,.295,-.019,.065,.069)],s,LEATHER,0x624638,j,14,caps=True)
    for i in range(3):
        y=.954+.058*i;w=.059+i*.006
        x=.311*s-.004*i*s;z=-.086+.019*i
        f.shell([(y,w,w,z,x),(y+.022,w+.004,w+.005,z,x),(y+.09,w+.011,w+.012,z+.024,x-.003*s)],IRON,SILVER if i!=1 else STEEL_C,j,17)
        f.ring((x,y+.004,z),w,w,.0038,GOLD if i!=1 else BLACK,RIM if i!=1 else DARK,j,16,5)
    f.cord([(.364*s,.953,-.087),(.385*s,1.093,-.043),(.382*s,1.17,-.021)],.005,GOLD,RIM,j)
    glove(f,s,k)
def cuirass(f):
    f.group('Arming doublet')
    p='pelvis'
    f.ball((0,.985,.0),(.196,.125,.151),LINEN,NAVY,p,20,10)
    f.shell([(.808,.237,.176,.016),(.943,.226,.168),(1.13,.17,.119)],MAIL,LINK,p,24,uv=lambda u,v,i,k:(u*2.,v*.74))
    f.group('Fluted cuirass')
    j='spine'
    profile=[(1.02,.174,.137),(1.106,.175,.134),(1.155,.166,.12),(1.24,.186,.137),(1.371,.226,.172,-.018),(1.438,.239,.166,-.012),(1.498,.221,.139),(1.551,.126,.102)]
    def channel(a,k,p):
        weight=max(0,-cos(a))
        p.z-=ease((p.y-1.203)/.113)*(.026*weight**8+cos(18*a)*.004*weight)
        return p
    f.shell(profile,IRON,STEEL_C,j,74,shape=channel,caps=True)
    for i in range(3):
        y=1.056+i*.059
        w=.189-i*.005
        z=.153+.004*i
        f.shell([(y,w,z),(y+.022,w+.004,z-.002),(y+.083,w-.013,z-.012)],IRON,tint(SILVER,.79+.053*i),j,42)
        f.ring((0,y+.013,0),w+.002,z+.001,.0041,GOLD,RIM,j,41,6)
    for i in range(-6,7):
        pts=[]
        for k,(y,w,d,*rest) in enumerate(profile[3:]):
            a=pi+i*(.105+.021*k)
            if k>1:y-=.029
            pts.append(channel(a,k,V(((w+.004)*sin(a),y,(d+.009)*cos(a)+(rest[0] if rest else 0)))))
        f.tube(pts,.0047 if i==0 else .0029,GOLD if i%3==0 else STEEL,RIM if i%3==0 else SILVER,j,6)
    f.shell([(1.482,.194,.141,-.005),(1.518,.181,.147,-.021),(1.548,.137,.124),(1.598,.105,.111)],IRON,BLACKENED,j,26,caps=True)
    f.ring((0,1.532,-.002),.166,.14,.0051,GOLD,RIM,j)
    f.ball((0,1.576,-.014),(.092,.136,.101),MAIL,LINK,'neck')
    belt(f,1.074,.207,.167,0x6e4330)
    f.group('Travel baldric')
    # Follow the convex flutes on the front plate, including the raised
    # central rib. Lay the stitched edges on the same curved surface.
    def baldric(u,v,depth=0.):
        x=lerp(-.183,.184,v)+u*.021+.013*sin(v*pi)
        y=lerp(1.531,1.091,v)+u*.0175
        x=clamp(x,-.203,.207)
        for idx in range(len(profile)-1):
            if profile[idx+1][0]>y:break
        a,b=profile[idx:idx+2]
        t=clamp((y-a[0])/(b[0]-a[0]))
        width=lerp(a[1],b[1],t)
        reach=lerp(a[2],b[2],t)
        base=lerp(a[3] if len(a)>3 else 0,b[3] if len(b)>3 else 0,t)
        w=sqrt(max(0,1-(x/width)**2))
        z=base-reach*w-.028*w**8
        band=-.174*sqrt(max(0,1-(x/.219)**2))
        z=min(z,band)-.017-.0021*(1-u*u)-depth+.026*ease((y-1.427)/.036)
        return V((x,y,z))
    f.surface(lambda u,v,i,k:baldric(2*u-1,v),8,39,LEATHER,0x9e6845,j,
              uv=lambda u,v,i,k:(u*.62,v*3.4))
    for s in [-1,1]:
        f.tube([baldric(s,v) for v in arc(0,1,38)],.00267,LEATHER,0x5d3225,j,6)
        for i in range(31):
            f.tube([baldric(s*.784,v,.0017) for v in [i/31,(i+.61)/31]],.00071,LINEN,0xddaf79,j,4)
    def rail(a,b,r):
        f.tube([baldric(lerp(a[0],b[0],u),lerp(a[1],b[1],u),.006) for u in arc(0.,1.,9)],r,GOLD,RIM,j,7,caps=True)
    for s in [-1,1]:
        rail((s*.994,.59),(s*.994,.693),.00413)
    for t in [.59,.693]:
        rail((-.994,t),(.994,t),.00413)
    rail((.0,.59),(.0,.66),.00275)
    for v in [.53,.49,.45,.646,.739,.789,.834]:
        f.ball(baldric(0,v,.0024),(.0035,.0044,.0017),BLACK,0x281b17,j,9,5)
    for t in [.301,.776,.888]:
        for u in [-.48,.48]:
            f.ball(baldric(u,t,.003),(.0049,.0049,.0044),GOLD,COPPER,j,7,5)
    f.group('Sword frog')
    # Straight channel sized to Oathkeeper. End points are shared with
    # the draw animation in src/actors/motion.js.
    sheath=[V((-.218,1.108,.013)).lerp(V((-.526,.392,.716)),u) for u in arc(0.,1.,12)]
    f.tube(sheath,.045,LEATHER,0x613522,'scabbard',12,oval=.574,caps=True)
    for start in [0,2,8,11]:
        f.tube([sheath[start],sheath[start+1]],.047,GOLD,RIM,'scabbard',12,oval=.587,caps=True)

def mantle(f):
    j='spine'
    f.group('Mantle of the sun hart')
    # The embroidered panel is cut on the bias. Seven rows of bones trail
    # independently behind the shoulders as the actor accelerates and turns.
    def drape(u,v,i,k):
        side=2*u-1
        edge=abs(side)**1.7
        angle=(u+.17)*TAU
        fold=.024*sin(4*angle+v*3.07)+.014*sin(7*angle-1.7*v)+.006*cos(12*angle+1.63*v)
        x=side*(.216+.096*v+.024*sin(v*9.41+.56))-.034*v*v+fold*.42
        z=.173+.352*v-.085*edge+.046*sin(v*6.1)+fold
        y=1.55-1.12*v-.064*edge+.035*cos(3*u+2)*v
        y+=v**8*(.073*sin(5*u+2)+.016*cos(6*angle)+.013*sin(9*angle)+.017*abs(sin(13*angle))**9)
        return (x,y,z)
    def coat_joints(u,v,i,k):
        t=v*6
        a=min(5,int(t))
        return ('cape.'+str(a),'cape.'+str(a+1),t-a)
    ao=lambda u,v,i,k:clamp(.91-.28*(1.-ease(v*4))+.081*cos(8*pi*(u+.17)+v*3.07))
    f.surface(drape,56,26,CREST,0xf3dcda,coat_joints,flip=True,ao=ao,wind=lambda u,v,i,k:-v*.98)
    f.group('Cowl and brooches')
    for h in range(4):
        base=1.481+h*.032
        width=.261-h*.03
        def folds(a,k,p):
            p.z+=.009*cos(12*a+.4*k)+.005*cos(5*a+.03)+.006*cos(19*a+1.3*h)
            p.y+=.018*cos(3*a+.41*h)-.043*abs(cos(a))+.009*sin(a*6+1.9)
            return p
        bow=[(base-.013,width-.028,.193-.019*h,.009),
             (base+.003,width+.019,.219-.019*h,.007),
             (base+.024,width+.023,.227-.019*h,.012),
             (base+.046,width+.014,.221-.02*h,.012),
             (base+.071,width-.035,.211-.02*h,.015)]
        f.shell(bow,LINEN,[0x721523,0x931e29,0x961d27,0x991b31][h],j,74,shape=folds,uv=lambda u,v,i,k:(u*2.24,v*.151+h*.16))
    for s in [-1,1]:
        f.ball((s*.193,1.503,-.154),(.049,.049,.022),GOLD,RIM,j,12,7)
        f.ball((s*.193,1.503,-.175),(.027,.027,.012),ENAMEL,0x22616a,j,10,6)
        for a in arc(.1,TAU,9):
            f.ball((s*.193+.035*cos(a),1.503+.035*sin(a),-.174),(.004,.004,.004),GOLD,0xffd490,j,6,4)
    f.cord([(-.196,1.505,-.161),(-.1,1.444,-.213),(0,1.413,-.244),(.111,1.451,-.204),(.195,1.503,-.162)],.005,GOLD,RIM,j,6)
    f.group('Wolf pelt')
    r=random.Random(492)
    for i in range(122):
        t=r.uniform(-1.79,1.79)
        p=V((.244*sin(t),1.557+r.uniform(-.029,.039),.179*cos(t)+.027))
        length=r.uniform(.062,.173)
        d=V((sin(t)*.089,-length,cos(t)*.073))
        side=V((cos(t),0,-sin(t)))*r.uniform(.051,.12)
        f.strip([p,p+d*.42+V((0,.027,0)),p+d],side,FUR,r.choice([0x584033,0x493832,0x836753,0x3f322b,0x644d3a,0x43352c]),j,flip=True,ao=lambda u,v,i,k:.52+.41*v)
def make():
    start()
    f=Figure('Knight')
    bodyRig(f,True)
    cuirass(f)
    for side,k in SIDES:
        cuisse(f,side,k)
        arms(f,side,k)
    headgear(f)
    mantle(f)
    longsword(f)
    f.write()
if __name__=='__main__':make()
