"""Cowl patterns, velvet caps, barley straw and a milliner's pheasant pin."""
from forge import *

HEAD='head'
def hood(f):
    d=f.detail
    # Cut the cloth along an opening that curves under the cheek, over the
    # brow and returns to the central seam of the crown.
    rows=[(1.461,.26,.221,-.018,pi),(1.506,.238,.19,-.009,pi),
          (1.548,.194,.172,.003,2.82),(1.596,.154,.157,.011,2.41),
          (1.644,.132,.16,.016,2.21),(1.691,.125,.17,.009,2.297),
          (1.734,.12,.173,.003,2.456),(1.758,.116,.17,.003,2.698),
          (1.772,.114,.166,.004,2.925),(1.778,.113,.163,.004,pi),
          (1.807,.11,.148,.009,pi),(1.853,.098,.119,.012,pi),
          (1.883,.074,.092,.025,pi),(1.902,.039,.059,.048,pi),
          (1.907,.001,.002,.073,pi)]
    step=3 if d else 1
    # Catmull-Rom interpolation of a 5D pattern.
    profile=list(zip(*[spline([(row[i],0,0) for row in rows],step) for i in range(5)]))
    layers=len(profile)-1
    hue=f.idx%7
    n=70 if d else 20 if f.middle else 11
    def at(u,k,offset=0):
        y,x,z,b,t=(r.x for r in profile[k])
        angle=clamp(t,1.8,pi)
        a=(2*u-1)*angle
        v=k/layers
        peak=ease((1.-v)*3.6)
        sn,cs=sin(a),cos(a)
        sway=.61*sin(v*4.56+a*1.95)+.45*sin(a*3+v*5+hue)
        ridge=(sin(a*7+sway)+.56*cos(a*12-.86*v+hue)+.231*sin(a*21+4.12*v))
        folds=(.0089-.0071*v)*ridge+.00531*sin(a*4-6.24*v)
        folds+=.00736*sin(47*v+sin(a*6+hue)*2)*ease((.279-v)*4.2)
        r=(folds+offset)*peak
        drop=.059*max(-cs,0)**3*ease((.286-v)*3.66)
        sag=(.0065*sin(a*3-4*v)+.00343*sin(a*8+8.2*v))*(1-v)
        return V(((x+r)*sn-.011*sin(pi*v)*cos(v*5.02+hue),y+sag-drop,b+(z+r)*cs))
    def joint(k):
        return ('spine',HEAD,ease((k/layers-.023)*3.6))
    f.surface(lambda u,v,i,k:at(u,k),n,layers,LINEN,f.wool,lambda u,v,i,k:joint(k),
        uv=lambda u,v,i,k:(u*1.77,.94*v),ao=lambda u,v,i,k:.88+.091*cos(u*TAU*7+v))
    edge=9*step
    if d:
        for side in (0,1):
            def turn(u,k):
                return at(side+u*(1-2*side)*.218,k,-.0081)
            f.surface(lambda u,v,i,k:turn(u,k),9,edge+4,LINEN,tint(f.wool,.607),
                 lambda u,v,i,k:joint(k),flip=side==0,ao=.737)
    # A tailored facing, with two cords sewn onto the velvet selvage.
    if d or f.middle:
        for side in (0,1):
            def point(u,k,pad=0):
                return at(side+u*(1-2*side)*.0198,k,.0036+pad)
            def wt(u,v,i,k):return joint(k+step)
            f.surface(lambda u,v,i,k:point(u,k+step),3 if d else 1,edge-step,LINEN,
                tint(f.wool,.716),wt,flip=side==1,uv=lambda u,v,i,k:(u*.0701,v*.723))
            def bind(path,t,col,mat,n):
                f.tube(path,t,mat,col,wt,n,ref=(0,0,1))
            bind([point(0,k) for k in range(step,edge+1)],.00461,tint(f.wool,1.31),LINEN,8 if d else 4)
            if d:
                bind([point(1,k,.00191) for k in range(step,edge+1)],.00133,f.trim,LINEN,5)
                for k in range(step,edge):
                    a,b=point(.53,k,.0018),point(.74,k+1,.00187)
                    f.tube([a.lerp(b,.12),a.lerp(b,.72)],.00079,LINEN,f.trim,joint(k),4)
        if d and not f.armed:
            for t in (0,1):
                f.tube([at(u,t,.00274) for u in arc(0,1,n)],.00227 if t else .0034,
                    LINEN,tint(f.wool,1.341) if t else f.trim,'spine',6,ref=(0,1,0))
            p=at(0,step)+V((.004,.0,-.008))
            pin(f,p,.0199,0x8f2e1a,'spine')
            for s in [-1,1]:
                f.cord([p,p+V((s*.026,.004,.001)),p+V((s*.061,.031,.021)),
                    p+V((s*.074,.049,.057))],.00413,LEATHER,0x6b472c,'spine',6)
    if not f.armed:return
    # The two hand raiders pull a scarf up under their eyes.
    mask=[(1.545,.092,.103,-.029),(1.577,.107,.118,-.034),
        (1.621,.104,.122,-.036),(1.655,.101,.127,-.039),
        (1.676,.099,.122,-.036),(1.68,.095,.12,-.037)]
    rings=spline([r[:3] for r in mask],step)
    centres=spline([(r[3],0,0) for r in mask],step)
    def wrap(a,l):
        y,x,z=rings[l]
        v=l/(len(rings)-1)
        w=sin(v*22+sin(a*3+.5*f.idx)*1.21+.74*sin(a*6))
        w=.00417*w+.00329*sin(a*10+v)
        peak=max(0,-cos(a))**6
        return V(((x+w)*sin(a),y+(.018*peak-.013)*v+.0037*sin(a*4+v*3.1),
                centres[l].x+(z+w)*cos(a)-.014*peak*v))
    f.surface(lambda u,v,i,k:wrap(u*TAU,k),42 if d else 16 if f.middle else 10,len(rings)-1,LINEN,f.under,
        HEAD,closed=True,caps=True,uv=lambda u,v,i,k:(u*1.58,.339*v))
    if d:
        f.tube([wrap(a,len(rings)-1) for a in arc(0,TAU,42)],.00272,LINEN,tint(f.under,1.36),HEAD,6,ref=(0,1,0))

def pin(f,p,r,hue,j=HEAD,turn=0.):
    frame=Matrix.Rotation(turn,3,'Y')
    def offset(x,y,z):return p+frame@V((r*x,r*y,r*z))
    gold=0xd7ac63
    f.ball(p,(r,r,r*.29),GOLD,gold,j,16,7,rot=frame)
    f.ball(offset(0,0,-.239),(r*.816,r*.816,r*.161),BLACK,0x542e16,j,12,6,rot=frame)
    for a in arc(0,TAU,9)[:-1]:
        f.ball(offset(.64*cos(a),.64*sin(a),-.323),(r*.249,r*.124,r*.153),GOLD,0xf7da9d,j,6,4,
            rot=frame @ Matrix.Rotation(a, 3, 'Z'))
    f.ball(offset(0,0,-.389),(r*.496,r*.496,r*.225),GOLD,gold,j,11,6,rot=frame)
    f.ball(offset(0,0,-.516),(r*.392,r*.392,r*.297),ENAMEL,hue,j,12,8,rot=frame)

def plume(f,p,s,col):
    # A bent rachis with tapering, serrated vanes. Fine slits in the vanes
    # point in the direction of the barbs and break up the outline.
    j=HEAD
    rng=random.Random(62+f.idx*0x54)
    def centre(t):
        a=.142*t+.047*sin(pi*t)
        bend=.11*t-.043*sin(pi*t)
        return p+V((a*s,.188*t+.061*sin(2.55*t)-.041*t**4,bend))
    def side(t):
        tangent=(centre(t+.001)-centre(t-.001)).normalized()
        return tangent.cross(V((s*.489,0,-1))).normalized()*s
    def width(t):
        return .0258*max(0,sin(t*pi))**.586*(1.46-.72*t)*ease(5.4*t)
    n=23 if f.detail else 7
    spine=[centre(t) for t in arc(0,1,n)]
    f.tube(spine,[.0023*(1.038-t) for t in arc(0,1,n)],HORN,0xead594,j,6 if f.detail else 3)
    for sign in (-1,1):
        def pt(w,t):
            v=.102*ease(t*5.6)*ease((1.-t)*9)
            pos=centre(clamp(t+v*w))
            return pos+side(t)*sign*w*width(t)+V((.002*s,0,.003+.0037*sin(t*pi)*w*w))
        if f.detail:
            for k in range(65):
                u=k/65
                tip=rng.uniform(.89,1.07)*(rng.uniform(.38,.623) if rng.random()<.084 else 1)
                hue=tint(col,rng.uniform(.896,1.1)*(.584 if k>58 else 1.))
                def vane(a,b,i,l):
                    w=a*tip
                    t=u+(.0181-.0051*w)*b
                    return pt(w,t)
                f.surface(vane,3,1,LINEN,hue,j,flip=s*sign<0,uv=lambda a,b,i,l:(a*.055,u*.396+b*.006))
        else:f.surface(lambda a,b,i,k:pt(a,b),1,6,LINEN,col,j,flip=s*sign<0)
def bonnet(f):
    j=HEAD
    d=f.detail
    rich=f.hat=='bonnet' or f.job=='lute'
    straw=f.hat=='straw'
    feather=f.job in ('purse','lute','satchel') and not straw
    c=f.wool if not straw else (0xd9b574 if f.female else 0xce9e52)
    fold=tint(c,.73) if not straw else 0x7b4932
    s=1 if f.idx%3!=2 else -1
    wide=1.176 if rich else 1
    n=64 if d else 18 if f.middle else 10
    def off(a):
        return (.003*cos(a*3+f.idx)-.005*sin(a*s)) if straw else .008*cos(a*2+.32*f.idx)-.011*sin(a*s)
    def point(a,h,x,z,r=0.):
        return V(((x+r)*sin(a),h+off(a),-.011+(z+r)*cos(a)))
    band=[(1.756,.095,.119),(1.757,.102,.125),(1.764,.109,.134),
        (1.772,.111,.136),(1.791,.113,.136),(1.808,.113,.135),(1.814,.107,.129)]
    def base(a,k,r=0.):return point(a,*band[k],r)
    f.surface(lambda u,v,i,k:base(TAU*u,k),n,len(band)-1,LEATHER if not straw else LINEN,fold,j,
        closed=True,uv=lambda u,v,i,k:(u*1.49,v*.148),caps=True)
    if d or f.middle:
        for k in [2,5] if d else [2]:
            size=.0021 if d else .0044
            f.tube([base(a,k,.00074) for a in arc(0,TAU,n)],size,LINEN,f.trim if rich or straw else tint(c,1.379),j,6 if d else 3,ref=(0,1,0))
    if d and rich:
        for i in range(66):
            a=i*TAU/66
            f.ball(base(a,3,.0011)+V((0,.0041,0)),(.00214,.00214,.00214),GOLD,0xe3c082,j,6,4)
    if straw:
        # An upward crease on the near side casts a different shadow for
        # the two straw hats. Bound with continuous wicker coils.
        def brim(a,t,bias=0):
            rx=.247 if f.female else .219
            x=lerp(.095,rx,t)
            z=lerp(.118,rx+.031,t)
            curl=.021*max(0,sin(a*s))**5+.018*sin(a*3+.4*f.idx)+.0081*sin(7*a+t*2.)+.0036*sin(a*13)
            h=1.779-.028*t+.0166*t*t*t+curl*t**2+bias+.0093*max(0,-cos(a))**3*t
            return point(a,h,x,z,.004*sin(4*a)*t)
        f.surface(lambda u,v,i,k:brim(TAU*u,v),n,9 if d else 3,LINEN,c,j,closed=True,flip=True,
            uv=lambda u,v,i,k:(u*1.784,v*.751))
        f.tube([brim(a,1) for a in arc(0,TAU,n)],.0051,LINEN,tint(c,.796),j,8 if d else 4,ref=(0,1,0))
        if d:
            for k in range(1,13):
                f.tube([brim(a,.114+k*.065,.0004) for a in arc(0,TAU,n)],.00172,LINEN,
                    tint(c,1.134 if k%3 else .796),j,4,ref=(0,1,0))
        crown=[(1.797,.11,.132),(1.82,.108,.13),(1.848,.097,.123),
             (1.881,.077,.11),(1.894,.052,.084),(1.904,.022,.053),(1.906,.001,.002)]
    else:
        crown=[(1.794,.109,.131),(1.792,.117,.137),(1.799,.131*wide,.145),(1.822,.142*wide,.151*wide),
             (1.852,.137*wide,.148*wide),(1.879,.116*wide,.128*wide),(1.895,.082,.094),
             (1.901,.051,.063),(1.907,.002,.003)]
    profile=spline(crown,3 if d else 1)
    def puff(a,k,extra=0):
        h,x,z=profile[k]
        t=k/(len(profile)-1)
        if straw:
            p=point(a,h,x,z,extra+.00143*sin(17*a+t*1.46)*sin(pi*t))
            p.y-=off(a)*t
            return p
        h+=.0116*sin(a+s*.302)*s*sin(pi*t)+.00433*cos(5*a+1.42*t)*sin(pi*t)
        panel=a*9+.49*sin(a*3+f.idx)
        pucker=.009*cos(panel-.534*t)+.00321*sin(2*panel-.884*t)
        r=extra+(.00232*sin(a*15+h*7)+pucker+.00342*sin(t*18+sin(4*a)*1.52))*sin(pi*t)
        p=point(a,h,x,z,r)
        p.x+=.031*s*ease(t*1.81)
        p.y-=off(a)*t
        p.z+=.038*sin(pi*t*.624)
        return p
    f.surface(lambda u,v,i,k:puff(TAU*u,k),n,len(profile)-1,LINEN,c,j,closed=True,caps=True,
        uv=lambda u,v,i,k:(u*1.77,v*.541))
    if d:
        if straw:
            for k in range(0,len(profile)-1,2):
                f.tube([puff(a,k,.00047) for a in arc(0,TAU,n)],.00182,LINEN,tint(c,.833),j,4,ref=(0,1,0))
        else:
            p=puff(0,len(profile)-1)
            f.ball(p,(.016,.008,.016),LINEN,fold,j,13,6)
            for a in arc(0,TAU,9)[:-1]:
                f.tube([puff(a,k,.00151) for k in range(2,len(profile))],.00126,LINEN,
                    tint(c,1.248),j,5,ref=(cos(a),0,-sin(a)))
    if feather and (d or f.middle):
        turn=pi+s*.71
        p=base(turn,3,.0054)+V((0,.0064,0))
        plume(f,p,-s,0xc35b3d if rich else 0xdabf96)
        if d:pin(f,p,.0184,0x256059 if rich else 0x842d1d,turn=s*.71)
        else:f.ball(p,(.019,.019,.016),GOLD,0xceaa5d,j,8,5)
