"""Stitched travel tack, rolled wool and a shaped medieval saddle."""
from equine import *
J='barrel'
CHEST=0x683e27
BRIDLE=133
BIND=0x98653f
LEAD=0x938778
def shaped(x,p):return math.copysign(abs(x)**p,x)
def braid(f,pts,w,ref,c=BROWN,part=J,h=.0047):
    # A thin flat strap with rounded edges, a raised seam and a turned back.
    path=list(map(V,pts));edge=[];length=[0]
    for i,p in enumerate(path):
        q=path[min(i+1,len(path)-1)]-path[max(0,i-1)]
        face=V(ref(i) if callable(ref) else ref)
        edgeVec=q.cross(face).normalized()
        edge.append((edgeVec,edgeVec.cross(q).normalized()))
        if i:length.append(length[-1]+(p-path[i-1]).length)
    profile=[(-1.,0),(-.877,.77),(0.,1.),(.877,.77),(1.,0),(.94,-1.1),(-.94,-1.1)]
    def point(u,v,i,k):
        a,b=profile[i]
        side,normal=edge[k]
        width=w(v) if callable(w) else w
        return path[k]+side*(width*a)+normal*(h*b)
    f.surface(point,len(profile),len(path)-1,BRIDLE,c,part,closed=True,caps=True,
        uv=lambda u,v,i,k:((1.+profile[i%len(profile)][0])*.5,length[k]))
def boss(f,p,normal,r,j=J,color=GILT):
    rot=V((1.,0,0)).rotation_difference(V(normal)).to_matrix()
    f.ball(p,(r*.46,r,r),GOLD,color,j,9,6,rot=rot)

def pad(f):
    f.group('Woven saddlecloth')
    def panel(u,v,i=0,k=0):
        a=(u-.5)*3.967
        lower=ramp(abs(a),1.4,1.98)
        r=.386+.031*sin(pi*v)-.018*cos(3*pi*v)
        r+=(.006*sin(v*32)+.005*sin(v*24+u*7))*lower
        z=-.395+v*.921
        y=1.207+.379*cos(a)+.046*cos(v*TAU)
        return V((r*sin(a),y-.043*lower*bell(v-.821,.281),z))
    f.surface(panel,34 if f.detail else 17,26 if f.detail else 8,RUG,0xf0bfa5,J,flip=True)
    if not f.detail:return
    for i in [0,1]:
        f.tube([panel(u,i) for u in arc(0,1,36)],.009,LEATHER,BROWN,J,6,ref=(0,0,1))
        f.tube([panel(i,v) for v in arc(0,1,30)],.008,LEATHER,BROWN,J,6)
        f.tube([panel(i,v)+V(((2*i-1)*.003,.016,0)) for v in arc(0,1,30)],.0033,GOLD,BRONZE,J,4)

def saddle(f):
    f.group('Saddle tree, cantle and arched pommel')
    def surface(u,v,i=0,k=0):
        a=2*u-1;b=2*v-1
        w=.262-.043*bell(v-.347,.319)
        z=.244*b+.009
        y=1.656-.151*abs(a)**1.793+.046*b*b
        return V((a*w,y,z))
    f.surface(surface,31 if f.detail else 11,28 if f.detail else 6,LEATHER,0x613b28,J,flip=True)
    for s in [-1,1]:
        # Two curved leather skirts under the seat.
        def skirt(t,a):
            z=.017+.219*cos(a)*t-.041*t*t
            y=1.412+.203*sin(a)*t+.019*sin(a*2.)*t
            x=.425-.136*ramp(y,1.26,1.597)-.063*ramp(y,1.434,1.668)
            x+=.012*(1.-t)+.0036*cos(12.*a)*t
            return V((s*x,y,z))
        f.surface(lambda u,v,i,k:skirt(v,u*TAU),38 if f.detail else 13,11 if f.detail else 4,LEATHER,0x69422b,J,closed=True,flip=s<0,
            uv=lambda u,v,i,k:(.5+v*.471*cos(u*TAU),.5+v*.471*sin(u*TAU)))
        for t,r,m,c in [(1,.009,LEATHER,0x37221a),(.918,.0031,LEATHER,BIND)] if f.detail else []:
            path=[skirt(t,a)+X*(s*.002) for a in arc(0,TAU,47)]
            f.tube(path,r,m,c,J,5)
        for z in [-.204,.169] if f.detail else []:
            boss(f,(s*.406,1.378,z),(s,0,0),.011)
        # Curved leather seat with a raised roll along each end.
        def rail(u,v,i=0,k=0):
            a=2*u-1
            seat=surface(u,.5+s*.5)
            height=(.103 if s==1 else .065)*(1.-abs(a)**2.37)
            return seat+V((a*.048*v,height*v-.0065*sin(v*pi),s*(.042*v+.014*sin(v*pi))))
        f.surface(rail,28 if f.detail else 12,9 if f.detail else 3,LEATHER,0x543126,J,flip=s>0)
        def back(u,v,i,k):
            p=rail(u,1.)
            p.z+=s*.051*sin(pi*v*.58)
            p.y-=.162*v
            return p
        f.surface(back,28 if f.detail else 12,7 if f.detail else 3,LEATHER,0x45291e,J,flip=s>0)
        if not f.detail:continue
        rim=[rail(u,1.) for u in arc(0,1,37)]
        f.tube(rim,.016,LEATHER,0x381e17,J,8,ref=(0,1,0),caps=True)
        f.tube([p+V((0,.012,s*.0086)) for p in rim],.004,GOLD,GILT,J,5,ref=(0,1,0))
        f.tube([rail(u,.67) for u in arc(.01,.99,27)],.0041,LEATHER,BIND,J,5,ref=(0,1,0))
        for i in range(2,len(rim)-1,3):
            p=rim[i]
            boss(f,p+V((0,.008,-s*.013)),(0,.68,-s*.77),.0066)
    # Arched iron stirrup bow and tread, with buckle and sliding leathers.
    for s,k in SIDE:
        u=s*.428;y=.942;z=-.18
        x=V((s,0,0))
        arch=[(u+s*a,y+b,z) for a,b in [(-.089,.011),(-.082,.081),(-.061,.136),(-.021,.173),(0,.175),(.026,.169),(.064,.134),(.083,.082),(.091,.011)]]
        if not f.detail:
            f.tube(arch,.011,IRON,0xb1aa9b,J,4,ref=(0,0,1))
            f.box((u,y,z),(.201,.019,.112),BLACK,0x8e8877,J)
            f.tube([(s*.347,1.492,-.059),(s*.398,1.34,-.119),(u,y+.188,z)],.019,LEATHER,BROWN,J,5)
            continue
        f.tube(spline(arch,3),.0094,IRON,0xb1aa9b,J,7,ref=(0,0,1))
        f.box((u,y,z),(.201,.019,.112),BLACK,0x8e8877,J,bevel=.005)
        for t in [-.04,-.02,0,.02,.04]:f.box((u,y+.009,z+t),(.185,.005,.008),IRON,0xb4ae9d,J)
        f.ring((u,y+.196,z),.031,.023,.007,IRON,LEAD,J,18,5,rot=(0,0,pi/2))
        pts=spline([(.226*s,1.644,.016),(.323*s,1.506,-.049),(.352*s,1.352,-.119),(.363*s,1.236,-.172),(.415*s,1.174,-.181),(u,y+.183,z)],5)
        braid(f,pts,.023,x,0x472119)
        braid(f,[p+x*.011 for p in pts[8:15]],.019,x,0x513020)
        here=pts[11]+x*.018
        f.ring(here,.035,.037,.0049,GOLD,BRONZE,J,15,6,rot=(0,0,pi/2))
        boss(f,pts[13]+x*.017,x,.007)
        for j in [15,16,17]:f.ball(pts[j]+x*.0049,(.0019,.0037,.0033),MATTE,0x190f0c,J,6,4)

def chest(f):
    f.group('Girth and breastplate')
    for s,k in SIDE:
        def path(points):return spline([(s*x,y,z) for x,y,z in points],4)
        collar=path([(.202,1.599,-.169),(.297,1.481,-.371),(.366,1.306,-.593),
                     (.337,1.226,-.709),(.234,1.173,-.846),(.119,1.158,-.913),(0,1.154,-.946)])
        if not f.detail:
            f.tube(collar[::2],.026,LEATHER,0x53291b,J,6)
            for i in [5,9,13,17,21]:
                n=V((s*cos(i*pi/48),0,-sin(i*pi/48)))
                f.ball(collar[i]+.023*n,(.015,.021,.021),GOLD,GILT,J,6,4)
            continue
        normal=lambda i:V((s*cos(i*pi/48),.0,-sin(i*pi/48)))
        braid(f,collar,.033,normal,0x53291b,h=.0082)
        girth=path([(.2,1.557,-.115),(.366,1.386,-.103),(.398,1.136,-.106),(.262,.921,-.123),(0,.823,-.126)])
        braid(f,girth,.044,(s,0,0),0x44261b,h=.0106)
        for k in [5,9,13,17,21]:
            n=normal(k)
            p=collar[k]+n*.0086
            boss(f,p,n,.0224)
            boss(f,p+n*.0093,n,.0123,J,BRONZE)
            for t in [-1,1]:boss(f,p+V((0,.023*t,0)),n,.0039)
    if not f.detail:return
    f.ball((0,1.151,-.957),(.059,.066,.018),GOLD,BRONZE,J,20,11)
    f.ball((0,1.151,-.976),(.032,.041,.013),ENAMEL,0x7e202a,J,18,10)
    f.ring((0,1.151,-.974),.038,.047,.0037,GOLD,GILT,J,22,5,rot=(pi/2,0,0))
    braid(f,spline([(0,1.139,-.949),(0,.996,-.861),(0,.893,-.77),(0,.794,-.545),(0,.821,-.132)],4),.028,(0,-.71,-.707),CHEST,h=.009)


def satchel(f,s,key):
    f.group('Saddle bag '+key)
    N=V((s,0,0))
    z0=.407
    def skin(u,v,i=0,k=0):
        a=u*TAU
        pinch=.085*bell(v-.141,.057)+.052*bell(v-.906,.081)
        w=(1-.431*(max(0,1-v*3.)**3)-.368*v**9.78)*(1-pinch)
        y=1.059+.387*v
        z=z0+.174*w*shaped(sin(a),.577)+.008*cos(4.*a)*(1-v)**4
        x=.379-.026*v+.124*w*shaped(cos(a),.62)+.004*cos(a*6.24+v*9.)+.005*sin(a*4.5-v*13.81)
        return V((x*s,y,z))
    f.surface(skin,34 if f.detail else 13,23 if f.detail else 8,LEATHER,0x5a3623,J,closed=True,caps=True,flip=s>0,
        uv=lambda u,v,i,k:(u*2.13,v*.779))
    if not f.detail:
        for z in [.326,.488]:
            f.box((s*.497,1.276,z),(.027,.25,.042),LEATHER,BROWN,J)
            f.box((s*.512,1.222,z),(.021,.062,.059),GOLD,GILT,J)
        return
    for u in [-.116,.116]:
        path=[skin(u,v)+V((.003*s,0,0)) for v in arc(.03,.921,18)]
        f.tube(path,.0067,LEATHER,0x371d18,J,6)
    f.tube([skin(u,.056) for u in arc(0,1,37)],.0061,LEATHER,BIND,J,6,ref=(0,1,0))
    # A curved flap rolls over the mouth of the bag and follows its body.
    def lid(u,v,i=0,k=0):
        t=u*2-1
        w=.166-.012*v**6
        x=.402+.11*sin(v*pi*.677+.082)+.005*sin(8*t+v*.8)-.029*abs(t)**3
        y=1.411+.048*cos(v*pi*.942)-.125*v**2+.043*abs(t)**3*v**4
        return V((s*x,y,z0+t*w))
    f.surface(lid,26,13,LEATHER,0x6b412c,J,flip=s<0)
    for v,r,c in [(1.,.0075,0x331911),(.955,.0026,BIND)]:
        f.tube([lid(u,v)+N*.002 for u in arc(0,1,24)],r,LEATHER,c,J,6,ref=(1,0,0))
    for i in [-1,1]:
        path=[lid((i+1)*.5,v) for v in arc(0,1,16)]
        f.tube(path,.0066,LEATHER,BROWN,J,5)
        u=.5+.246*i
        p=lid(u,.68)
        z=p.z
        pts=[lid(u,v)+V((s*.006,.008*(1.-v),0)) for v in arc(.43,1.,9)]
        pts+=spline([pts[-1],(.491*s,1.224,z),(.491*s,1.162,z),(.479*s,1.102,z)],3)[1:]
        braid(f,pts,lambda v:.0198*(1-.774*ease((v-.901)*10)),(s,.126,0),0x3f2219)
        for v in [3,6,14]:boss(f,pts[v]+N*.0041,N,.0064)
        path=[(.509*s,1.228+.033*shaped(sin(a),.481),z+.03*shaped(cos(a),.481)) for a in arc(0,TAU,20)]
        f.tube(path,.0049,GOLD,GILT,J,7)
        f.tube([(.508*s,1.228,z-.029),(.508*s,1.228,z+.029)],.0033,GOLD,BRONZE,J,5)
        f.tube([(.509*s,1.238,z),(.514*s,1.198,z)],.0034,GOLD,GILT,J,5)
        braid(f,[(.501*s,1.179,z-.024),(.505*s,1.182,z),(.501*s,1.179,z+.024)],.009,(s,0,0),0x593422)
    p=lid(.5,.741)+N*.0031
    boss(f,p,N,.0271,J,BRONZE)
    f.ring(p+N*.0128,.021,.021,.003,GOLD,GILT,J,18,5,rot=(.01,0,pi/2))
    boss(f,p+N*.0133,N,.0115,J,GILT)

def blanket(f):
    f.group('Rolled travelling cloak')
    def roll(u,v,i=0,k=0):
        x=.805*(v-.5)
        a=u*TAU
        r=.098+.009*cos(11.97*v+.71*cos(a*3.))+ .0042*sin(a*5.9-8.*v)+.003*sin(19*a-17*v)
        r-=.0121*bell(abs(x)-.237,.041)
        return V((x,1.661-.039*(x/.404)**2+r*cos(a),.475+r*sin(a)))
    f.surface(roll,44 if f.detail else 14,33 if f.detail else 9,LINEN,0x445969,J,closed=True,caps=True,uv=lambda u,v,i,k:(u*1.3,v*1.5))
    if not f.detail:
        for s in [-1,1]:
            f.ring((.406*s,1.627,.475),.057,.059,.014,LINEN,0x687d82,J,12,4,rot=(0,0,pi/2))
        for x in [-.237,.237]:f.ring((x,1.649,.475),.101,.103,.014,LEATHER,BROWN,J,12,4,rot=(0,0,pi/2))
        return
    f.tube([roll(.219,v)+V((0,.001,.002)) for v in arc(0,1,36)],.008,LINEN,0x3a474e,J,6,ref=(0,0,1))
    for s,k in SIDE:
        y=1.622;x=.405*s
        for r in [.057,.08]:
            v=.5+s*(.5-r*.625)
            f.tube([roll(u,v) for u in arc(0,1,41)],.0031,LINEN,0x9b7950,J,5)
        # Spiral layers on the ends of the roll are distinct from piping.
        def layer(t):
            a=TAU*(2.973*t+.08)
            r=.013+.078*t
            return V((x+s*.006*sin(t*8),y+r*cos(a),.475+r*sin(a)))
        f.tube([layer(t) for t in arc(0,1,69)],.0097,LINEN,0x586777,J,6,caps=True)
        v=.5+s*.294
        path=[]
        for i in range(41):
            a=TAU*i/40
            path.append(roll(i/40,v)+V((0,.0076*cos(a),.0076*sin(a))))
        braid(f,path,.02,lambda i:(0,cos(TAU*i/40),sin(TAU*i/40)),0x402318)
        p=path[8]
        f.ring(p,.029,.036,.0041,GOLD,GILT,J,18,5,rot=(1.29,0,0))
        for t in [6,10]:boss(f,path[t]+V((0,.002,.005)),(0,.21,1),.0059)
        # Tie the roll down to the rear skirts.
        braid(f,spline([path[18],(s*.269,1.493,.472),(s*.361,1.45,.419),(s*.434,1.456,.414)],3),.018,(s,.42,-.31))

def harness(f):
    pad(f)
    saddle(f)
    chest(f)
    blanket(f)
    for s,k in SIDE:satchel(f,s,k)
