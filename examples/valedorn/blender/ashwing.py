"""Ashwing. A highland drake with a jointed keel, two five-fingered wings,
four walking limbs, a flexible neck, independent jaws and a bladed tail."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from person import *

SCALE=120
MEMBRANE=121
LAVA=122
KERATIN=123
IRIS=124
FIRE=21
FLINT=0x45454a;IRONWOOD=0x563432;DUSK=0x282731;SHADOW=0x161822
BRONZE=0x93623c;OCHRE=0xd08b48;BONE=0xddbd86;COAL=0x3f2928
RUSSET=0x9c3921;EMBER=0xe8521d;ASH=0x867463;SABLE=0x39272e
FLESH=0xae4031;SOOT=0x211d28
# Z, elevation of centre, lateral and vertical radii
body=[
 (-3.372,2.367,.249,.241),(-3.176,2.379,.338,.311),
 (-2.916,2.434,.363,.364),(-2.607,2.481,.365,.397),
 (-2.314,2.429,.407,.441),(-1.952,2.306,.46,.51),
 (-1.584,2.146,.504,.604),(-1.312,1.986,.627,.738),
 (-.961,1.912,.825,.887),(-.622,1.839,.947,.934),
 (-.249,1.818,.886,.913),(.173,1.793,.769,.811),
 (.562,1.772,.681,.706),(.984,1.811,.733,.668),
 (1.281,1.752,.721,.663),(1.598,1.72,.622,.551),
 (1.964,1.683,.439,.43),(2.314,1.631,.369,.357),
 (2.669,1.57,.293,.286),(3.104,1.463,.258,.241),
 (3.53,1.319,.217,.208),(3.974,1.173,.18,.166),
 (4.449,1.018,.154,.131),(4.948,.918,.128,.099),
 (5.436,.854,.113,.092),(5.90,.847,.053,.059),(6.273,.909,.011,.013)]
chain=[('neck.3',1),('neck.2',3),('neck.1',5),('neck.0',7),('body',10),('tail.0',14)]+[('tail.'+str(i+1),j) for i,j in enumerate([16,17,18,19,20,21,22,23,24])]
# The leading edge runs shoulder to elbow to wrist. Five rays then support
# both the free trailing edge and the two inner panels joined to the flank.
wing=[(.608,2.276,-.742),(2.142,2.634,.279),(3.841,2.986,-1.641)]
tips=[(8.554,2.614,.094),(7.761,2.359,1.563),(6.273,2.207,2.776),
    (4.355,2.137,3.173),(2.243,1.94,2.611)]
def digit(index):
    base=V(wing[-1]);end=V(tips[index])
    mid=base.lerp(end,.537)+V((.175,.164,-.228))
    return [base,mid,end]
legs=[
    ((.642,1.943,-.855),(.933,1.29,-.464),(.989,.49,-1.035),(.966,.174,-1.264)),
    ((.56,1.796,1.049),(.927,1.146,.732),(.999,.768,1.551),(.928,.167,1.258))
]
def side(p,s):
    return V((s*p[0],p[1],p[2]))
class Drake(Figure):
    def choice(self,fine,coarse):
        return fine if self.detail else coarse
    def pt(self,name):
        return V(self.joints[self.ids[name]][2])
    def bead(self,p,r,c,j,n=10,mat=SCALE,**opts):
        self.ball(p,r,mat,c,j,self.choice(n,max(5,n//2)),self.choice(max(4,n//2),4),**opts)
    def cordon(self,points,r,c,j,n=9,mat=SCALE,**opts):
        self.tube(points,r,mat,c,j,self.choice(n,max(5,n//2)),caps=True,**opts)
    def spur(self,a,b,c,width,j,col=BRONZE,tip=BONE):
        a,b,c=V(a),V(b),V(c)
        pts=spline([a,b,c],self.choice(3,1))
        r=[width*(max(.01,1-i/(len(pts)-1))**.736) for i in range(len(pts))]
        # Keratin of different ages grows out of a softer dark root.
        c=sum(int(lerp(u,v,.633))<<i for i,u,v in zip((16,8,0),C(col),C(tip)))
        self.cordon(pts,r,c,j,8,KERATIN)
def rig(f):
    f.joint('root',(0,0,0))
    f.joint('body',(0,1.82,.1),'root')
    for name,idx in chain[3::-1]+chain[5:]:
        z,y,*_=body[idx]
        prefix,k=name.split('.')
        parent=prefix+'.'+str(int(k)-1) if k!='0' else 'body'
        f.joint(name,(0,y,z),parent)
    f.joint('skull',(0,2.42,-3.27),'neck.3')
    f.joint('jaw',(0,2.263,-3.471),'skull')
    f.joint('tongue',(0,2.104,-3.692),'jaw')
    f.joint('lids',(0,2.565,-3.761),'skull')
    for s,k in SIDES:
        for j,limb in enumerate(legs):
            parent='body'
            for i,point in enumerate(limb):
                name=('front' if j==0 else 'back')+str(i)+'.'+k
                f.joint(name,side(point,s),parent);parent=name
        parent='body'
        for i,point in enumerate(wing):
            name=('shoulder','elbow','wrist')[i]+'.'+k
            f.joint(name,side(point,s),parent);parent=name
        for i in range(5):
            a,b,c=digit(i)
            ray='ray'+str(i)+'.'+k
            f.joint(ray,side(a,s),parent)
            f.joint('tip'+str(i)+'.'+k,side(b,s),ray)
            f.joint('end'+str(i)+'.'+k,side(c,s),'tip'+str(i)+'.'+k)
def axial(t):
    if t<=1:return 'neck.3'
    for (name,a),(other,b) in zip(chain,chain[1:]):
        if t<=b:return (name,other,ease((t-a)/(b-a)))
    return 'tail.9'
def station(t):
    i=min(len(body)-2,int(t));u=t-i
    return [lerp(x,y,u) for x,y in zip(body[i],body[i+1])]
def onSpine(t,a,h=0.):
    z,y,w,r=station(t)
    return V((sin(a)*(w+h),y+cos(a)*(r+h),z))
def spine(f):
    f.group('Back, neck and tail')
    n=f.choice(39,15);steps=f.choice(78,26)
    def sample(u,v,i,k):
        a=u*TAU
        h=.012*cos(5*a+v*31)*sin(v*pi)+.008*sin(a*12+v*21)*sin(v*pi)
        return onSpine(v*26,a,h)
    def weights(u,v,i,k):return axial(v*26)
    def uv(u,v,i,k):return (u*3.34,v*6.55)
    f.surface(sample,n,steps,SCALE,0x604343,weights,uv,closed=True,flip=True,
        ao=lambda u,v,i,k:.68+.32*abs(2*u-1))
    # Nested ventral scutes follow each flexible ring. Their outgoing
    # edges overhang the next plate, leaving a dark seam at the throat.
    for i in range(23):
        z,y,w,r=station(i)
        color=tint(0xc28856,.987+.081*cos(i*27))
        def plate(u,v,k,l):
            a=pi+(u-.5)*1.823
            t=i+1.066*v-.157*sin(u*pi)
            return onSpine(max(0,t),a,.021+v*.038+.034*sin(u*pi))
        f.surface(plate,f.choice(11,5),f.choice(3,1),SCALE,color,axial(i+.5),flip=True,
            ao=lambda u,v,*_:.667+.317*v)
    # Double rows of neck armour, dorsal crooks and tail fins.
    r=random.Random(6714)
    for i in range(1,25):
        f0=.807+.277*cos(i*11.1)
        height=(.387 if i<14 else .284*(1-(i-14)/17.))*f0
        height+=.266*exp(-((i-3.3)/2.5)**2)+.214*exp(-((i-9)/2.3)**2)
        width=.138 if i<14 else .116*(1.-(i-14)/15.)
        p=onSpine(i,0,-.043);q=onSpine(i,0,height)
        joint=axial(i)
        f.spur(p,q+V((0,-.116,.115)),q+V((0,0,height*.751)),width,joint,0x3c3336,0xab7150)
        if i<21 and f.detail:
            f.bead(onSpine(i,0,-.016),(width*1.22,.067,width*1.392),BRONZE,joint,8)
            for s in (-1,1):
                a=s*(.535+.087*sin(i*8))
                q=onSpine(i,a,.014)
                f.spur(q+V((-.041*s,-.07,0)),q+V((.048*s,.077,.086)),q+V((width*1.43*s,.112,height*.647)),width*.527,joint,COAL,ASH)
        if i>18 or not f.detail:continue
        for s in (-1,1):
            for row in range(3):
                a=s*(.639+row*.429)
                t=i+.386*(row%2)
                p=onSpine(t,a,.0)
                size=(1 if i<13 else max(.31,1-(i-13)*.146))*(.669 if i<6 else 1.)
                f.bead(p,(.203*size,.089*size,.264*size),r.choice([0x66453d,0x524043,0x54424a,0x805242]),axial(t),9,rot=(.097,-.091*s,-a))
    for s,k in SIDES:
        f.spur(onSpine(23,.82*s),(.143*s,1.017,5.553),(.56*s,1.13,6.018),.131,'tail.8',DUSK,0xcc8b57)
    f.spur((0,.85,5.748),(0,.84,6.173),(0,.97,6.546),.114,'tail.9',COAL,BONE)

def muzzle(f,j,outline,col,uvscale,n=26):
    def contour(u,v,i,k):
        z,y,w,h=outline[k];a=u*TAU
        # Flatten the mating surfaces of the upper and lower jaw.
        s=sin(a);c=cos(a)
        x=w*s*(1+.198*c*c)
        return x,y+h*c*(1+.264*s*s),z
    f.surface(contour,f.choice(n,11),len(outline)-1,SCALE,col,j,
        lambda u,v,*_:(u*uvscale*.574,v*1.351),flip=True,closed=True,caps=True)
def face(f):
    f.group('Crown, snout and brow')
    j='skull'
    muzzle(f,j,[(-4.863,2.142,.082,.034),(-4.796,2.216,.182,.132),
        (-4.645,2.265,.239,.145),(-4.486,2.289,.255,.149),
        (-4.243,2.33,.268,.162),(-4.046,2.363,.321,.194),
        (-3.866,2.46,.386,.254),(-3.636,2.503,.463,.329),
        (-3.411,2.492,.452,.361),(-3.225,2.437,.379,.311),
        (-3.056,2.393,.29,.21)],0x734e40,2.14)
    f.bead((0,2.185,-4.049),(.289,.055,.692),0x5a1512,j,19,LEATHER,rot=(.081,0,0))
    # Horned nasal bridge with shielding plates.
    for i in range(5):
        z=-4.618+i*.176;y=2.394+i*.043+.141*ease((i-2)/2)
        h=.087+i*.011
        f.bead((0,y-.043,z),(.111+i*.019,h,.13),tint(BRONZE,1.07-i*.043),j,10,rot=(.126,0,0))
        f.spur((0,y,z),(0,y+.059,z+.037),(0,y+.062+i*.019,z+.138),.047+i*.004,j,COAL,BRONZE)
    for s,k in SIDES:
        def pt(x,y,z):return V((x*s,y,z))
        f.bead(pt(.398,2.402,-3.509),(.133,.212,.251),0x603f35,j,13,rot=(0,-s*.36,.16*s))
        for i in range(3):
            q=pt(.46,2.314+i*.163,-3.546+i*.029)
            f.spur(q-pt(.079,.061,.012),q+pt(.153,.0,.211),q+pt(.233+i*.043,.061+i*.076,.562),.103+i*.023,j,SOOT,0xb06d46)
        # Orbit: recessed socket, amber sclera, a vertical pupil and dark rim.
        eye=pt(.392,2.565,-3.846);yaw=s*2.132
        f.bead(eye,(.15,.11,.066),SHADOW,j,19,LEATHER,rot=(0,yaw,-.14*s))
        f.bead(eye+pt(.034,.0,-.022),(.103,.074,.071),0xf48a19,'lids',27,IRIS,rot=(0,yaw,0))
        def margin(t,h,u):
            forward=pt(.846,0,-.532)
            tangent=pt(.532,0,.846)
            w=.069+.072*u
            a=.107+.067*u
            dist=.053+.064*cos(t)-u*(.122-.037*cos(t))
            return eye+forward*dist+tangent*(a*sin(t))+V((0,h*w*cos(t)+.02*sin(t),0))
        for h in (-1,1):
            lid=[margin(t,h,0) for t in arc(-1.568,1.568,17)]
            f.cordon(lid,.014,0x271d1c,'lids',7,HORN)
            def crease(u,v,*_):return margin((u-.5)*pi,h,v)
            f.surface(crease,f.choice(19,9),4,SCALE,0x4d302e,lambda u,v,*_:('lids',j,v),
                lambda u,v,*_:(u*.27,v*.139),flip=h*s>0,ao=lambda u,v,*_:.661+.293*v)
        if f.detail:
            # Small imbricate facial scales and creased meatus.
            for i in range(6):
                r=i/5
                a=pt(.416+.056*r,2.492-.112*r,-3.86+.348*r)
                f.bead(a,(.049,.076,.085),tint(0x81543c,.891+.237*cos(3.1*i)),j,9,rot=(-.321,-s*.184,-s*.723))
            f.bead(pt(.468,2.539,-3.526),(.059,.077,.094),0x23171b,j,10,LEATHER,rot=(.611,0,.159*s))
            f.spur(pt(.459,2.591,-3.619),pt(.598,2.665,-3.407),pt(.794,2.743,-3.232),.077,j,COAL,BRONZE)
            for i in range(6):
                r=i/5
                p=pt(.223+r*.101,2.351+.107*r,-4.518+.561*r)
                f.bead(p,(.039,.044,.087),tint(0x714b37,.931+.131*sin(8.146*i)),j,9,rot=(.179,-s*.277,.282*s))
        arch=[pt(.192,2.496,-4.12),pt(.337,2.586,-3.981),pt(.432,2.669,-3.823),pt(.469,2.721,-3.619),pt(.35,2.739,-3.421)]
        f.cordon(arch,[.03,.073,.082,.107,.142],0x423639,j,13)
        f.spur(arch[2],arch[3]+pt(.161,.144,.07),arch[4]+pt(.438,.296,.218),.096,j,COAL,BRONZE)
        # One uninterrupted ridged shell follows the horn from its
        # growth plate to the translucent tip. Rings vary with age.
        path=spline([pt(.222,2.673,-3.656),pt(.329,2.89,-3.435),pt(.53,3.09,-3.187),pt(.748,3.248,-2.86),pt(.821,3.398,-2.621),pt(.826,3.641,-2.479)],f.choice(18,3))
        radii=[]
        for i,_ in enumerate(path):
            t=i/(len(path)-1)
            annulus=sin(106*t+4.5*sin(6*t))*.5+.5
            r=(.197*(1.-t)**.828+.004)*(1.+.124*annulus**2*(1.-t)**.67)
            radii.append(r)
        f.cordon(path,radii,0x997652,j,18,KERATIN,ref=(0,0,1))
        if f.detail:
            for i in range(4):
                v=pt(.289+i*.051,2.863+i*.033,-3.473+i*.072)
                f.bead(v,(.051,.044,.061),0x865837,j,7)
        # Muzzle flare, nostril and recurved upper fangs.
        f.bead(pt(.172,2.31,-4.648),(.096,.092,.124),0x764535,j,12)
        f.bead(pt(.231,2.347,-4.694),(.046,.037,.078),0x1b1215,j,10,LEATHER,rot=(0,.44*s,.18*s))
        f.cordon([pt(.061,2.151,-4.832),pt(.16,2.134,-4.726),pt(.227,2.153,-4.53),pt(.249,2.197,-4.17),pt(.293,2.244,-3.916),pt(.397,2.29,-3.61)],
            [.016,.033,.049,.047,.055,.084],0x362127,j,9)
        for i in range(f.choice(13,6)):
            t=i/f.choice(12,5)
            x=.162+.136*t;top=2.146+t*.145;z=-4.634+.851*t
            h=.101+.054*cos(t*33)**2+(.137 if i==2 or i==9 else .015)
            f.spur(pt(x,top,z),pt(x+.019,top-.59*h,z+.01),pt(x+.022,top-h,z+.064),.042 if h>.222 else .029,j,0xd6ad70,BONE)
        # Lower mandible, tendons and incisors.
        q='jaw'
        f.cordon([pt(.308,2.306,-3.491),pt(.294,2.149,-3.769),pt(.184,2.059,-4.356),pt(.144,2.036,-4.663)],
            [.126,.116,.071,.044],0x613f36,q,11)
        for i in range(f.choice(10,4)):
            u=i/f.choice(10,4)
            v=pt(.135+.127*u,2.072+.153*u,-4.632+u*.836)
            f.spur(v,v+pt(.021,.064,.017),v+pt(.029,.127+.033*sin(u*18),.036),.022,q,BRONZE,BONE)
        f.spur(pt(.294,2.168,-3.657),pt(.434,2.083,-3.51),pt(.638,1.963,-3.383),.078,q,COAL,ASH)
        # A stretch of mouth membrane weighted to both sides of the hinge.
        def cheek(u,v,*_):
            return pt(.272+u*.087,lerp(2.131,2.289,v)+u*.033,-3.95+u*.46-.047*sin(v*pi))
        f.surface(cheek,6,6,MEMBRANE,0x61171a,lambda u,v,*_:('jaw','skull',v),flip=s>0,ao=.543)
        if f.detail:
            f.cordon([pt(.116,2.084,-4.704),pt(.174,2.093,-4.543),pt(.199,2.137,-4.199),
                pt(.262,2.192,-3.91),pt(.327,2.21,-3.651)],[.032,.031,.04,.049,.063],0x452127,q,9,LEATHER)
    f.group('Mandible and tongue')
    muzzle(f,'jaw',[(-4.767,2.041,.038,.054),(-4.681,2.023,.168,.077),
        (-4.469,2.026,.199,.083),(-4.13,2.067,.219,.093),
        (-3.812,2.097,.303,.144),(-3.576,2.129,.321,.207),(-3.324,2.224,.227,.167)],0xac7650,1.79)
    f.cordon([(0,2.203,-3.542),(0,2.147,-3.81),(0,2.134,-4.183),(0,2.117,-4.44),(0,2.107,-4.579)],
        [.194,.172,.121,.103,.018],0xa03639,'tongue',14,LEATHER,oval=.392)
    for s,k in SIDES:
        f.spur((s*.041,2.002,-4.547),(s*.081,1.883,-4.377),(s*.13,1.816,-4.254),.065,'jaw',0x4d3830,BRONZE)
    f.bead((0,2.279,-3.668),(.194,.185,.117),0xdd4a11,'skull',13,LAVA)


def limbs(f,s,k,back):
    label='back' if back else 'front'
    a,b,c,d=[side(p,s) for p in legs[back]]
    A,B,C,D=[label+str(i)+'.'+k for i in range(4)]
    f.group(('Hind leg ' if back else 'Foreleg ')+k)
    dark=0x493537
    f.bead(a,(.401,.554,.475) if back else (.386,.439,.429),FLINT,A,15)
    f.cordon([a+V((0,.189,.0)),a,a.lerp(b,.591),b],[.314,.384,.352 if back else .282,.228],0x67473e,A,16)
    f.bead(b,(.274,.271,.248),dark,B,14)
    f.cordon([b,b.lerp(c,.311),b.lerp(c,.633),c],[.197,.236,.199,.109],0x6c493e,B,14)
    f.bead(c,(.142,.148,.147),DUSK,C,11)
    f.cordon([c,c.lerp(d,.481),d],[.116,.099,.148],0x7c5443,C,12)
    for i in range(f.choice(4,2)):
        p=a.lerp(b,i*.22)
        p.x+=s*(.315-i*.021)
        f.bead(p,(.095,.193,.267-i*.023),tint(0x433843,.928+i*.126),A,10,rot=(.253 if back else -.43,0,0))
        if f.detail:f.spur(p,p+V((s*.096,.017,.119)),p+V((s*.191,.033,.239)),.083,A,DUSK,ASH)
    for i in range(f.choice(5,2)):
        u=.887-i*.164
        p=b.lerp(c,u)+V((s*.072,0,-.142))
        f.bead(p,(.126+.017*i,.113,.081),tint(BRONZE,.884+i*.063),B,9,rot=(.217,0,0))
    f.spur(c+V((s*.082,0,0)),c+V((s*.144,.024,.146)),c+V((s*.157,.069,.252)),.064,C,COAL,BONE)
    f.bead(d,(.23,.154,.29),dark,D,14)
    for i in range(4):
        u=i-1.5;v=(1.-.264*abs(u))
        p=d+V((u*.116,-.03,-.099))
        q=d+V((u*.157,-.039,-.304*v))
        f.cordon([p,q],[.092,.063],0x89513a,D,9)
        f.bead(q,(.079,.085,.111),0x735347,D,8)
        f.spur(q,q+V((u*.015,-.024,-.121)),q+V((u*.033,-.116,-.209)),.057,D,0x643b25,0xd8aa67)
    f.spur(d+V((0,0,.084)),d+V((.033*s,-.013,.207)),d+V((.079*s,-.131,.298)),.086,D,COAL,0xac8755)

def sail(f,s,k):
    f.group('Wing arm '+k)
    A,B,C=[q+'.'+k for q in ('shoulder','elbow','wrist')]
    a,b,c=[side(p,s) for p in wing]
    f.bead(a,(.452,.351,.591),DUSK,A,16)
    f.cordon([a,a.lerp(b,.257),a.lerp(b,.68),b],[.324,.342,.23,.173],0x63433a,A,15)
    f.bead(b,(.193,.195,.199),SABLE,B,13)
    f.cordon([b,b.lerp(c,.344),c],[.196,.184,.106],0x4e3335,B,14)
    f.cordon([b+V((0,0,.081)),b.lerp(c,.522)+V((0,0,.147)),c],[.067,.087,.056],BRONZE,B,9)
    f.bead(c,(.149,.178,.189),COAL,C,12)
    # A recurved thumb claw on the leading edge.
    f.spur(c,c+V((s*.045,.281,-.153)),c+V((.023*s,.346,-.496)),.103,C,DUSK,BONE)
    f.spur(b,b+V((.056*s,.246,.104)),b+V((.034*s,.326,.346)),.099,B,DUSK,ASH)
    for i in range(f.choice(7,3)):
        p=a.lerp(b,.086+i*.118)
        p.y+=.214-i*.013
        f.bead(p,(.173,.124,.237),tint(BRONZE,.748+i*.036),A,9,rot=(0,s*.47,-s*.437))
    def name(i,outer=False):
        return ('tip' if outer else 'ray')+str(i)+'.'+k
    for i in range(5):
        p,q,r=[side(v,s) for v in digit(i)]
        width=.104-i*.011
        f.cordon([p,p.lerp(q,.41),q],[width,width*.84,width*.621],tint(0x563330,1.-i*.042),name(i),10)
        f.cordon([q,q.lerp(r,.526),r],[width*.661,width*.448,.009],0x643e31,name(i,True),9)
        f.bead(q,(width*.797,width*.693,width*.856),BRONZE,name(i,True),9)
        e=(r-q).normalized()
        f.spur(r-e*.131,r,r+e*.234+V((0,-.067,.061)),.033,name(i,True),COAL,BONE)
    f.group('Flight membranes '+k)
    def point(i,u):
        p,q,r=digit(i)
        return side(p.lerp(q,u*2) if u<=.5 else q.lerp(r,u*2-1),s)
    n=f.choice(16,6);m=f.choice(12,5)
    # Spanwise billow, radial pleating, scalloping and eroded margins.
    for i in range(4):
        def sheet(u,v,*_):
            arch=sin(pi*v)
            end=.071*arch+.022*max(.0,sin(26*v+i))**4*abs(arch)+.034*sin(i*17+v*7)**2*arch
            x=u-end*u**4
            a,b=point(i,x),point(i+1,x)
            p=a.lerp(b,v)
            p.y+=arch*(.242*sin(pi*u)-.048*u+.051*sin(v*17+u*5)*u+.029*cos(v*29+u*7)*u)
            return p
        def weights(u,v,*_):
            return (name(i,u>.5),name(i+1,u>.5),v)
        f.surface(sheet,n,m,MEMBRANE,[0xa9492c,0xab3d26,0x873023,0x702727][i],weights,
            lambda u,v,*_:(u*1.334,v+i*.27),flip=s>0,
            ao=lambda u,v,*_:(.47+.519*sin(v*pi)**.47)*(.687+.313*sin(u*pi)**.341))
        if f.detail:
            for q in range(1,4):
                v=q*.25
                path=[sheet(u,v) for u in arc(.091,.944,12)]
                f.tube(path,[.014*(1.-.945*j/12) for j in range(13)],SCALE,0x602c27,
                    lambda _,u,*__:weights(.091+u*.853,v),4,ref=(0,1,0))
        path=[sheet(1,v) for v in arc(0,1,m)]
        f.tube(path,.018 if i==0 else .013,SCALE,COAL,lambda _,v,*__:weights(1,v),5,ref=(0,1,0))
    def inner(u):
        return side(V((.534,2.256,-.951)).lerp(V((.411,1.91,1.812)),u),s)
    def root(u,v,*_):
        p=point(4,u).lerp(inner(u),v)
        p.z-=.626*u**3*sin(pi*v)
        p.y+=sin(pi*v)*(.103+.16*sin(pi*u)+.071*cos(v*24+u*6))
        return p
    f.surface(root,n,m,MEMBRANE,0x792a24,lambda u,v,*_:(name(4,u>.5),'body',v),
        lambda u,v,*_:(u*.77,v*1.61),flip=s>0,ao=lambda u,v,*_:.86-.337*v*v)
    # The propatagium stretches between the upper wing and the wrist.
    def leading(u,v,*_):
        ab=a.lerp(b,u);cb=c.lerp(b,u)
        q=ab.lerp(cb,v)
        q.y+=.147*(1.-u)*sin(v*pi)
        return q
    f.surface(leading,n,m,MEMBRANE,0x632428,lambda u,v,*_:(A,B,v),flip=s<0)
def make():
    for detail in (False,True):
        start()
        f=Drake('Ashwing' if detail else 'AshwingFar',detail)
        rig(f)
        spine(f)
        face(f)
        for s,k in SIDES:
            limbs(f,s,k,False)
            limbs(f,s,k,True)
            sail(f,s,k)
        f.write(False)
        if detail:
            for area in bpy.context.screen.areas if bpy.context.screen else []:
                if area.type=='VIEW_3D':
                    view=area.spaces.active.region_3d
                    view.view_distance=16.3;view.view_location=(0,-.27,1.877)
                    area.spaces.active.shading.color_type='MATERIAL'
            bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Ashwing.blend'),compress=True,check_existing=False)
if __name__=='__main__':make()
