"""Tileable stone, sett, wood, terrain, metal and fabric materials.

Height is in texel lengths before the normal conversion. The third component
stores relief for parallax, AO, moss, roughness, dust and water accumulation.
"""
from common import *
from relief import hash2,cells,output
import sys,math

N=1024
x,y=grid(N)
dest=OUT/'maps'
rng=np.random.default_rng(23056)
def rnd():
    return rng.standard_normal(x.shape,dtype='f')
def n(f,s,fy=0):
    return noise(x,y,f,fy or f,seed=s)
def fract(x):
    return x-np.floor(x)
def c(x):
    return x[:,:,None]
def tint(color,amp=1):
    return rgb(color)*(c(amp) if isinstance(amp,np.ndarray) else amp)
def gradient(a,b,x):
    return mix(rgb(a),rgb(b),c(x))

grain=rnd()
fine=.62*n(145,317)+.4*n(360,81)+.35*grain
chips=fbm(x,y,41,5,327,.62)
rock=fbm(x,y,17,6,934,.61)
patina=fbm(x,y,5,6,803,.54)
wash=fbm(x,y,4,6,720,.55,1.5)
crack,_,_=cells(x+.012*rock+.004*chips,y+.01*patina+.004*chips,6,7)
crack=smooth(.027,0,crack)*smooth(-.36,.55,wash+.3*rock)

def blocks(idx,style):
    sett=style=='road'
    rough=style=='wall'
    rows=17 if sett else 12 if rough else 9
    ux,uy=(.0018,.0017) if sett else (.0034,.0027) if rough else (.00053,.0005)
    a=x+ux*(patina+.62*chips+.28*fine)
    b=y+uy*(rock+.64*chips+.19*fine)
    b+=n(6,654,rows)*(.0038 if rough else .0019)
    a+=n(14,904,7)*(.0042 if sett or rough else .0017)
    yrow=np.floor(b*rows)
    ry=fract(b*rows)
    jy=yrow%rows
    cols=np.round((10 if sett else 6 if rough else 4)+hash2(jy,jy)* (4 if sett or rough else 1))
    ax=a*cols+(.5*(jy%2)+hash2(jy,jy,4)*.48)
    ix=np.floor(ax)%cols
    rx=fract(ax)
    tone,heat=hash2(ix,jy,9),hash2(ix,jy,32)
    slant=hash2(ix,jy,75)-.5
    bx=(.5-abs(rx-.5))*N/cols
    by=(.5-abs(ry-.5))*N/rows
    corner=(5+6*tone) if sett else (2+6*heat) if rough else 2
    dist=corner-np.hypot(np.maximum(corner-bx,0),np.maximum(corner-by,0))+np.maximum(np.minimum(bx,by)-corner,0)
    erosion=np.maximum(0,chips+.35*rock-.53)*(.88 if sett else 1.65 if rough else .73)
    seam=1.5 if sett else 2.25 if rough else 1.1
    d=dist-erosion-seam
    brick=smooth(-.32,1.5,d)
    bevel=(4.3 if sett else 6.2 if rough else 2.7)+tone*3
    rise=np.sqrt(sat(d/bevel))
    cap=1.-np.maximum(abs(rx-.5)*2,abs(ry-.5)*2)**3
    face=(1.6*cap+2.3*tone+rock*.68+chips*.24+slant*rx*1.5)*(1.26 if rough else 1. if sett else .48)
    mortar=(fine*.4+rock*.43+chips*.42)*1.17
    h=mix(mortar,face+rise*bevel*1.07,brick)
    h+=fine*(.26 if rough else .17)-crack*1.23-np.maximum(erosion-1,0)*.45
    if sett:
        col=gradient('646363','a79f90',tone)+c(heat-.45)*rgb('271703')
        mcol=gradient('423829','837360',sat(.38+chips*.23))
    elif rough:
        col=gradient('7c7972','bdb198',tone)+c(heat-.45)*rgb('2e1702')
        mcol=gradient('665849','baaa8c',sat(.45+chips*.32))
    else:
        col=gradient('aba390','ded2b8',tone)+c(heat-.5)*rgb('12100a')
        mcol=gradient('756454','b7b099',sat(.4+chips*.17))
    col=mix(mcol,col,c(brick))
    col+=c(6.2*rock+5.8*chips+9*fine+6*wash+4*patina-13*crack)
    col-=c(np.maximum(-.8-rock,.0))*rgb('0d0e0d')
    moss=smooth(.73,1.69,patina+chips*.24+.4*fine+.36*wash)*smooth(14,1,d)
    col=mix(col,tint('566031',1+chips*.18+fine*.23),c(moss*(.51 if rough else .31 if sett else .18)))
    output(idx,col,h,.92 if sett else 1.06,sat(h/(9.6 if sett else 12.5 if rough else 8)))

def bole():
    # Tall overlapping plates split into flaking scales over finer grain.
    # Warp the tissue at three scales so furrows turn around old knots.
    u=x+.021*n(5,167,3)+.009*n(11,559,9)+.0038*n(27,654,24)+.00114*chips
    v=y+.031*n(14,145,5)+.011*rock+.008*n(76,151,14)
    split,cell,r=cells(u,v,37,8,2842)
    seams,scab,t=cells(u+.019*wash,v*.999999+.0045*chips,94,22,321)
    dorsal=n(47,131,6)+.56*n(177,872,42)
    fibre=noise(u,v,198,33,939)+.41*noise(u,v,391,61,779)
    pillar=noise(u,v,35,5,238)+.47*noise(u,v,68,19,91)
    band=noise(u,v,61,17,873)
    furrows=smooth(.21,.031,split+.023*fibre+.016*chips)*smooth(-1.7,.45,band+.51*dorsal+.411)
    fracture=smooth(.188,.0,seams)*smooth(-1.02,1.4,band+rock*.446)
    split=smooth(-.933,-2.431,pillar+.318*chips+.261*fibre)
    crack=smooth(-.881,-2.117,fibre+chips*.277)
    ridges=fibre*.35+band*.63+.47*pillar+1.33*cell+.721*scab
    h=ridges+chips*.328+fine*.183+patina*.731-furrows*4.37-fracture*1.584-split*4.84-crack*1.434
    t=sat(.442+.294*cell+.149*band+.207*patina-.263*split+.054*fine-.176*furrows)
    bark=gradient('504439','967764',t)
    bark+=c(cell*11+scab*8+14*fibre+10*dorsal+7*chips+11*fine-29*furrows-33*split-11*fracture-14*crack)
    # Pale green crustose lichen along the shoulders of old plates.
    symbiont=smooth(1.22,1.79,n(8,16)+.57*rock+.33*chips+fine*.216+.084*band)
    fleck=smooth(.561,1.74,rock+.461*chips)*smooth(.64,1.61,fine+.98*grain)
    crust=gradient('6e7758','c4be94',sat(.413+.127*rock+.244*chips+.137*grain+.16*fine))
    bark=mix(bark,crust,c(sat(.754*symbiont+fleck*.81)))
    output(8,bark,h+symbiont*.83+fleck*.347,1.14)

def wood(idx,planked=False):
    u,v=x,y
    warp=fbm(u,v,3,4,50,.53,3)
    z=v+warp*.009+noise(u,v,5,6,7)*.005
    def f(a,b,s): return noise(u,z,a,b,s)
    band=f(4,46,12)
    rings=np.sin((z*54+band*.27+f(2,17,1)*.81)*6.283185)
    deep=f(7,119,34)
    g0=f(3,17,82)
    g1=f(9,208,13)
    g2=f(22,142,8)
    g3=f(46,406,95)
    tone=f(4,34,76)
    fissure=smooth(-1,-2.26,deep+.32*g0+.33*band+.23*g2)
    cracks=smooth(-1.52,-2.3,g1+g2*.35+deep*.44)
    fiber=band*.37+g1*.38+g2*.37+g3*.46+rings*.32+fine*.26
    col=gradient('765238','ad855d',sat(.52+tone*.25+wash*.18))
    val=17*fiber+8*g0+8*patina-24*fissure+8*fine-22*cracks
    h=fiber*.23+.27*g0+.3*band+.09*chips-fissure*1.17-cracks*.68
    if planked:
        p=(v+patina*.00094+fine*.00041)*9
        seam=np.minimum(fract(p),1-fract(p))*N/9
        step=hash2(np.floor(p)%9,np.floor(p)%9,7)-.5
        nails=np.hypot(np.minimum(fract(u*2),1-fract(u*2))*512-18, seam-18)
        h+=(1-smooth(2.2,4.8,nails))*1.16+step*1.9-4.6*smooth(5,0,seam)
        val+=step*43-smooth(6,.1,seam)*65-smooth(4.3,2.9,nails)*48
    col+=c(val)
    output(idx,col,h,.88)

def lime():
    old=smooth(.9,1.17,patina+.45*rock+.25*chips+.16*fine)
    col=gradient('d9c5a0','f1e2c2',sat(.5+wash*.26))
    col+=c(-17*old+8*rock+7*chips+7*fine-52*crack+11*patina)
    h=wash*1.1+rock*.46+chips*.23+fine*.27-crack*2.4-old*1.65
    output(3,col,h,.84)

def shingles():
    y1=y+.0007*chips+.001*rock+.0017*wash
    yy=y1*18
    v=fract(yy)
    row=np.floor(yy)%18
    xx=(x+.001*patina+.00055*fine)*17+row*.5+hash2(row,row,0)*.31
    u=fract(xx)
    ix=np.floor(xx)%17
    c0=hash2(ix,row,3)
    c1=hash2(ix,row,6)
    gap=(.5-abs(u-.5))*60.3
    cut=np.maximum(0,6-gap)
    d=np.minimum(gap-.83, v*56.88-cut*.95-1.3-fine*.33)
    rim=smooth(0,2,d)
    h=4.1*(1-v)+1.8*c0+.37*rock+.34*chips+.17*fine
    h=h*rim
    col=gradient('49505a','949391',c0)+c(c1*19+6*chips+9*fine+6*patina+5*rock)
    col*=c(.66+.34*rim-.22*v**2)
    output(4,col,h,1.3)

def outcrop():
    a=x+.033*patina+.014*rock+.0042*chips
    b=y+.042*wash+.013*rock+.0031*chips
    web,shard,dist=cells(a,b,6,7,21)
    joint=smooth(.15,.006,web)
    strata=noise(a,b,8,59,43)
    striae=noise(a,b,19,144,124)
    deposit=smooth(.55,2.1,strata+.57*striae)
    ridge=patina*3.3+rock*2.85+1.4*chips
    col=gradient('605d53','aba291',sat(.34*patina+shard*.5+.21))
    col+=c(-16*joint+10*rock+8*fine+10*chips+7*wash+9*strata+13*deposit)
    col=mix(col,tint('666136',1+fine*.15),c(smooth(.94,1.42,rock*.48-wash+.37*fine)*.42))
    h=ridge+strata*1.16+.67*striae+.55*fine-8*joint+shard*7-3*crack-.96*deposit
    output(5,col,h,.74)

def limestone():
    # Folded sedimentary beds with incompatible joint networks. Low frequencies
    # describe how a seam breaks around a plate. Higher frequencies carve chips
    # and pockets in the exposed face.
    fault=fbm(x,y,4,7,663,.477,1.2)
    grains=fbm(x,y,51,5,133,.633,1.5)
    a=x+.018*fault+.0045*chips+.00067*grain
    b=y+.012*patina+.004*rock+.0017*chips
    strata=noise(a,b,5,20,198)+.52*noise(a,b,13,58,958)
    flakes=noise(a,b,14,123,259)+.53*noise(a,b,64,327,431)
    uplift=.0043*strata+.0059*noise(x,y,7,5,573)
    fw,shade,r=cells(a+uplift,b,8,4,702)
    crackle,fold,d=cells(a+uplift,b-.002*strata,5,17,502)
    band=fbm(a*1.,b,9,5,724,.679,3.91)
    faults=smooth(.094,.0,fw)*smooth(-1.2,.45,-.9*wash+.33*strata)
    seam=smooth(.133,.009,crackle)*smooth(-.81,.48,rock+.41*band)
    etched=smooth(.041,.002,crackle)*smooth(-.79,-.17,patina+.33*rock)
    chipsOut=smooth(.79,1.46,grains+.29*flakes-.57*strata)
    step=shade*11.2+fold*12.1+smooth(-1.1,.93,band)*6.1
    h=step+4.243*fault+2.4*rock+.67*grains+.57*flakes+.4*fine+1.7*strata-.72*chipsOut
    h-=13.7*faults+8.34*seam+3*etched+1.92*chipsOut
    calcite=smooth(1.5,2.37,flakes*.61+strata+.34*band+.32*rock)
    oxide=smooth(.25,1.32,-patina+.45*chips-.23*wash)
    lichens=smooth(.71,1.54,rock*.68+.42*chips+.26*grain+wash*.57)
    col=gradient('60616a','aaa398',sat(.06+step*.024+.141*patina+.095*wash))
    col=mix(col,col*rgb((1.09,.936,.744)),c(oxide*.71))
    col=mix(col,gradient('615b41','888859',sat(.5+.35*chips)),c(lichens*.77))
    col+=c(-27*faults-12*seam-15*etched-11*chipsOut+22*calcite)
    col+=c(8.41*grains+4.6*flakes+6.3*band+6.41*rock+4.4*grain+6.2*fine)
    output(16,col,h,.805)

def gravel():
    h=rock*.92+chips*.61+fine*.52+patina*1.4
    col=gradient('6c5137','ad8b67',sat(.5+patina*.26+.16*wash))
    for i,size in enumerate((214,93,36)):
        w,q,r=cells(x+.001*chips,y+.0008*fine,size,size,13+i)
        peb=smooth(.21,.055,w)*-1+1
        peb*=smooth(.67,.27,r)*smooth(.40,.88,q+.16*patina+i*.08+rock*.13-i*.26)
        h+=peb*(1.7+1.35*i)
        col=mix(col,gradient('635c50','c1b499',sat(q*1.22-.17)),c(peb))
    col+=c(fine*13+rock*6+chips*9+6*wash)
    output(6,col,h)

def turf():
    bits=np.zeros((N,N,3),'uint8')
    blades=np.zeros((N,N),'uint8')
    for _ in range(69000):
        a,b=rng.integers(0,N,2)
        u,v=rng.integers(-9,10,2)
        t=int(rng.integers(100,250))
        cv2.line(blades,(a,b),(a+u,b+v),t,int(rng.integers(1,3)),cv2.LINE_AA)
        cv2.line(bits,(a,b),(a+u,b+v),(t,int(t*.91),int(t*.63)),1,cv2.LINE_AA)
    col=gradient('494726','949147',sat(.51+wash*.17+.21*patina+.2*chips))
    col=mix(col,gradient('70603d','988652',sat(.55+rock*.25)),c(smooth(.63,1.25,rock+.3*wash)))
    col+=bits.astype('f')*.158+c(-13+fine*12+grain*5+chips*8+rock*7)
    h=blades.astype('f')/205+chips*.47+fine*.33+rock*.75+patina*1.6
    output(7,col,h,.83)

def fibre():
    # A seamless groom. Wide groups change direction together, then split
    # into fine bundles. The channels hold pigment, anisotropy and height.
    curve=.013*noise(x,y,6,2,161)+.0033*noise(x,y,21,3,719)
    a=x+curve+.00154*noise(x,y,55,11,422)
    bundles=noise(a,y,42,3,876)+.473*noise(a,y,89,7,215)
    threads=noise(a,y,184,4,864)+.71*noise(a,y,367,5,178)
    fibres=noise(a,y,608,12,823)
    wave=noise(a,y,8,4,741)
    change=.12*wave+.163*bundles+.18*threads+.171*fibres
    tone=tint('cebfa9',.889+change)
    strands=.544*threads+.42*fibres+.66*bundles+.697*wave
    output(17,tone,strands,.721)
    # Short directional hair on the haunches. A darker root lies under each
    # overlapping shaft. Use opposite copies along all boundaries for tiling.
    flow=noise(x,y,5,4,417)
    finecoat=np.zeros((N,N),'f')
    r=np.random.default_rng(4713)
    for i in range(68041):
        px,py=r.integers(0,N,2)
        length=r.uniform(4.2,17.7)
        a=.182*flow[py,px]+r.normal(0,.123)
        dx,dy=int(length*np.sin(a)),int(length*np.cos(a))
        color=r.uniform(-.81,.694)
        for offX in ((0,N) if px<18 else (0,-N) if px>N-18 else (0,)):
            for offY in ((0,-N) if py>N-18 else (0,)):
                ox,oy=int(px+offX),int(py+offY)
                cv2.line(finecoat,(ox,oy),(ox+dx,oy+dy),float(color),1)
    coat=.648*finecoat+.204*noise(x,y,359,63,57)+.267*noise(x,y,56,23,66)
    body=fbm(x,y,6,5,123,.61)
    dapples=fbm(x,y,15,4,234,.651)
    dots=smooth(.917,2.21,dapples+.14*body+.34*coat)
    pads=tint('eae5df',.961+.051*body+.18*coat+.055*dapples+.079*dots)
    output(18,pads,.71*coat+.41*body+.316*dapples,.779)

def armor():
    scratches=np.zeros((N,N),'uint8')
    for i in range(3500):
        a,b=rng.integers(-55,N+55,2)
        l=rng.lognormal(2.98,.9)
        t=rng.normal(.1,.33) if i%4 else rng.uniform(0,math.pi)
        cv2.line(scratches,(a,b),(round(a+l*math.cos(t)),round(b+l*math.sin(t))),int(rng.integers(44,255)),1,cv2.LINE_AA)
    scratch=scratches.astype('f')/255
    rolled=n(6,773,491)
    col=gradient('b1bac3','e9e8dc',sat(.52+wash*.2+patina*.21))+c(chips*6+rolled*5.5+grain*9+fine*6-36*scratch)
    h=.19*patina+.29*wash+.085*rock+.024*fine+.025*rolled-.215*scratch
    output(9,col,h)
    w,q,r=cells(x+rock*.003,y+rock*.002,72,72,17)
    hide=smooth(.32,.07,w)
    folds=fbm(x+patina*.042,y+.03*rock,16,5,551,.54)
    col=gradient('9c8064','ddba8a',sat(.55+.18*patina+.28*wash))+c(10*chips+fine*8-23*hide+7*folds-28*scratch)
    h=.61*patina+.26*chips+.37*folds+.16*fine-.54*hide-scratch*.48
    output(10,col,h)
    a=np.sin(2*np.pi*113*x+.34*patina)
    b=np.sin(2*np.pi*113*y+.27*wash)
    weave=a*b*.27+.074*n(348,778,5)+.082*n(7,912,519)
    col=tint('eee6d9',.95+.025*rock+.036*patina+.031*wash+.064*fine+weave*.48)
    output(11,col,weave+rock*.2+patina*.43+fine*.076)
    # Alternating rings crossing over and under two rings in adjacent rows.
    mail=np.zeros_like(x)
    for j in range(-1,2):
        z=y*36+j
        row=np.floor(z)
        v=fract(z)-.5-j
        for i in range(-1,2):
            u=fract(x*23+row*.5)-.5+i
            e=u+np.cos(row*np.pi)*v*.22
            d=abs(np.sqrt(e*e+v*v*.43)-.451)
            ring=np.sqrt(sat(1-(d/.117)**2))
            mail=np.maximum(mail,ring*(1+.23*np.sin(u*5.)*np.sin(v*4.9)))
    col=tint('b9bbc1',.31+mail*.67+.05*patina+.05*grain)
    output(12,col,mail*4.2+fine*.09,1.12)
    wave=fbm(x+.028*patina,y+.024*wash,19,6,991,.51,1.7)+.36*chips
    output(15,tint('5d9186',.8+.1*wave),wave*2.27,.85)

if __name__=='__main__':
    if len(sys.argv)==1 or 'blocks' in sys.argv:
        blocks(0,'wall'); blocks(1,'road'); blocks(13,'limestone')
        lime(); shingles()
    if len(sys.argv)==1 or 'organic' in sys.argv:
        wood(2,True);wood(14)
        outcrop();gravel();turf()
    if len(sys.argv)==1 or 'organic' in sys.argv or 'bark' in sys.argv:
        bole()
    if len(sys.argv)==1 or 'armor' in sys.argv:
        armor()
    if len(sys.argv)==1 or 'fibre' in sys.argv:
        fibre()
    if len(sys.argv)==1 or 'limestone' in sys.argv:
        limestone()
    sheet=Image.new('RGB',(1536,1536))
    for i in range(16):
        p=dest/f'{i}.jpg'
        if p.exists():
            sheet.paste(Image.open(p).resize((384,384)),(i%4*384,i//4*384))
    sheet.save(ROOT/'output'/'surfaces.jpg',quality=94)
