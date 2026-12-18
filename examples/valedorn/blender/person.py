"""Common skeleton in metres. All armour parts share the same anatomical pivots."""
from forge import *
SILVER=0xd7dce2;STEEL_C=0xa6b3be;BLACKENED=0x54616c;RIM=0xe4b569
DARK=0x323338;COPPER=0xae7742;HIDE=0x784837;OX=0x5b392d
WINE=0xa31e2c;RED=0xc73034;NAVY=0x213442;LINK=0x818c99
SIDES=[(-1,'L'),(1,'R')]
def bodyRig(f,cloak=False):
    f.joint('root',[0,0,0])
    f.joint('pelvis',[0,.968,0],'root')
    f.joint('spine',[0,1.084,0],'pelvis')
    f.joint('neck',[0,1.522,0],'spine')
    f.joint('head',[0,1.614,-.012],'neck')
    for s,k in SIDES:
        f.joint('upper.'+k,[s*.244,1.486,0],'spine')
        f.joint('lower.'+k,[s*.295,1.19,-.016],'upper.'+k)
        f.joint('hand.'+k,[s*.313,.944,-.088],'lower.'+k)
        f.joint('thigh.'+k,[s*.115,.95,0],'pelvis')
        f.joint('calf.'+k,[s*.121,.535,-.02],'thigh.'+k)
        f.joint('boot.'+k,[s*.125,.11,.0],'calf.'+k)
    f.joint('blade',[.317,.877,-.121],'hand.R')
    f.joint('scabbard',[-.217,1.108,.03],'pelvis')
    if cloak:
        for a in range(7):f.joint('cape.'+str(a),[0,1.529-a*.179,.173+a*.044],'spine' if a==0 else 'cape.'+str(a-1))
        f.joint('crest',[0,1.918,.045],'head')
def sleeve(f,rows,s,mat,c,j,n=14,**kwargs):
    f.shell([(y,w,d,z,s*x) for y,x,z,w,d in rows],mat,c,j,n,**kwargs)

def longsword(f,hero=True,blade='blade'):
    f.group('Oathkeeper' if hero else 'Sidearm')
    pivot=V((.317,.877,-.121))
    def world(x,y,z):return pivot+V((x,y,z))
    f.transform=world
    j=blade
    a=V((0,0,.169));b=V((0,0,-.069))
    f.tube([a,b],.0201,LEATHER,0x523632,j,12,caps=True)
    if hero:
        for side in (-1,1):
            pts=[(.0195*sin(t),.0195*cos(t),.144-side*.004-(t*.0044)) for t in arc(0,TAU*7.5,104)]
            f.tube(pts,.0019,GOLD,0xb18249,j,4)
    for t in (.147,-.054,-.067,.007):
        f.tube([(0,0,t-.004),(0,0,t+.004)],.023,GOLD,RIM,j,9)
    f.ball((0,0,.19),(.041,.046,.042),GOLD,RIM,j,11,7)
    f.ball((0,0,.224),(.018,.021,.021),BLACK,BLACKENED,j,9,6)
    for s in [-1,1]:
        f.ball((.036*s,0,.189),(.009,.019,.021),ENAMEL,0x18454b,j,8,5)
        # Curved quillons terminate in stylised beaks.
        f.tube([(0,0,-.084),(0,s*.038,-.077),(0,s*.097,-.042),(0,s*.152,-.054),(0,s*.171,-.087)],
            [.029,.022,.012,.019,.003],GOLD,RIM,j,9,caps=True)
        if hero:
            f.ball((0,s*.142,-.052),(.018,.022,.021),BLACK,0x425456,j,8,5)
            f.ball((s*.026,0,-.083),(.011,.02,.022),ENAMEL,0x1d4d57,j,9,6)
    f.ball((0,0,-.081),(.031,.041,.039),GOLD,RIM,j,10,6)
    # Forged diamond section, polished bevels and a narrower central fuller.
    for i in [-1,1]:
        for k in [-1,1]:
            def bladeShape(u,v,ii,jj):
                length=[.091,.187,.211,.878,1.042,1.109 if hero else 1.073][jj]
                width=[.035,.035,.031,.023,.014,.001][jj]*(1 if hero else 1.19)
                return (k*[.008,.009,.003,.00045][ii]*(1.-.52*v),i*width*[0,.28,.77,1.][ii],-length)
            f.surface(bladeShape,3,5,125 if hero else STEEL,0xf5faff,j,flip=i*k>0,smooth=False)
        if hero:
            f.strip([(i*.0099,0,-.126),(i*.0085,0,-.29),(i*.0065,0,-.571),(i*.0057,0,-.802)],[0,.009,0],GOLD,RIM,j,flip=i<0)
    f.transform=None
def glove(f,s,k,armor=True,skin=OX):
    j='hand.'+k
    c=skin
    f.ball((s*.316,.902,-.105),(.049,.074,.061),LEATHER,c,j,12,7)
    for d in range(4):
        z=-.064-d*.025
        a=(s*.338,.883,z)
        b=(s*.335,.842+(.005 if d in (0,3) else 0),z-.006)
        q=(s*.304,.832,z-.01)
        end=(s*.295,.859,z-.022)
        f.tube([a,b,q,end],[.015,.016,.015,.012],LEATHER,c,j,6,ref=(0,0,1),caps=True)
        if armor:
            f.ball(a,(.018,.022,.017),IRON,STEEL_C,j,7,4)
            f.ball(b,(.016,.018,.016),BLACK,BLACKENED,j,7,4)
    f.tube([(s*.298,.932,-.124),(s*.28,.898,-.156),(s*.297,.868,-.16)],.018,LEATHER,c,j,7,caps=True)
    if armor:
        sleeve(f,[(.88,.317,-.106,.054,.069),(.904,.314,-.098,.056,.069),(.932,.313,-.09,.041,.058),(.985,.312,-.08,.056,.07)],s,IRON,SILVER,j,14)
        for t in [.902,.932,.965]:
            f.ring((s*.315,t,-.092),.052,.067,.0035,GOLD,RIM,j,14,5)

def pouch(f,p,j,scale=1,col=HIDE):
    x,y,z=p;s=scale
    f.box((x,y,z),(.083*s,.135*s,.119*s),LEATHER,col,j,bevel=.018)
    side=-1 if x<0 else 1
    f.box((x+side*.033*s,y+.023*s,z),(.041*s,.076*s,.127*s),LEATHER,tint(col,1.3),j,bevel=.014)
    f.box((x+side*.055*s,y-.012*s,z),(.014*s,.076*s,.031*s),LEATHER,OX,j)
    f.ball((x+side*.064*s,y-.018*s,z),(.007*s,.012*s,.012*s),GOLD,RIM,j,7,4)
def belt(f,height,rx,rz,col=OX,armed=True):
    j='pelvis'
    f.shell([(height-.056,rx,rz),(height+.034,rx*.98,rz*.99)],LEATHER,col,j,24,shape=lambda a,k,p:p+V((0,sin(a)*.036,0)),caps=True)
    for i in range(19):
        t=(i+.5)*TAU/19
        p=(rx*sin(t),height-.013+sin(t)*.036,rz*cos(t))
        f.ball(p,(.008,.008,.008),GOLD,RIM,j,6,3)
    if armed:
        for s in [-1,1]:
            f.box((s*.049,height-.009,-rz-.006),(.011,.079,.016),GOLD,RIM,j)
            f.box((0,height-.009+s*.034,-rz-.006),(.105,.012,.016),GOLD,RIM,j)
        pouch(f,(rx+.031,height-.04,.019),j)
        pouch(f,(rx+.007,height-.036,.116),j,.74,0x624438)
def headgear(f,plume=True,rich=True):
    j='head'
    f.group('Visored sallet')
    f.ball((0,1.719,-.028),(.117,.137,.121),BLACK,0x191e20,j,18,12)
    rear=0x90a0aa if rich else 0x907e70
    top=[(1.68,.129,.154,.0),(1.711,.134,.151,-.003),(1.787,.133,.148,-.008),
         (1.832,.123,.133,-.007),(1.871,.095,.113,-.003),(1.901,.059,.081,.011),(1.913,.022,.036,.024),(1.916,.003,.024,.029)]
    def forge(a,k,p):
        v=max(0,cos(a))
        p.z+=v**3*.059*(1-k/7)**3
        p.y-=v**4*.065*(1-k/7)**2
        p.x*=1+.014*cos(10*a)
        return p
    f.shell(top,IRON,rear,j,54,shape=forge,caps=True,uv=lambda u,v,i,k:(u*1.712,v*.711))
    for idx in [0,1,2]:
        y,rx,rz,cz=top[idx]
        edge=[forge(a,idx,V(((rx+.002)*sin(a),y,(rz+.002)*cos(a)+cz))) for a in (arc(-1.969,1.969,25) if idx==2 else arc(-pi,pi,46))]
        f.tube(edge,.004 if idx!=2 else .007,GOLD if rich and idx!=1 else BLACK,RIM if idx!=1 else BLACKENED,j,6,ref=(0,1,0))
    # Helmet comb and tapered nasal spine.
    f.cord([(0,1.786,-.161),(0,1.883,-.098),(0,1.932,.012),(0,1.911,.086),(0,1.851,.146),(0,1.726,.171),(0,1.626,.211)],.011,GOLD if rich else IRON,RIM if rich else BLACKENED,j,8,4)
    profile=[(1.579,.064,.118,-.035),(1.634,.103,.143,-.039),(1.724,.125,.166,-.025),(1.758,.131,.155,-.012)]
    def visor(a,k,p):
        t=max(0,-cos(a))
        p.z-=t**8*.032
        p.y+=.046*(1.-t)
        return p
    from sallet import perforate
    perforate(f,profile,visor,STEEL_C,RIM)
    for k in [0,3]:
        y,rx,rz,cz=profile[k]
        f.tube([visor(t,k,V((rx*sin(t),y,cz+rz*cos(t)))) for t in arc(pi*.45,pi*1.55,28)],.005,GOLD if rich else BLACK,RIM if rich else BLACKENED,j,6,ref=(0,1,0))
    # Black glass sight slit, with independent brow and breathing slots.
    def sight(a,k,p):
        p.z-=max(0,-cos(a))**6*.031
        p.y+=.027*(1+cos(a))
        return p
    f.shell([(1.755,.126,.164,-.011),(1.792,.126,.16,-.009)],MATTE,0x0a0a09,j,28,phase=.61*pi,span=.78*pi,shape=sight)
    f.shell([(1.781,.135,.167,-.012),(1.802,.136,.159,-.007),(1.837,.121,.138,-.009)],IRON,rear,j,28,phase=.56*pi,span=.88*pi,shape=sight)
    # Form a continuous rolled lip over the eyes with a reinforced centre.
    brow=[(0,1.785,-.216),(.031,1.788,-.206),(.062,1.791,-.177),(.109,1.804,-.117),(.128,1.793,-.038)]
    brow=[(-x,y,z) for x,y,z in reversed(brow[1:])]+brow
    f.cord(brow,.0093,IRON,SILVER,j,10,4,ref=(0,1,0),caps=True)
    f.cord([(x,y+.004,z-.008) for x,y,z in brow],.00194,GOLD,RIM,j,5,5,ref=(0,1,0))
    for s in [-1,1]:
        f.ball((s*.132,1.741,-.015),(.018,.035,.036),GOLD if rich else IRON,RIM if rich else BLACKENED,j,10,6)
        f.ball((s*.146,1.741,-.015),(.009,.019,.019),BLACK,0x625846,j,9,4)
        for a in arc(.11,1.31,5):
            f.ball((.137*sin(a)*s,1.748,.152*cos(a)+.002),(.005,.005,.005),GOLD,RIM,j,6,4)
    spine=[(0,1.581,-.187),(0,1.635,-.217),(0,1.708,-.228),(0,1.739,-.218),(0,1.764,-.206),(0,1.785,-.214),(0,1.797,-.21),(0,1.825,-.185),(0,1.835,-.168),(0,1.841,-.15),(0,1.863,-.127)]
    f.cord(spine,.00548,GOLD if rich else IRON,RIM if rich else BLACKENED,j,8)
    f.ball((0,1.799,-.215),(.013,.02,.0084),GOLD,RIM,j,12,9,rot=(-.58,0,0))
    f.ball((0,1.803,-.222),(.007,.012,.0038),ENAMEL,0x285054,j,11,9,rot=(-.58,0,0))
    for s in [-1,1]:
        # A branching damascened band sweeps back above the eye slit.
        branch=[(.004,1.796,-.214),(.028,1.802,-.203),(.051,1.813,-.179),(.079,1.813,-.148),(.113,1.823,-.091)]
        f.cord([(x*s,y,z) for x,y,z in branch],.00192,GOLD,RIM,j,5,5)
        for off in [1,2,3]:
            x,y,z=branch[off]
            f.cord([(x*s,y,z),((x-.003)*s,y+.009,z+.008),((x+.003)*s,y+.016,z+.018)],.00143,GOLD,RIM,j,4,4)
    if not plume:return
    f.group('Horsehair crest')
    f.shell([(1.904,.034,.052,.042),(1.933,.032,.042,.042),(1.974,.048,.046,.045)],GOLD,RIM,j,14,caps=True)
    rng=random.Random(721)
    centers=[(0,1.953,.043),(.011,2.012,.099),(.009,2.025,.181),(-.014,1.993,.252),(-.039,1.928,.321),(-.053,1.844,.377),(-.079,1.761,.409)]
    pts=spline(centers,3)
    for k in range(78):
        off=V((rng.uniform(-.043,.042),rng.uniform(-.036,.029),rng.uniform(-.026,.025)))
        j='crest'
        path=[];radii=[]
        for i,v in enumerate(pts):
            t=i/(len(pts)-1)
            path.append(v+off*(.43+1.21*t)+V((t*.019*cos(k+t*8),.035*t*sin(k+t*4),.014*t*sin(k))))
            radii.append(.000631+.009*max(0,sin(t*pi))**.74*(1-t*.4))
        if k<9:f.tube(path,radii,HAIR,rng.choice([0x8b101b,0xc11e27,0x761522,0xb21c2b,0x961728]),j,5,wind=lambda u,v,i,k:-v*.83)
        path=[v+V((sin(k)*.011,cos(k)*.014,.008*sin(k*.31))) for v in path]
        last=(path[-1]-path[-2]).normalized()
        path.extend([path[-1]+last*.044,path[-1]+last*rng.uniform(.12,.17)])
        def strand(i):
            t=i/(len(path)-1)
            return V((.034*cos(k),.016*sin(k),.023*cos(k)))*(.32+sin(t*pi)**.7)
        f.strip(path,strand,MANE,rng.choice([0xe5372d,0xb62220,0x991c29,0xff4431,0xa51821]),j,
                wind=lambda u,v,i,k:-v*.89,ao=lambda u,v,i,k:.56+.42*ease(v*4))
        if k%3==0:
            tuft=[p+V((off.x*.186,off.y*.27+.006,off.z*.31)) for p in path[::2]]
            f.tube(tuft,[lerp(.00146,.00026,i/(len(tuft)-1)) for i in range(len(tuft))],
                   HAIR,rng.choice([0xaf201f,0xeb5041,0xbd3831]),j,3,wind=lambda u,v,i,k:-v*.9)
