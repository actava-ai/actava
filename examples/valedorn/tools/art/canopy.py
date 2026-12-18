"""Needles, clusters of serrated leaves and depth-sorted distant crowns."""
import math
from math import sin,cos,pi
from foliage import start,finish,angle,uniform,R,choice,line,leaf,dot,poly,clr
from common import Image,ROOT,OUT

tau=2*pi
wood=(84,59,39)
olive=[(137,152,77),(141,157,72),(153,160,83),(146,148,61),(122,141,68)]
amber=[(215,143,47),(181,101,53),(212,160,54),(231,135,33),(152,98,28)]
needle=[(80,105,74),(74,96,71),(93,114,76),(91,114,84),(86,113,82)]
def blade(p,v,w,c,l,grade=1.):
    """Draw each half separately. The midrib divides two different planes."""
    x=v*1j*w
    tip=p+v
    pts=[]
    for side in (1,-1):
        lit=l*uniform(.73,1.17)
        edge=x*side
        wing=[]
        for a,b in [(.12,.35),(.235,.71),(.273,.65),(.404,.93),(.436,.87),(.56,1.),(.58,.91),(.72,.86),(.72,.77),(.861,.53)]:
            wing.append(p+v*a+edge*b)
        poly([p,*wing,tip],clr(c,lit))
        if grade>1.5:
            for t in (.11,.26,.43,.54,.695):
                q=p+v*t
                line(q,q+v*.183+edge*sin((t+.176)*pi)*.967,.00052*grade,clr(c,lit*1.216))
    if grade>0.:
        line(p-v*.141,p+v*.967,.0011*grade,clr(c,l*1.231))

def twig(idx,seed):
    start(seed)
    def knot(o,v,level,lit):
        line(o,o+v,.00105*level**1.9,clr(wood,lit))
        if level>1:
            for j in range(5):
                t=.313+.672*(j+uniform(-.22,.24))/4
                a=(1 if j%2 else -1)*uniform(.48,1.27) if j<4 else uniform(-.25,.24)
                nxt=v*angle(a)*uniform(.48,.751)
                pos=o+v*t
                if .043<(pos+nxt).real<.955 and .073<(pos+nxt).imag<.925:
                    knot(pos,nxt,level-1,lit*uniform(.87,1.27))
        if level<3:
            for i in range(8 if level==1 else 5):
                t=R.random()
                p=o+v*t
                forward=v/abs(v)*angle(uniform(-1.81,1.81))
                length=uniform(.022,.061)*(.83 if level>1 else 1.)
                d=forward*length
                if .008<(p+d).real<.991 and .016<(p+d).imag<.988:
                    c=choice(olive)
                    blade(p,d,uniform(.157,.373),c,uniform(.63,1.31)*lit*(.756+p.imag*.376),.68)
    startP=.5+.012j
    direction=complex(uniform(-.07,.07),.336)
    knot(startP,direction,4,.81)
    for x in [-1,1]:
        knot(startP+.074j,complex(x*uniform(.149,.262),uniform(.26,.35)),3,.81)
    if idx==1:knot(startP+.071j,complex(-.149,.341),3,.877)
    finish(idx)

def needles(idx,seed):
    start(seed)
    def spike(origin,d,br,c):
        v=d/abs(d)
        line(origin,origin+d,.0031,clr(wood,br*.837))
        for j in range(29):
            t=uniform(.014,1.04)
            p=origin+d*t
            scale=uniform(.011,.027)*(.61+.39*(1-t*t))
            for sign in [-1,1]:
                veer=sign*uniform(.443,1.584)*(1.-.3*t)
                u=angle(veer)*v*scale
                color=clr(c,br*uniform(.51,1.423)*(.812+.39*t))
                line(p,p+u,.00145,color)
                if R.random()<.23:line(p+u*.49,p+u,.00121,clr(c,br*1.48))
    def sprout(origin,d,br,n=10):
        line(origin,origin+d,.0031,clr(wood,br))
        for j in range(n):
            t=(j+1)/n
            c=choice(needle)
            u=d*angle((1 if j%2 else -1)*uniform(.51,1.296))*uniform(.24,.58)*(1-t*.46)
            spike(origin+d*t,u,br*uniform(.831,1.04),c)
        spike(origin+d*.77,d*.387,br*1.133,c)
    spine=lambda t:complex(.5+.034*sin(t*6)*t,.015+t*.865)
    n=24 if idx==0 else 16
    for j in range(n):
        t=.04+.92*j/n
        a=spine(j/n)
        b=spine((j+1)/n)
        line(a,b,.013*(1-j/n*.904),clr(wood,1.-.215*sin(t*6)))
        sign=[-1,1][j%2]
        if idx==28 and j%6==1:continue
        e=uniform(.228,.3)*(1.-t*.94)**.76
        d=complex(sign*e,uniform(.095,.212)*(1-t*.51))
        sprout(spine(t),d,uniform(.73,1.237)+t*.13,13 if idx==0 else 9)
        if j%5==1:sprout(spine(t),d*angle(sign*uniform(.22,.68))*.78,uniform(.94,1.187),8)
    sprout(spine(.736),complex(0,.269),1.174,9)
    finish(idx)

def evergreen(idx,seed):
    """Project whorls in back-to-front order into a two-sided far surface."""
    start(seed)
    skew=uniform(-.215,.211)
    bare=uniform(.117,.238)
    h=uniform(.919,.961)
    def trunk(t):
        return complex(.497+t*t*.083*skew+.02*sin(t*7)*t,.01+t*h)
    for j in range(24):
        line(trunk(j/24),trunk((j+1)/24),.042*(1-.945*(j/24)),clr(wood,.753))
    sparsity=uniform(.76,1.26)
    whorls=[]
    for j in range(27):
        t=bare+j/27*(1.-bare)
        for i in range(5):
            a=j*2.394+(i+uniform(-.27,.27))*tau/5
            w=(1.-t)**uniform(.652,1.23)*uniform(.284,.481)+.014
            dx=w*cos(a)
            dy=w*uniform(-.115,.024)+.018*t
            low=uniform(.011,.064)*(1-.537*t)
            whorls.append((sin(a)*w+.011*j,dx,dy,t,low,w,sin(a),uniform(.72,1.18)))
    for _,dx,dy,t,low,w,z,lit in sorted(whorls):
        base=trunk(t)
        fleck=choice(needle)
        def pos(s):
            return base+complex(dx*s,dy*s-low*sin(2.74*s))
        for k in range(6):
            line(pos(k/6),pos((k+1)/6),.0067*(1.-k/7),clr(wood,lit*.731))
        for k in range(18):
            s=(k+uniform(-.3,.3))/18
            p=pos(s)
            size=(.084+w*.11)*(.67+.431*(1.-t))*(1.-.68*s)*sparsity
            d=complex((dx*.084+uniform(-1.,1.)*.49*abs(z)*size),uniform(-.314,.583)*size)
            br=(.474+.376*s+.371*t)*(1.+.266*z)*lit*uniform(.753,1.23)
            line(p,p+d,.0039,clr(fleck,.84*br))
            for q in range(14):
                o=p+d*R.random()
                e=complex(uniform(-.16,.16)*size+.004*dx,uniform(-.071,.24)*size)
                l=br*uniform(.636,1.3)
                line(o,o+e,.0061,clr(fleck,l))
                point=o+e
                line(point,point+complex(uniform(-.01,.01),uniform(.001,.009)),.0023,clr(fleck,l*1.18))
    finish(idx)

def hardwood(idx,seed):
    start(seed)
    shift=uniform(-.061,.065)
    def spine(t):
        return complex(.498+t*shift+sin(9.1*t)*.012*t,.01+.814*t)
    for j in range(17):
        line(spine(j/17),spine((j+1)/17),.049*(1-.914*j/17),clr(wood,.758))
    boughs=[]
    for j in range(19):
        t=(j+.31)/19
        a=2.394*j
        width=uniform(.27,.396)*(1.-.814*t**1.81)
        startPoint=spine(uniform(.245,.547)+t*.15)
        top=complex(.5+cos(a)*width+shift*t,.393+.418*t+uniform(-.06,.071))
        elbow=(top+startPoint)*.5+complex(uniform(-.054,.056),uniform(-.034,.01))
        line(startPoint,elbow,.021,clr(wood,.69))
        line(elbow,top,.013,clr(wood,.878))
        for i in range(5):
            size=uniform(.063,.136)
            q=top+angle(i*tau/5)*uniform(.009,.073)
            z=sin(a)*width+uniform(-.036,.035)
            line(elbow,q,.0051,clr(wood,.667))
            boughs.append((z+t*.183,q,z,size))
    for _,o,z,r in sorted(boughs,key=lambda a:a[0]):
        tint=uniform(.73,1.09)*(.91+z*.53)
        c=choice(olive)
        for j in range(17):
            a=angle(uniform(0,tau))
            p=o+a*uniform(.05,.81)*r
            lit=tint*(.332+p.imag*.77+.224*(p.imag-o.imag)/r)
            e=r*uniform(.27,.589)
            for k in range(35):
                t=p+angle(uniform(0,tau))*e*R.random()**.61
                b=lit*uniform(.541,1.37)+.114*(t.imag-p.imag)/e
                leaf(t,angle(uniform(-1.47,3.26))*uniform(.009,.027),uniform(.129,.509),c,b,False)
    finish(idx)

def carpet():
    start(92354)
    for _ in range(48):
        p=complex(uniform(.151,.857),uniform(.15,.861))
        v=angle(uniform(0,tau))*uniform(.031,.136)
        blade(p,v,uniform(.165,.417),choice(amber),uniform(.73,1.224),1.71)
    finish(11)

def shrubs(idx):
    start(823+idx)
    ivy=idx==5
    palette=[(81,117,55),(117,128,65),(114,151,69),(96,128,71),(125,143,68)]
    for j in range(13 if ivy else 18):
        p=complex(uniform(.13,.841),.009)
        d=complex((.5-p.real)*.32+uniform(-.137,.138),uniform(.371,.917))
        if not ivy:
            p=.5+.032j
            d=complex(uniform(-.37,.37),uniform(.361,.66)+.194*cos(j*3.1))
        col=choice(palette)
        bend=uniform(-.056,.084)
        def base(t):return p+t*d+sin(7*t)*bend
        for k in range(12):
            t=k/12
            a=base(t)
            line(a,base(t+.088),.0051*(1.-t*.82),clr((98,79,47)))
            v=d*angle((1 if k%2 else -1)*uniform(.63,1.44))*uniform(.089,.271)
            line(a,a+v,.0024,clr(wood))
            for m in range(6):
                u=uniform(.09,1.)
                origin=a+u*v
                length=uniform(.023,.078) if ivy else uniform(.021,.069)
                towards=v/abs(v)*angle(uniform(-1.72,1.62))*length
                end=origin+towards
                if min(end.real,end.imag)<.015 or max(end.real,end.imag)>.984:continue
                lit=uniform(.467,1.24)*(.671+t*.48)
                blade(origin,towards,uniform(.233,.437) if ivy else uniform(.132,.29),col,lit,.884)
            if not ivy and k>6 and R.random()<.144:
                for n in range(5):
                    dot(a+v+angle(tau*n/5)*.009,.0054,clr(choice([(193,82,38),(169,52,17),(207,97,22)])))
    finish(idx)

def maple():
    """A single veined autumn leaf with five asymmetric, broken lobes."""
    import foliage as f
    from common import cv2,np,noise,fbm,grid,mix,u8,sat,rgb
    start(2956)
    mid=.498+.31j
    lobes=[.047+.404j,.113+.758j,.492+.966j,.879+.801j,.954+.361j]
    split=[.193+.222j,.29+.441j,.377+.624j,.65+.594j,.741+.43j,.805+.225j]
    line(.485+.028j,mid,.015,clr(wood))
    for j,v in enumerate(lobes):
        d=v-mid
        for k in range(2):
            a=split[j+k]
            side=[a]
            for i in range(1,39):
                t=i/39
                p=a+t*(v-a)
                shift=(.115*sin(pi*t**.67)**1.157+uniform(.014,.026)*sin(i*2.114)*sin(pi*t)**.61)*(-1 if k else 1)
                side.append(p+(v-a)/abs(v-a)*1j*shift)
            poly([mid,*side,v],clr((217,127,53),1-.201*k+.103*sin(j)))
    mask=f.image[:,:,3]>0
    x,y=grid(f.N)
    n=fbm(x,y,6,7,989,.646)
    z=noise(x,y,190,250,8642)
    warm=sat(.21+.42*n)
    color=mix(rgb('dc791b'),rgb('ffc640'),warm[:,:,None])
    old=sat((.35-n*.541+z*.077)*.532)
    color=mix(color,rgb('803c20'),old[:,:,None])
    f.image[:,:,:3]=u8(color*(1.+z[:,:,None]*.054)*(.82+.36*f.image[:,:,0:1]/255.))
    for tip in lobes:
        d=tip-mid
        for n in range(20):
            t=n/20
            origin=mid+d*t
            line(origin,origin+d*.05,.0092*(1.-t*.86),clr((244,206,132)))
            for sign in [-1,1]:
                vector=d*angle(sign*uniform(.66,1.23))*uniform(.13,.34)
                line(origin,origin+vector,.00119,clr((224,163,72)))
    f.image[~mask]=0
    finish(34)

def underleaf():
    start(83642)
    def pos(t):
        return complex(.517+.026*sin(t*7.1),.009+.829*t)
    for k in range(24):
        a=k/24
        p=pos(a)
        line(p,pos((k+1)/24),.0096*(1.-.854*a),clr(wood,.836+.314*a))
    for k in range(11):
        t=.171+.77*k/11
        p=pos(t)
        s=1 if k%2 else -1
        tip=complex(s*uniform(.112,.27)*(1.-.651*t),uniform(.041,.137))
        line(p,p+tip,.00488,clr(wood,1.119))
        for m in range(4):
            startPoint=p+tip*(.274+m*.231)
            v=angle(uniform(-.21,.76)+(m%2)*1.14)
            v=complex(s*v.real,v.imag)*uniform(.092,.169)
            c=choice(olive)
            blade(startPoint,v,uniform(.156,.348),c,uniform(.814,1.318),1.73)
    finish(38)
    start(36161)
    spine=lambda t:complex(.51+.037*cos(4.7*t+.64),.008+.876*t)
    for j in range(23):
        line(spine(j/23),spine((j+1)/23),.0167*(1.-j/29),clr(wood,.911))
    for j in range(17):
        t=.062+.903*j/17
        p=spine(t)
        sign=[-1,1][j%2]
        d=complex(sign*uniform(.174,.367)*(1.-.636*t),uniform(.106,.196)*(1.-.437*t))
        c=choice(needle)
        line(p,p+d,.00681,clr(wood,.873))
        for m in range(45):
            q=p+d*R.random()
            size=uniform(.067,.097)
            u=d/abs(d)*size*angle(choice([-1,1])*uniform(.412,1.676))
            base=uniform(.644,1.22)
            poly([q-u*.031j,q+u*.031j,q+u],clr(c,base))
            line(q+u*.413,q+u,.0021,clr(c,base*1.48))
    finish(39)

def generate():
    from hedera import generate as hedera
    hedera()
    underleaf()
    needles(0,3757)
    needles(28,5389)
    twig(1,42777)
    twig(29,8715)
    for i in [6,30,31]:evergreen(i,721+i*193)
    for i in [7,32,33]:hardwood(i,77+i*933)
    carpet()
    shrubs(5)
    shrubs(8)
    maple()
    sheet=Image.new('RGB',(1280,768),'#a99a88')
    for j,i in enumerate([0,28,1,29,11,6,30,31,7,32,33,2,34,5,8]):
        sprite=Image.open(OUT/f'maps/leaf{i}.png').resize((256,256),Image.Resampling.LANCZOS).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        sheet.paste(sprite,(j%5*256,j//5*256),sprite)
    sheet.save(ROOT/'output'/'canopy.jpg',quality=97)

if __name__=='__main__':
    generate()
