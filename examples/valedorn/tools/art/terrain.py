"""Carve the drainage, roads, terraces and mountain ranges. Units are metres."""
from common import *
import json
atlas=json.loads((ROOT/'src/world/atlas.json').read_text())
L=OUT/'land'

def axes(n,w):
    a=np.linspace(-w/2,w/2,n,dtype='f')
    return np.meshgrid(a,a)

def remap(x,z,a):
    from scipy.ndimage import map_coordinates
    return map_coordinates(a, [z/9+512,x/9+512],order=1,mode='nearest')

def field(x,z,f,seed,n=5,g=.51,stretch=1):
    return fbm(x/9216,z/9216,9216/f,n,seed,g,stretch)

def alpine(x,z):
    r=np.hypot(x,z)
    a=x+field(x,z,500,121,6)*87+field(x,z,124,456,6)*13
    b=z+field(x,z,670,321,6)*82+field(x,z,117,636,6)*16
    # Interlocking folded strata meet at displaced valley floors.
    h=np.zeros_like(x)
    for i in range(7):
        f=9216/910*2**i
        q=noise((a+.33*b)/9216,(b-.43*a)/9216,f,f*.7,255+i)
        ridge=np.maximum(1.-abs(q)*.74,0)**1.45
        if i==0:
            mask=.55+.45*ridge
        else:
            mask=.43+.57*ridge
        h=h+.485**i*ridge*mask
    p=field(x,z,1770,341,4,.42)
    h=(h*320+108+p*97)
    for px,pz,height,w,d in [(-2110,-2230,850,1470,860),(-1140,-2550,670,1020,880),(-760,-3090,720,640,670),(560,-2560,585,740,625),(923,-2710,652,827,690),(1151,-2890,242,596,618),(1940,-1440,700,860,880),(890,1820,500,690,630),(-1170,2030,700,1200,830),(-2580,510,680,1220,800),(-1400,-640,300,490,510),(-480,-1090,220,340,550),(600,-740,230,330,490)]:
        dist=np.sqrt(((a-px)/w)**2+((b-pz)/d)**2)
        h=h+height*np.maximum(0,1-dist)**1.25
    h=h*(.46+.54*smooth(430,2050,r))
    h*=smooth(240,860,r)
    h+=15+field(x,z,120,276,6)*9
    # The outer ridges are higher and carry the glaciers. Shelves recede
    # towards the river, leaving a distinct gap beneath each distant peak.
    folds=np.abs(field(a,b,151,211,5,.58,1.14))
    fractures=field(a,b,94,232,5,.54)
    h=h*(.365+.39*smooth(820,2570,r)) + (19-19*folds+fractures*9)*smooth(320,960,r)
    # Secondary cols and gullies split each ridge into recognisable spurs.
    # Only the glaciated range changes. The traversable foothills remain exact.
    channel=np.abs(field(a,b,260,2381,6,.54,1.22))
    alt=smooth(175,720,h)*smooth(709,1670,r)
    h+=((.34-channel)*53+fractures*14)*alt
    return np.clip(h,-12,3700)

def roadDistances(x,z):
    roads=[np.full_like(x,500),np.full_like(x,500)]
    near=np.full_like(x,500)
    for width,kind,pts in atlas['roads']:
        for (ax,az),(bx,bz) in zip(pts,pts[1:]):
            sel=np.s_[max(0,int((min(az,bz)+550)/.75)):int((max(az,bz)+602)/.75),max(0,int((min(ax,bx)+550)/.75)):int((max(ax,bx)+602)/.75)]
            u,v=x[sel]-ax,z[sel]-az
            dx,dz=bx-ax,bz-az
            t=sat((u*dx+v*dz)/(dx*dx+dz*dz))
            dist=np.hypot(u-t*dx,v-t*dz)
            roads[kind][sel]=np.minimum(roads[kind][sel],dist-width)
            near[sel]=np.minimum(near[sel],dist)
    return *roads,near

def erode(x,z,hills,road):
    """Differential water transport and exposed tilted strata on the steep hills."""
    gy,gx=np.gradient(cv2.GaussianBlur(hills,(0,0),3.8),.75)
    slope=np.hypot(gx,gy)
    region=smooth(5,20,road)*smooth(10,38,hills)*smooth(.104,.749,slope)
    # Advect rainfall downhill. Water converges in ravines and leaves ribs in
    # the resistant stone between them. A 1:3 slope carries little sediment.
    z0,x0=np.indices(hills.shape,dtype='f')
    dirx=gx/np.maximum(.229,slope)
    dirz=gy/np.maximum(.229,slope)
    upstream=cv2.convertMaps(x0+dirx*1.672,z0+dirz*1.672,cv2.CV_16SC2)
    flow=np.clip(1.+(np.gradient(dirx,axis=1)+np.gradient(dirz,axis=0))*1.54,.65,1.57)
    runoff=np.ones_like(hills)
    for _ in range(41):
        runoff=np.minimum(168,1.+flow*.95*cv2.remap(runoff,*upstream,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE))
    incise=np.log(1+cv2.GaussianBlur(runoff,(0,0),1.27)*.076)
    faults=field(x+z*.34,z,31,838,5,.54,.67)
    strata=field(x+faults*2.77,z+faults*1.79,13,317,5,.51,1.27)
    beds=(hills+.33*x+.132*z+faults*.87)*.819
    shelf=np.tanh(np.sin(beds)*2.76)*.659
    wash=1.434-incise*1.864+faults*1.294+(.61-np.abs(strata))*1.107
    wash+=field(x,z,5.,2785,3,.54)*.305+shelf
    return hills+region*wash

def ambient(height):
    # Multi-scale sky occlusion and small concavities at the foot of crags.
    occ=0.
    for radius,strength in [(2,.232),(6,.184),(15,.131),(39,.115),(91,.11)]:
        rim=cv2.dilate(height,np.ones((radius*2+1,1),np.uint8))
        rim=np.maximum(rim,cv2.dilate(height,np.ones((1,radius*2+1),np.uint8)))
        occ+=smooth(.01,1.34,(rim-height)/(radius*.75))*strength
    terrace=cv2.GaussianBlur(height,(0,0),2.89)
    return u8(255*sat(1.-occ-.215*smooth(.013,.91,terrace-height)))

def sculpt(x,z,far):
    def f(d,s,n=5,g=.5):
        return field(x,z,d,s,n,g)
    def box(cx,cz,w,d,soft):
        return smooth(soft,0,np.maximum(abs(x-cx)-w,abs(z-cz)-d))
    def disk(cx,cz,w,d):
        return np.hypot((x-cx)/w,(z-cz)/d)
    r=np.hypot(x,z)
    rough=f(62,10,6)
    knoll=f(126,77)
    border=r+knoll*22
    dirt,setts,center=roadDistances(x,z)
    road=np.minimum(dirt,setts)
    hills=12+f(131,446)*6+f(59,247,5)*2.3+f(26,404,6)*.76+r*.021
    high=smooth(205,440,border)
    ridge=abs(f(97,69,6,.56))
    hills+=high*(18+(.63-abs(f(131,127,6,.5)))*18+smooth(1.3,0,ridge)*17)
    for cx,cz,w,d,h in [(-271,166,64,59,46),(-89,239,45,72,36),(190,246,52,100,44),(-191,-152,37,45,33),(92,-252,72,68,41),(-127,-230,65,65,65),(241,-110,43,68,36),(-351,-38,52,100,76),(-342,140,50,45,59),(305,162,59,47,37),(345,-108,52,74,90),(75,251,25,38,29),(6,-358,59,81,60)]:
        hills+=smooth(1.6,.22,disk(cx,cz,w,d)+rough*.12)*h
    hills-=smooth(21,0,road)*(hills-12)*.30
    hills=mix(hills,gaussian_filter(hills,8),smooth(10,1,road))
    hills=erode(x,z,hills,road)
    # A low saddle at the south end of the bridge rises to the Crown Road.
    y=mix(hills,10+rough*.64+knoll*1.8,smooth(105,30,abs(z-45))*.86)
    y=mix(y,12+1.5*rough,smooth(170,55,abs(x))*smooth(175,90,abs(z+40)))
    pathY=6.9+17.6*smooth(83,167,z)+4.3*smooth(137,201,z)
    pathY-=2.1*smooth(97,122,z)*smooth(152,131,z)
    crag=smooth(7,40,np.abs(x))*smooth(100,155,z)
    grade=pathY+(rough*2.3+knoll*1.6-6)*crag+np.minimum(center*.055,1)*rough*.75
    y=mix(y,grade,smooth(70,9,abs(x))*smooth(62,77,z)*smooth(234,175,z))
    y=mix(y,pathY+(f(20,123,4)*.07-.09)*smooth(1,5,center),smooth(10,.4,setts)*smooth(66,78,z)*smooth(226,173,z))
    # Overlook shelves plunge steeply into pasture either side.
    y-=smooth(8,23,abs(x))*smooth(96,135,z)*smooth(195,158,z)*4.5
    # Terrain beneath towns and encounter sites.
    for (cx,cz,w,d,h) in [(-86,138,22,14,14),(75,102,16,17,14),(-131,-43,22,17,12),(149,151,21,18,15),(163,-52,23,20,16),(258,-37,18,13,14),(-29,-231,15,17,26),(-200,-85,12,11,9),(356,110,16,16,22),(-47,370,12,15,26),(-127,209,15,14,19),(-230,-156,17,17,26),(3,-349,12,11,62)]:
        y=mix(y,h,box(cx,cz,w,d,19))
    # North and south riverbanks, wide western lake, gravel deltas.
    channel=55+6*np.sin(x*.017)-14*smooth(70,140,x)-24*smooth(152,332,x)+10*smooth(246,351,x)*np.sin(x*.049)
    channel+=smooth(8,65,abs(x))*smooth(8,32,abs(x-132))*f(58,234,4)*3
    stream=abs(z-channel)-(13+smooth(12,93,abs(x))*rough*1.8+6*smooth(102,284,-x))
    mere=(np.minimum(disk(-197,38,90,70),disk(-161,50,70,48))-1)*68+rough*3.1
    shore=np.minimum(stream,mere)
    shore+=f(11,90,6)*.5
    y=mix(y,shore*.4+rough*.39,smooth(28,0,shore))
    y=mix(y,np.maximum(-11,shore*.54),smooth(1.5,-5,shore))
    y=mix(y,6.9,smooth(18,4,abs(x))*smooth(74,78,z)*smooth(94,80,z))
    y=mix(y,4.5,smooth(16,3,abs(x-132))*smooth(59,62,z)*smooth(83,64,z))
    y=mix(y,4.5,smooth(16,3,abs(x-132))*smooth(31,27,z)*smooth(-6,22,z))
    # Walls sit on a raised foundation. Central plateau, western cathedral hill.
    city=box(0,-34,74,57,19)
    city=np.maximum(city,box(0,-40,61,60,20))
    city=np.maximum(city,box(0,26,52,10,5))
    city=np.maximum(city,box(0,36,10,2.5,4))
    city=np.maximum(city,box(0,-11,103,6,10))
    city=np.maximum(city,box(-81,-21,33,5,10))
    abbey=smooth(-25,-43,z)*smooth(-17,-34,x)
    yi=7+abbey*6.5
    # The keep sits above the market level. The final cut below puts the
    # western ramp and its retaining wall on an exact engineered grade.
    rim=box(36,-58,22,23,11)
    c=np.maximum(abs(x-35)-22,abs(z+58)-23)+rough*1.35
    up=smooth(11,2,c)
    yi+=up*(21.5+smooth(.03,.5,1-rim)*rough*1.6)
    ramp=7+21.5*smooth(-32,-77,z)
    yi=mix(yi,ramp,box(1,-55,4.7,25,2.9))
    yi=mix(yi,28.5,box(16,-80,13,5,4))
    yi=mix(yi,28.5,box(34,-57,22,23,3))
    y=mix(y,yi,city)
    square=np.maximum.reduce([box(-6,2,17,13,5),box(-46,-56,11,9,4),box(31,-60,16,19,6),box(0,28,5,9,3)])
    setts=np.minimum(setts, (.5-square)*7)
    # Keep the approaches clear and on grade.
    y=mix(y,7,box(0,34,10,4.5,2))
    y=mix(y,7,box(-12,-102,7,7,10))
    y=mix(y,remap(x,z,far),smooth(405,555,np.maximum(abs(x),abs(z))))
    # Grade the passes with a feathered cutting. Keep the engineered banks fixed.
    y=mix(y,8,smooth(23,6,abs(x+325))*smooth(34,30,z)*smooth(1,24,z))
    y=mix(y,8,smooth(23,6,abs(x+325))*smooth(89,94,z)*smooth(114,99,z))
    corridor=smooth(10,0,dirt)*smooth(-1,4,setts)
    protect=np.zeros_like(x)
    for px,za,zb,w,top in atlas['bridges']:
        protect=np.maximum(protect,box(px,(za+zb)*.5,w*.77,(zb-za)*.5+1.6,8))
    for cx,cz,w,d in [(163,-52,18,18),(-86,138,16,11),(149,151,16,16),(-127,209,11,11),(-200,-85,10,8),(258,-37,15,10),(-131,-43,18,14),(3,-349,11,10),(75,102,12,14),(-29,-231,13,13),(-230,-156,13,12)]:
        protect=np.maximum(protect,box(cx,cz,w,d,7))
    corridor*=(1-protect)
    for _ in range(29):
        y+=corridor*(cv2.GaussianBlur(y,(17,17),3.7)-y)
    from roads import engineer
    y=engineer(y,atlas,center,road,protect)
    # The retaining walls stand between separate street levels. Put the
    # drop inside the masonry. The two narrow lanes at the bottom meet at
    # the NE corner of the citadel. Keep them level with the north gate.
    north=smooth(-84.45,-85.72,z)*box(28,-91.84,32.8,6.43,3.8)
    east=smooth(56.62,57.68,x)*box(64.82,-54.76,7.82,34.55,6.8)
    y=mix(y,7,np.maximum(north,east))
    # Keep the drop between two adjacent height samples hidden inside the
    # ashlar retaining walls, including the landing at the head of the ramp.
    # Parabolic easements at both ends keep a galloping mount on the road.
    climb=np.clip(-z-30.,0.,46.)
    lead=7.0
    along=np.where(climb<lead,.5*climb**2/lead,climb-lead*.5)
    along=np.where(climb>46.-lead,46.-lead-.5*(46.-climb)**2/lead,along)
    grade=7.+21.5*along/(46.-lead)
    western=(x>=-10.5)&(x<=10.5)&(z<=-24.)&(z>=-88.5)
    y=np.where(western,np.where((x>=-3.75)&(z>=-84.75),grade,7.),y)
    upper=(x>=9.75)&(x<=57.)&(z<=-33.75)&(z>=-84.75)
    y=np.where(upper,28.5,y)
    y=np.where((x>=9.75)&(x<=60.)&(z>-33.75)&(z<=-22.5),7.,y)
    y=np.where((x>=57.75)&(x<=61.5)&(z<=-22.5)&(z>=-85.5),7.,y)
    y=np.where((x>=-4.5)&(x<=58.5)&(z<=-85.5)&(z>=-87.75),7.,y)
    # Above the river the miller's house and well share a level platform.
    y=mix(y,14,box(84.8,89.28,6.68,5.966,4.7))
    from whitewatch import upper_pass
    y=upper_pass(x,z,y,atlas,rough,field)
    watch=np.maximum(box(17,-406,21.126,22.006,4.173),box(17,-430.57,7.376,6.113,4.137))
    # Flag the side streets for boots, hooves and runoff.
    lane=np.maximum(box(68.369,-51.18,2.151,31.388,.85),
                    box(27.1,-87.745,34.121,1.794,.637))
    lane=np.maximum.reduce([lane,box(1.25,-54.5,5.15,29.5,.94),box(-10.1,-57.41,5.63,26.58,.94),
        box(31.,-26.85,28.22,4.61,1.),box(26.6,-78.8,29.722,6.1,1.16),
        box(34.,-56.51,22.31,22.56,1.13)])
    setts=np.minimum(setts,(.5-np.maximum(lane,watch))*4.26)
    noiseedge=f(3.41,1235,3)*.13+f(17,1246)*.2
    roads=smooth(.95,-.3,setts+noiseedge)
    path=smooth(1.25,-.35,dirt+noiseedge*1.38)
    forest=smooth(-.5,.48,f(39,548,4)+knoll*.6+rough*.25+.22-high*.14)
    forest*=smooth(.6,6,road)*(1-city)*(1-smooth(10,1,shore))
    for cx,cz,w,d in [(-86,138,30,26),(75,102,23,19),(-131,-43,27,21),(149,151,25,22),(163,-52,25,21),(258,-37,19,15),(-29,-231,15,20),(-200,-85,13,13),(356,110,18,17),(-47,370,13,16),(-127,209,16,15),(-230,-156,17,17),(3,-349,14,14),(0,116,34,42)]:
        forest*=1-box(cx,cz,w,d,9)
    forest*=1-watch
    clearing=np.maximum(city*(1-abbey*.3),smooth(11,0,shore)*.92)
    return y,np.dstack([roads,path,forest,clearing])

def main():
    x,z=axes(1025,9216)
    from glacier import ranges
    far=ranges(x,z,alpine(x,z))
    np.rint((far+64)*16).astype('<u2').tofile(L/'range.bin')
    x,z=axes(1537,1152)
    h,m=sculpt(x,z,far)
    h=np.clip(h,-62,958)
    print('Range:',h.min(),h.max(),far.max())
    np.rint((h+64)*64).astype('<u2').tofile(L/'vale.bin')
    save('land/biome.png',m*255)
    import gzip
    (L/'biome.gz').write_bytes(gzip.compress(u8(m*255).tobytes(),compresslevel=7,mtime=0))
    (L/'ambient.gz').write_bytes(gzip.compress(ambient(h).tobytes(),mtime=0))
    diagnostics(h,m)

def diagnostics(h,m):
    # Diagnostic relief
    gz,gx=np.gradient(h,.75)
    shade=np.clip((.82+.75*gx-.24*gz)/np.sqrt(1+gx*gx+gz*gz),.23,1.2)
    c=mix(rgb('908757'),rgb('464e2f'),m[:,:,2:3])
    c=mix(c,rgb('b39a74'),m[:,:,3:])
    c=mix(c,rgb('ead293'),m[:,:,0:1]+.72*m[:,:,1:2])
    c=mix(c*shade[:,:,None],rgb('457080'),smooth(.4,-.5,h)[:,:,None])
    Image.fromarray(u8(c)).resize((1024,1024)).save(ROOT/'output'/'relief.jpg', quality=93)
    print('Road samples', [(z,round(float(h[round((576+z)/.75),768]),1)) for z in range(0,185,5)])
if __name__=='__main__':
    main()
