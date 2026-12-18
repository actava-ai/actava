"""Guide-curve grooms. Build tapered ellipses in a transported frame, with
fibres running along the V coordinate. Tips and strays follow the guide."""
from forge import *
GROOM=117

def tress(f,guide,width,rng,kind=67,ref=None,col=None,lift=.00171,steps=3,part='head'):
    # Curved hair cards in an approximately transported tangent frame.
    # The centre of each card stands just proud of the solid volume.
    pts=spline(guide,steps) if steps>1 else list(map(V,guide))
    offsets=[]
    previous=None
    twist=rng.uniform(-.283,.281)
    for i,p in enumerate(pts):
        t=i/(len(pts)-1)
        tangent=(pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)]).normalized()
        out=(p-V((0,1.744,-.006))).normalized() if ref is None else V(ref).normalized()
        side=tangent.cross(out)
        if previous is not None:
            if side.dot(previous)<0:side=-side
            carry=previous-previous.dot(tangent)*tangent
            side=carry*.76+side*.24
        side.normalize()
        normal=side.cross(tangent)
        if normal.dot(out)<0:normal=-normal
        radius=(width(t) if callable(width) else width)*(.934+.11*sin(t*3.8))
        offsets.append((side*radius,normal,twist*radius*(.176+t)))
        previous=side
    def pt(u,v,i,k):
        side,normal,lean=offsets[k]
        x=2*u-1
        offset=lift*(.546+sin(v*pi)*.51)-.336*side.length*x*x+lean*x
        return pts[k]+side*x+normal*offset
    dye=col if col is not None else tint(f.hair,rng.uniform(.876,1.193))
    f.surface(pt,4,len(pts)-1,kind,dye,part,ao=lambda u,v,i,k:.744+.246*ease(v*3))

def lock(f,guide,width,depth,rng,col=None,segments=7,steps=3,strays=0,ref=None,part='head'):
    path=spline(guide,steps) if steps>1 else list(map(V,guide))
    widthAt=lambda t:width(t) if callable(width) else width*(.061+.93*sin((t*.81+.13)*pi)**.466)*(1.-.966*ease((t-.758)*4.12))
    frames=[]
    previous=None
    for i,p in enumerate(path):
        u=i/(len(path)-1)
        direction=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        out=(p-V((0,1.741,-.006))).normalized() if ref is None else V(ref).normalized()
        side=direction.cross(out)
        if side.length<.16:
            side=previous.copy() if previous is not None else direction.cross(V((1.,.06,0.)))
        if previous is not None:
            # Parallel transport avoids a sudden half-turn at a tightly bent tip.
            transport=previous-direction*previous.dot(direction)
            if transport.dot(side)<0:side=-side
            side=transport*.719+side*.281
        side.normalize()
        previous=side
        frames.append((side*widthAt(u),side.cross(direction)*widthAt(u)*depth))
    phase=rng.uniform(0,1)
    # Keep a consistent density in millimetres over thick locks, fine
    # strands, and the small hairs growing along a lip.
    turn=rng.uniform(.81,1.14)
    stretch=clamp(TAU*widthAt(.383)*turn/.177,.034,1.7)
    fall=clamp(sum((a-b).length for a,b in zip(path,path[1:]))/.236,.21,2.18)
    def surface(u,v,i,k):
        lateral,normal=frames[k]
        a=u*TAU+.382*sin(6*v+phase*9)
        rough=1.+.083*sin(a*3+phase*19+v*3.3)
        return path[k]+rough*(lateral*sin(a)+normal*cos(a))
    color=col if col is not None else tint(f.hair,rng.uniform(.81,1.19))
    f.surface(surface,segments,len(path)-1,GROOM,color,part,closed=True,
        uv=lambda u,v,i,k:(phase+u*stretch,phase*.384+v*fall),
        ao=lambda u,v,i,k:.72+.237*ease(v*6)+.029*cos(u*TAU))
    if strays and f.idx in (0,3,4,20,24) and 15<=len(path)<=38:
        tuft=[p+frames[k][1]*.984 for k,p in enumerate(path)]
        # Derive seeds locally so the underlying volume is invariant.
        h=random.Random(int(phase*35769012))
        tress(f,tuft,lambda t:.00217+widthAt(t)*1.17,h,67 if strays>2 else 68,ref,color,.00123,1,part)
    for i in range(strays):
        radius=rng.uniform(1.014,1.323)
        angle=rng.uniform(-1.61,1.61)
        turn=rng.uniform(-.362,.362)
        roots=rng.uniform(.051,.31)
        curve=[]
        for k in range(0,len(path),2):
            t=k/(len(path)-1)
            a=angle+t*turn
            l,n=frames[k]
            vol=radius*ease(t*15+roots)*(1.+.126*sin(11*t+i))
            curve.append(path[k]+vol*(l*sin(a)+n*cos(a))+n.normalized()*(.00127*t))
        f.tube(curve,rng.uniform(.000136,.000446),GROOM,tint(color,rng.uniform(.831,1.216)),part,3)

def hairline(f):
    rng=random.Random(17862+f.idx*811)
    j='head'
    long=f.hat in ('plait','braids')
    high=f.idx in (0,3,4,20,24)
    strand=random.Random(89326+f.idx*3712)
    if not f.detail or f.hat not in ('crop','plait','braids'):
        n=23 if f.detail else 15 if f.middle else 9
        if f.middle and (long or f.hat=='crop'):
            f.shell([(1.765,.091,.123,-.006),(1.793,.098,.125,-.008),(1.852,.078,.094,.003),(1.875,.026,.043,.014)],
                GROOM,f.hair,j,24,caps=True,shape=lambda a,k,p:p+V((0,-.077*ease((abs(a-pi)-.57)*1.168)*max(0,1.-k*.58),0.)))
            for s in (-1,1):
                for k in range(5):
                    u=k/4
                    guide=[(.01,1.769+u*.08,-.117+u*.061),(.059*s,1.787+u*.053,-.103+u*.058),
                           (.089*s,1.744+u*.067,-.06+u*.065),(.095*s,1.68+u*.044,.007+u*.067),
                           (.079*s,1.626,.057+u*.029)]
                    lock(f,guide,.024,.669,rng,segments=5,steps=2)
                if long:
                    f.tube([(.084*s,1.782,-.019),(.098*s,1.697,.038),(.124*s,1.59,.103),(.12*s,1.514,.14),(.116*s,1.478,.166)],
                        [.018,.041,.036,.019,.004],GROOM,f.hair,j,8)
            f.ball((0,1.74,.057),(.094,.127,.091),GROOM,tint(f.hair,.89),j,13,8)
            return
        f.ball((0,1.774,.007),(.094,.094,.108),GROOM,tint(f.hair,.864),j,n,9 if f.detail else 4)
        def aroundEar(h,z):
            return ease((.046-abs(z+.013))/.023)*ease((.055-abs(h-1.678))/.021)
        def edge(a,k,p):
            p+=V((.004*cos(a*7),.007*sin(a*9+k),.003*sin(a*8)))
            p.x-=.023*aroundEar(p.y,p.z)*sin(a)
            return p
        f.shell([(1.616 if f.hat=='coif' else 1.597,.063,.068,.014),(1.634,.086,.083,.01),(1.679,.094,.096,.003),
                (1.713,.095,.102),(1.771,.095,.112)],GROOM,f.hair,j,n,phase=-1.926,span=3.852,shape=edge)
        if long:
            for s in (-1,1):
                f.ball((s*.078,1.665,.079),(.042,.14,.046),GROOM,f.hair,j,7,4)
        if f.detail and f.hat in ('bonnet','straw','cap'):
            for s in (-1,1):
                # The cap covers the roots. Fine curls feather the cut edge
                # of the undercoat behind the ears.
                for i in range(25):
                    a=.79+1.78*(i+strand.random())/25
                    w=strand.uniform(.008,.014)
                    guide=[]
                    for k in range(6):
                        t=k/5
                        b=a+t*.27+.054*sin(t*5+i)
                        x=.096*sin(b)+.005*sin(4*t+2*i)
                        h=1.771-.142*t+.034*ease((1.74-a)*3.24)*t+.012*cos(i)*t
                        z=-.106*cos(b)+.012*t-.0052*sin(4*t+i)
                        x-=.031*aroundEar(h,z)
                        guide.append(V((x*s,h,z)))
                    tress(f,guide,w,strand,67,(sin(a)*s,0,-cos(a)),lift=.0025,steps=2)
        return
    frame=1. if f.female else 1.052
    part=-.016 if f.job=='captain' else .029 if f.idx==3 else .013
    base=f.hair
    shade=tint(base,.668)
    f.ball((0,1.78,.011),(.094*frame,.092,.105),GROOM,shade,j,31 if high else 19,15)
    f.shell([(1.601,.062,.041,.042),(1.652,.089,.071,.031),(1.714,.093,.092,.011),
        (1.781,.092,.099,.005),(1.816,.077,.088,.003)],GROOM,tint(base,.792),j,23,phase=-1.884,span=3.768)
    # Fill the skin beneath the roots while keeping the temples exposed.
    def widow(a,k,p):
        p.y-=.044*ease((abs(pi-a)-.76)*1.22)*max(0,1-k*.245)
        p.y+=.0036*cos(8*a+.4)*(1.-k*.171)+.0014*cos(15*a+.7)
        if k==0:p.y+=.006
        return p
    f.shell([(1.767,.086,.112,-.01),(1.785,.094,.121,-.008),(1.801,.092,.113,-.006),
        (1.827,.083,.099,-.003),(1.852,.064,.082,.002),(1.865,.043,.066,.006),(1.874,.02,.039,.008)],
        GROOM,tint(base,.699),j,36,shape=widow,caps=True)
    for s in (-1,1):
        def pt(x,y,z):return V((x*s*frame,y,z))
        def start(x,y,z):return V((part+x*s,y,z))
        # Locks are rooted along an eccentric parting, sweeping from the
        # frontal hairline towards the nape along the surface of the cranium.
        if high:
            flyaways(f,s,part,frame)
            edge=random.Random(1142+f.idx*317+s*419)
            # Continue the swept wave up to the part to cover the crown.
            for m in range(15):
                t=m/14
                x=part*(1.-t*.66)
                a=.267+t*1.44
                z=-.119*cos(a)-.006
                y=1.761+.116*sin(a)
                u=edge.uniform(-.0051,.0031)
                path=[(x,y,z),pt(.023+s*x,y+.008-.009*t,z-.004+.014*t),
                    pt(.039+s*x*.61,y+.014-.016*t,z+.007+.016*t),
                    pt(.059,y+.005-.024*t,z+.014+.016*t),
                    pt(.084,y-.019-.028*t,z+.04+.014*t),
                    pt(.095,y-.061-.03*t,z+.059+.006*t)]
                path=[(i,h+u,k+u) for i,h,k in path]
                tress(f,path,edge.uniform(.0086,.0159),edge,67,lift=.0031)
                if m%3==0:
                    lock(f,path,.0079,.628,edge,steps=3,segments=6,strays=1)
            for n in range(28):
                u=(n+edge.random())/28
                x=lerp(part,.078*s,u)
                y=1.7679+.00647*sin(u*5.36)+edge.uniform(-.0037,.0013)-.0131*ease((u-.761)*4.91)
                c=f.faceDepth(x,y)
                dx=s*edge.uniform(.009,.028)
                across=x+dx
                bend=-.0021+.021*ease(u)
                guide=[(x,y+.0008,c+.00159),
                       (x+dx*.26,y+.0074,c-.0049+.439*bend),
                       (across,y+.0171,c-.0066+bend),
                       (x+dx*1.31,y+.024,c+.0132+bend)]
                tress(f,guide,edge.uniform(.00363,.0071),edge,68,(s*u,.11,-1.),lift=.0013,steps=3)
            for n in range(10):
                t=edge.uniform(-.009,.004)
                u=edge.uniform(-.003,.003)
                guide=[pt(.043,1.779,-.113+t),pt(.061,1.756+u,-.104+t),
                       pt(.074,1.741+t,-.087+t),pt(.082+u,1.708,-.068+t),
                       pt(.089+u,1.679+t,-.041+t),pt(.076+t,1.634+u*4,-.057+t)]
                tress(f,guide,.00618,edge,68,(s,0,-.57),lift=.00176)
            for k in range(24):
                u=rng.uniform(-1,1)
                rise=rng.uniform(.001,.011)
                guide=[start(-.003,1.767+.003*u,-.124+rise*.24),
                    start(.004,1.778+.006*u,-.128+rise*.34),
                    start(.022,1.792+.012*u,-.126+rise*.561),
                    pt(.057,1.795+.017*u,-.111+rise),pt(.082,1.766+.014*u,-.081+rise),
                    pt(.091,1.733+.03*u,-.056+rise)]
                lock(f,guide,rng.uniform(.0012,.0042),.66,rng,segments=5,steps=4,strays=1,ref=(s*.43,.36,-1.))
            for k in range(21):
                u=rng.uniform(-1,1)
                a=rng.uniform(-.003,.0043)
                guide=[start(-.0008,1.765+.002*u,-.121),start(.013,1.769+.002*u,-.128+a),
                    start(.034,1.781+.012*u,-.122+a),pt(.071,1.761+.008*u,-.095+a),
                    pt(.086,1.726+.011*u,-.073+a),pt(.089,1.683+.02*u,-.047+a)]
                lock(f,guide,rng.uniform(.00017,.00076),.726,rng,segments=3,steps=4)
        count=15 if high else 7
        for i in range(count):
            u=i/(count-1)
            a=1.433*u+.163
            z=-.112*cos(a)+.003
            y=1.747+.109*sin(a)
            x=part*(1-.561*u)
            volume=rng.uniform(.0092,.0181) if high else rng.uniform(.0134,.0224)
            guide=[(x,y,z),(x*.68+.029*s,y+.02-.023*u,z-.007+.027*u),
                pt(.057+.008*u,y+.014-.026*u,z+.013),pt(.081+.006*u,y-.006-.033*u,z+.037),
                pt(.092,y-.036-.037*u,z+.062),pt(.096-u*.034,y-.058-.056*u,min(.102,z+.103)),
                pt(.082-u*.056,1.661+.023*u,.078+.032*u)]
            lock(f,guide,volume,.627,rng,segments=8 if high else 6,steps=4 if high else 2,strays=3 if high else 0)
        # Hair at the temples, with uneven short strands at the hairline.
        for i in range(13 if high else 6):
            u=rng.uniform(-1.,1.)
            v=rng.uniform(-1.,1.)
            volume=rng.uniform(.00329,.00824)
            guide=[start(.003,1.769+.007*u,-.111+.004*v),
                start(.019,1.782+.009*u,-.118+.004*v),
                pt(.052,1.781+.011*u,-.106+.005*v),pt(.069+.003*v,1.76+.021*u,-.091+.007*v),
                pt(.081+.007*v,1.74+.013*u,-.069+.008*v),
                pt(.091+.007*v,1.708+.02*u,-.043+.009*v),pt(.091+.009*v,1.684+.015*u,-.02+.008*v)]
            lock(f,guide,volume,.529,rng,segments=6,steps=3 if high else 2,strays=2 if high else 0,ref=(s*.47,0,-.8))
        # Fine wisps across the temples. They sweep clear of the cheek plane.
        for i in range(16 if high else 4):
            w=rng.uniform(-1,1)
            depth=rng.uniform(-.006,.009)
            guide=[pt(.069,1.777,-.082+depth),pt(.08+.002*w,1.742,-.075+depth),
                   pt(.089+.003*w,1.705,-.052+depth),pt(.085+w*.005,1.672,-.047+depth),
                   pt(.08+w*.004,1.627+.032*w,-.056+depth)]
            lock(f,guide,rng.uniform(.000318,.00132),.69,rng,segments=4,steps=3 if high else 2)
        for i in range(8 if high else 5):
            t=i/7.
            guide=[pt(.022,1.839,.022),pt(.047,1.818,.057),pt(.057*(1.-t),1.756,.103),
                pt(.037+.038*t,1.694,.107),pt(.084*t,1.624,.081),pt(.093*t,1.542+.057*t,.067)]
            lock(f,guide,.0264,.698,rng,segments=9 if high else 7,steps=4 if high else 3)
            for q in range(5 if high else 2):
                nape=[]
                shift=strand.uniform(-.016,.018)
                wave=strand.uniform(-.008,.008)
                for k,p in enumerate(guide):
                    exterior=V((s*1.163*t,.004,1.-t*.512)).normalized()
                    node=p+exterior*(.0182+strand.uniform(-.002,.0048))
                    node.z-=.009*ease((k-3)*.5)
                    node.y+=wave+(.011*shift-.0038)*k
                    node.x+=shift*(1.-t*.731)
                    node.z+=shift*t*.933
                    nape.append(node)
                tress(f,nape,strand.uniform(.009,.022),strand,68 if q%3==2 else 67,exterior,lift=.00263,steps=3)
        if not long:continue
        # Three-strand braid with tightened ends, twisting into a metal tie.
        for k in range(3):
            guide=[]
            for t in arc(0,1,123 if high else 69):
                a=t*28.274+k*TAU/3
                x=.092+.028*t+.0141*cos(a)*(1.-t*.44)
                z=.019+t*.113+.0091*sin(2*a)
                guide.append(pt(x,1.743-t*.226,z))
            lock(f,guide,lambda v:.012411-.0047*v,.909,rng,steps=1,segments=10 if high else 7,strays=2 if high else 0,ref=(s,0,.08))
            for m in range(1 if high else 0):
                for start in range(4,len(guide)-20,16):
                    fly=[p+V((s*.0104,.00071,-.00273+.00107*sin(i))) for i,p in enumerate(guide[start:start+22:2])]
                    tress(f,fly,.0065,strand,68,(s,0,-.21),lift=.0019,steps=2)
        f.ring((s*.123,1.526,.131),.018,.018,.0046,GOLD,0xd6ad69,j,14,5)
        for i in range(6):
            u=rng.uniform(-1.,1.)
            guide=[pt(.123,1.531,.134),pt(.126+u*.008,1.498,.159),pt(.116+u*.015,1.469+.024*u,.173)]
            lock(f,guide,.006,.86,rng,segments=5,steps=3)


def beard(f):
    if f.female or f.hat in ('cap','mask','kettle','spikes'):return
    r=random.Random(73864+f.idx)
    j='head'
    high=f.idx in (3,20)
    span=(.0201 if f.idx==3 else .035) if f.hat=='crop' else .108 if f.hat=='straw' else .054
    if not f.detail:
        def shape(a,k,p):
            u=abs(a-pi)
            if k==4:p.y+=.067*ease(u*.667)-.019*max(0,cos(u*4.2))**2
            if k==3:p.y-=.011*max(0,cos(u*4.2))**2
            return p
        if f.middle:
            for s in [-1,1]:
                f.tube([(.003*s,1.639,-.139),(.017*s,1.635,-.141),(.033*s,1.616,-.132)],.00829,GROOM,f.hair,j,5)
        f.shell([(1.587-span,.027,.033,-.102),(1.572,.059,.048,-.091),(1.589,.071,.079,-.068),
                (1.618,.079,.089,-.043),(1.638,.084,.098,-.028)],GROOM,tint(f.hair,.846),j,17 if f.middle else 9,shape=shape,phase=1.286,span=TAU-2.572)
        return
    # The jaw hairs emerge from the actual cheek and follow the meridians
    # of the chin before curling under. Move these with the lips in speech.
    def whiskers(u,v,i,k):
        return (j,'jaw',.04+.931*ease(v*2.8))
    def flow(t):
        a=t*1.495
        x=sin(a);z=cos(a);m=abs(t)
        y=1.608+.054*ease((m-.165)*1.34)+.014*ease((m-.781)*4)
        y+=.0026*cos(x*7)+.0014*cos(t*16.8)
        width=f.faceWidth(y)
        start=x*width*.98
        skin=f.faceDepth(start,y)
        tip=1.59-span+(.024+span*.811)*(m**1.7)+.0028*sin(a*5)
        turn=.013 if f.idx==3 else .009
        y1=y-.0066
        x1=x*f.faceWidth(y1)*.983
        z1=f.faceDepth(x1,y1)-.00214*z
        y2=lerp(y1,1.6+.033*m**1.5,.532)
        x2=x*f.faceWidth(y2)*.986
        z2=f.faceDepth(x2,y2)-.00589*z
        return list(map(V,[
            (start,y,skin+.00189),
            (x1+.00166*x,y1,z1),
            (x2+.00462*x,y2,z2),
            (x*.08,1.598+.034*m**1.51,-.029-.106*z),
            (x*.076,1.589+.024*m**1.43,-.04-.096*z),
            (x*.067,lerp(1.58,tip,.66)+.011*m,-.047-.087*z),
            (x*.06,tip,-.059-(.074-turn)*z),
            (x*.051,tip+.008,-.046-.051*z),
            (x*.034,tip+.022,-.031-.023*z)]))
    meridians=[spline(flow(a),2) for a in arc(-1.,1.,46)]
    f.surface(lambda u,v,i,k:meridians[i][k],46,len(meridians[0])-1,
        GROOM,tint(f.hair,.842),whiskers,uv=lambda u,v,i,k:(u*2.7,v*.623))
    for s in (-1,1):
        def p(x,y,z):return V((x*s,y,z))
        # Upper lip. A narrow gap at the philtrum, finer ends over the
        # corners of the mouth. Start the fine array ahead of the bulk.
        for i in range(43 if high else 24):
            u=(i+r.random())/(43 if high else 24)
            root=.00024+.025*u
            y=1.643-.0061*ease(u)+r.uniform(-.00134,.00143)
            depth=f.faceDepth(root*s,y)
            end=.014+.0226*u**.692+r.uniform(-.001,.001)
            drop=.006+.0248*u**1.31+r.uniform(-.002,.002)
            x=lerp(root,end,.224)
            q=r.uniform(-.00231,.00163)
            guide=[p(root,y,depth+.00173),p(x,y-.00197,f.faceDepth(x*s,y-.00197)-.00151),
                p(lerp(root,end,.51),y-.00334,-.142+.0068*u+q),
                p(end*.948,1.638-.0119*u,-.144+.0079*u+q),
                p(end,1.636-drop,-.139+.009*u+q)]
            w=r.uniform(.00058,.00126) if high else r.uniform(.00097,.00171)
            lock(f,guide,w,.813,r,segments=5,steps=2,ref=(s*.14,0,-1))
            strand=tint(f.hair,r.uniform(1.,1.463))
            tress(f,guide,r.uniform(.00271,.0058),r,67,(s*.24,0,-1.),strand,lift=.00284,steps=2)
            if i%3==0:
                tress(f,guide,.00341,r,68,(s*.33,0,-1),strand,lift=.00324,steps=2)
        count=81 if high else 46
        for i in range(count):
            t=(i+r.random())/count
            guide=flow(t*s)[:7]
            normal=V((sin(t*1.5)*s,-.157,-cos(t*1.5)))
            side=V((-cos(t*1.5),0.,-sin(t*1.5)*s))
            noise=r.uniform(-.0014,.00381)
            wander=r.uniform(-.0034,.0036)
            for k in range(len(guide)):
                weight=ease(k*.318)
                guide[k]+=normal*((noise+r.uniform(-.0029,.0024))*weight)+side*(wander*k*.361)
                guide[k].y+=weight*r.uniform(-.004,.0039)
            guide[0].y+=r.uniform(.0003,.006)
            guide[0].z=f.faceDepth(guide[0].x,guide[0].y)+.00303
            guide[-1].y-=r.uniform(.002,.0141)
            w=r.uniform(.00149,.00319) if high else r.uniform(.00231,.00356)
            col=tint(f.hair,r.uniform(.764,1.18))
            radius=lambda t:w*(.046+.961*ease(t*3.98))*(1-.977*ease((t-.69)*3.19))
            lock(f,guide,radius,.647,r,col,segments=5,steps=2,strays=1 if high else 0,ref=normal,part=whiskers)
            tress(f,guide,lambda t:w*(1.83+1.163*ease(t*5)),r,69,normal,col,lift=.00411,steps=2,part=whiskers)
            if high:
                # Wisps and flecks, including silver at the keeper's jaw.
                grey=f.idx==20 and r.random()<.09
                wisp=0xb9a892 if grey else tint(col,r.uniform(1.04,1.36))
                edge=[q+normal*(.002+.0011*i)+side*r.uniform(-.0016,.0019) for i,q in enumerate(guide)]
                tress(f,edge,r.uniform(.0039,.0081),r,68,normal,wisp,lift=.0013,steps=2,part=whiskers)
        # Sideburns grow downwards and blend into the thinner cheek hairs.
        for i in range(19 if high else 6):
            q=r.uniform(-.005,.003)
            guide=[p(.071+q,1.761,-.054),p(.082+q,1.725,-.049),p(.084+q,1.692,-.042+q),p(.087+q,1.662,-.044+q),
                   p(.083+q,1.637,-.053+q),p(.074,1.601,-.074)]
            lock(f,guide,.00462,.613,r,segments=5,steps=2,strays=1 if high else 0,ref=(s,0,-.36))
            tress(f,guide,.00844,r,68 if i%2 else 69,(s,0,-.4),lift=.0053,steps=2)
        # Short stubble above the jawline. Bury the proximal point in skin.
        for i in range(224 if high else 127):
            t=r.uniform(.192,.941)
            q=flow(t*s)[0]
            q.y+=r.uniform(.001,.014)*r.uniform(.27,1)
            normal=V((sin(t*1.52)*s,-.193,-cos(t*1.52)))
            q.z=f.faceDepth(q.x,q.y)
            q-=normal*.000217
            a=r.uniform(.388,1.241)
            b=q+V((s*.00031,-.00224,0))*a+normal*.0013
            c=q+V((s*.00091,-.00634,0))*a+normal*.00214
            f.tube([q,b,c],[.000152,.000263,.000042],GROOM,tint(f.hair,r.uniform(.793,1.27)),j,3)
            if i%5==0:
                path=[q,b,c,c+V((s*.0016,-.00764,0))+normal*.00221]
                tress(f,path,r.uniform(.00181,.00477),r,68,normal,lift=.0011,steps=2)

def flyaways(f,s,part,frame):
    """Tapered individual strands along the parting and the temple.
    The roots start inside a lock and loop back down into the main groom.
    A few longer hairs escape the metal band and curl over the cheek.
    """
    r=random.Random(456793+f.idx*2054+146*s)
    def filament(guide,width,normal=None,factor=1.,steps=4):
        curve=spline(guide,steps)
        rims=[]
        phase=r.uniform(0,6.283)
        for k,p in enumerate(curve):
            t=k/(len(curve)-1)
            tang=(curve[min(len(curve)-1,k+1)]-curve[max(0,k-1)]).normalized()
            n=(p-V((0,1.733,-.002))).normalized() if normal is None else V(normal)
            cross=n.cross(tang).normalized()
            side=cross*(width*(.09+.958*sin(pi*(.17+.83*t))**.564))
            center=p+cross*(.000749*t*sin(t*16.87+phase))
            rims.append((center-side,center+side))
        tinting=tint(f.hair,factor*r.uniform(.612,1.406))
        f.surface(lambda u,v,i,k:rims[k][i],1,len(curve)-1,GROOM,tinting,'head',
                  ao=lambda u,v,i,k:.698+.294*ease(v*5.1),
                  uv=lambda u,v,i,k:(u*.0082+phase,v*.674))
    def p(x,y,z):return V((x*frame*s,y,z))
    for i in range(71):
        t=r.random()
        x=part*(1.-t*.66)+r.uniform(-.0027,.0027)
        a=.113+1.447*t
        dz=-cos(a)*.119-.006
        y=1.755+sin(a)*.116
        w=r.uniform(.0036,.0128)
        h=r.uniform(-.006,.0057)
        bias=r.uniform(.66,1.1)
        line=[(x,y,dz+.0003),p(.018*bias+s*x,y+w+.003+h,dz-.0073+.009*t),
            p(.039*bias+s*x*.55,y+w+.013+h-.011*t,dz-.003+.012*t),
            p(.066,y+w-.012*t+h,dz+.011+.016*t),
            p(.087,y-.016-.031*t+h,dz+.026+.014*t),
            p(.097,y-.053-.042*t,dz+.062)]
        filament(line,r.uniform(.000078,.000168))
    # A fine fringe along the temple spanning the cheek and ear.
    for k in range(6):
        u=r.uniform(.16,.87)
        x=lerp(.048,.082,u)
        y=1.76+r.uniform(-.018,.029)
        drift=r.uniform(-.001,.011)
        z=-.083-.031*(1-u)
        length=r.uniform(.082,.129)
        guide=[p(x,y,z+.004),p(.075+drift*.64,y-.017,z-.005),
               p(.079+drift,y-.034,z+.004),p(.091+drift*.7,y-.061,z+.027),
               p(.086+drift*.7,y-.079,z+.037),p(.081+drift,y-length,z+.047)]
        if k<4:tress(f,guide,.00314,r,68,(s*.59,.12,-.73),lift=.0008,steps=4)
        for n in range(8):
            path=[q+V((r.gauss(0,.00162),r.gauss(0,.002),r.gauss(0,.00196))) for q in guide]
            filament(path,r.uniform(.000061,.000178),(s*.591,.213,-.781),factor=.94,steps=3)
    # Looser curls distinguish the characters on the two sides of a part.
    short=f.job=='smith'
    for j in range(3 if not short else 1):
        w=r.uniform(-.004,.004)
        z=r.uniform(-.004,.004)
        h=r.uniform(-.009,.009)
        strand=[p(.068+w,1.772+h,-.092+z),p(.069+w,1.751+h,-.109+z),
                p(.071+w,1.726+h,-.104+z),p(.079+w,1.704+h,-.088+z),
                p(.078+w,1.679+h,-.078+z),p(.073+w,1.652+h,-.084+z),
                p(.076+w,1.639+h,-.086+z)]
        if short:strand=strand[:4]
        if j==0 or (s==1 and j==1):
            for lift in [-.00021,.00032]:
                tress(f,strand,.00383,r,68,(s*.473,0,-.873),lift=lift,steps=3)
        for i in range(14 if j==0 else 9):
            curl=r.uniform(-.00283,.00377)
            pts=[q+V((r.gauss(0,.000861)+curl,r.gauss(0,.00189),r.gauss(0,.00101))) for q in strand]
            pts[-1].y+=r.uniform(-.011,.016)
            filament(pts,r.uniform(.000068,.000167),(s*.43,0,-.91),steps=4)
