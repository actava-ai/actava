"""Guides for a long single-sided mane, forelock and windblown switch."""
from equine import *
from groom import lock,tress

# Sections follow the dorsal edge of the sculpted neck.
neck=[(1.219,.253,.339,-.615),(1.393,.265,.341,-.654),
      (1.542,.239,.296,-.716),(1.668,.196,.279,-.792),
      (1.779,.158,.265,-.877),(1.891,.134,.225,-.947),
      (1.981,.114,.167,-1.011),(2.034,.086,.1,-1.063),
      (2.061,.056,.064,-1.096)]
shades=[0x38241a,0x2b1d17,0x311f18,0x221916,0x3d291f,0x34241e,0x2b1e19,0x251918]
def curve(f,guide,rng,width,ref,part,sway,solid=False,shade=None,coarse=False):
    if not f.detail:
        guide=guide[:-1:2]+[guide[-1]]
        coarse=True
        if callable(width):
            orig=width
            width=lambda t:orig(t)*1.47
    dye=tint(shade if shade else rng.choice(shades),rng.uniform(.917,1.103))
    start=len(f.verts)
    first=len(f.mat)
    if solid:
        lock(f,guide,width,.473,rng,col=dye,segments=6 if coarse else 8,steps=1,ref=ref,part=part)
    else:
        tress(f,guide,width,rng,67 if rng.random()<.51 else 68,ref,dye,.0016,1,part)
    for i in range(first,len(f.mat)):
        mat,c=f.mat[i]
        f.mat[i]=({117:134,67:135,68:136}[mat],c)
    # The skin follows the bones. The fine ends get a separate wind weight.
    stride=(len(f.verts)-start)//len(guide)
    for i in range(start,len(f.verts)):
        t=((i-start)//stride)/(len(guide)-1)
        weight=-int(127*sway*ease((t-.29)*1.41))
        f.info[i]=(*f.info[i][:4],weight)

def crest(f,rng):
    f.group('Crest and windswept mane')
    def ridge(t):
        y=1.552+.512*(1.-(1.-t)**1.45)
        x,r,z=bicubic(neck,y)
        return V((0,y,z+r))
    roots=[ridge(t) for t in arc(0,1,24)]
    f.tube([q+V((0,-.01,-.022)) for q in roots],[ .018*(.388+.612*sin(i*pi/24)**.43) for i in range(25)],117,0x231916,'neck',13,oval=1.38,caps=True)
    # The longer fall lies on the left. Smaller strands peep over the crest.
    for side,n in [(-1,79),(1,58)] if f.detail else [(-1,29),(1,23)]:
        for i in range(n):
            volume=i<n*.27
            t0=rng.uniform(.016,.99) if not volume else min(.999,(i+.44)/(n*.27))
            p=ridge(t0)
            y=p.y
            spread=rng.uniform(.224,.378)*(.73 if side>0 else 1.)*(.649+.351*ease((t0+.13)*2.9))
            reach=rng.uniform(.984,1.429)-.151*(1.-t0)
            phase=rng.random()*TAU
            twist=rng.uniform(3.6,7.5)
            height=rng.uniform(.031,.049) if volume else rng.uniform(.038,.076)
            end=rng.uniform(.003,.039)
            aft=rng.uniform(-.029,.029)
            def strand(t):
                weight=ease(t*2.17)
                h=y-spread*(.317*t+.683*t*t)+height*.59*sin(4.61*t)
                w,r,z=bicubic(neck,h)
                depth=height*sin(t*2.889+.142)+t*t*end
                a=reach*(1.-(1-t)**1.71)+.074*sin(t*twist+phase)*weight
                x=(w+depth*.837)*sin(a)+.015*weight*sin(t*8.771+phase)
                vertical=(.47+.53*ease(t*1.29))*(1.-ease((t-.741)*3.31))
                zz=z+(r+depth)*cos(a)+aft*t+.026*sin(phase+t*twist)*weight
                # Close the underside of the first turn.
                v=V((side*x,h,zz))
                v.z=lerp(p.z-.005,v.z,ease(t*4.23))
                v.y+=vertical*.018
                return v
            width=rng.uniform(.017,.029) if volume else rng.uniform(.012,.032)
            path=[strand(t) for t in arc(0,1,13)]
            # Bind the roots nearest the ear to the flexible poll.
            def part(u,v,l,k):return ('neck','poll',ease((t0-.761)*3.679)*.83*(1-v))
            w=lambda t:width*(.833+.277*sin(3.14*t))*(1.-.957*ease((t-.57)*2.32))
            curve(f,path,rng,w,(.76*side,.395,.795),part,rng.uniform(.16,.43),volume)
            if f.detail and not volume and i%2==0:
                tuft=[v+V((.009*side,.013,.016)) for v in path]
                curve(f,tuft,rng,.011,(.86*side,.111,.724),part,rng.uniform(.31,.61),False,0x533828)

def fringe(f,rng):
    f.group('Forelock')
    for i in range(31 if f.detail else 4):
        volume=i<11
        root=rng.uniform(-.298,.285)
        tip=rng.uniform(-.529,.217)
        length=rng.uniform(.134,.246)
        phase=rng.uniform(4,8)
        lift=rng.uniform(.005,.024)
        path=[]
        for t in arc(0,1,14):
            s=lerp(-.063,length,t)
            a=lerp(root,tip,ease(t))+.042*sin(t*13.7+phase)+.146*sin(t*5.913-.166)
            height=.004+.016*bell(s-.061,.043)+.003*sin(5.34*t+phase*3)+lift*.284
            height*=ease(t*6.9)
            path.append(at(a,s,height))
        width=rng.uniform(.007,.018)
        w=lambda t:width*(.894+.111*sin(5.8*t))*(1.-.959*ease((t-.607)*2.56))
        curve(f,path,rng,w,(.0,.243,-1.),'poll',rng.uniform(.091,.287),volume)

def switch(f,rng):
    f.group('Tail and switch')
    p=spline([(0,1.454,.927),(0,1.39,1.054),(0,1.126,1.166),(.021,.877,1.201),(.07,.576,1.211),(.104,.286,1.244)],4)
    def root(u,v,i,k):return ('tail','switch',ease((v-.253)*2.28))
    core=p[:17]
    f.tube(core,[.04+.03*sin(t*pi)-.067*ease((t-.61)*2.56) for t in arc(0,1,16)],117,0x251a18,
           lambda u,v,i,k:root(u,v*.8,i,k),14,caps=True)
    for i in range(77 if f.detail else 24):
        volume=i<(21 if f.detail else 9)
        a=i*2.39996
        length=rng.uniform(.77,1.012) if not volume else rng.uniform(.76,.946)
        breadth=rng.uniform(.052,.083) if volume else rng.uniform(.076,.109)
        turn=rng.uniform(.316,1.35)
        waver=rng.uniform(7.33,13.96)
        drift=rng.uniform(-.201,.141)
        fan=rng.uniform(-.08,.147)
        guide=[]
        for t in arc(0,1,17):
            at=t*length*(len(p)-1)
            step=min(int(at),len(p)-2)
            q=p[step].lerp(p[step+1],at-step)
            k=a+t*turn+.124*sin(a+waver*t)
            r=breadth*(.334+.641*ease(t*6.)+.051*sin(waver*t+a))+.036*ease((t-.61)*2.53)
            point=q+V((cos(k)*r+.017*sin(2.61*a+waver*t)*t+drift*t**4,
                       -.017*cos(t*13+a)+sin(a)*.052*ease((t-.711)*3.73),
                       r*sin(k)+fan*t**3+.013*sin(t*18+a)))
            guide.append(point)
        width=rng.uniform(.014,.034)
        w=lambda t:width*(.579+.471*sin(t*3.18))*(1.-.911*ease((t-.73)*3.63))
        def tail(u,v,i,k):return root(u,v*length,i,k)
        curve(f,guide,rng,w,(cos(a),.01,sin(a)),tail,rng.uniform(.276,.751),volume)
        if f.detail and i%4==1:
            fine=[q+V((cos(a)*.009,.029,sin(a)*.025)) for q in guide]
            curve(f,fine,rng,.015,(cos(a),.01,sin(a)),tail,.6,False,0x39281f)

def hair(f):
    rng=random.Random(39267)
    crest(f,rng)
    fringe(f,rng)
    switch(f,rng)
