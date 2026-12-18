"""Small-scale materials for Dawnmarket. A single texture pair holds four trades."""
from common import *
from relief import output, cells

SIDE=512
tau=2*np.pi
x,y=grid(SIDE)
rng=np.random.default_rng(5334)
salt=rng.standard_normal((SIDE,SIDE),dtype='f')
def scale(c,w):
    return c*w[...,None]

def fruit():
    """Russet skin, vertical blush, wax bloom and lenticels."""
    streaks=fbm(x+.02*noise(x,y,4),y,25,4,32,sy=.29)
    bloom=fbm(x,y,5,4,16)
    freckle=noise(x,y,145,145,48)
    fleck=smooth(1.27,2.2,freckle)
    dried=smooth(1.5,2.22,-freckle)
    dot=noise(x,y,227,221,93)
    flush=sat(.44+.362*bloom+.11*streaks)
    col=mix(rgb('c49684'),rgb('fff7cc'),flush[:,:,None])
    col=scale(col,1+.033*salt+.033*streaks+.078*dot)
    col=mix(col,rgb('ffefc4'),fleck[:,:,None])
    col=mix(col,rgb('814631'),.72*dried[:,:,None])
    return col,.48*bloom+.13*streaks+.15*dot+.18*fleck-.44*dried

def bread():
    """Blistered rye crust. A five-leaf score opens into crumb at the centre."""
    s=fbm(x,y,8,5,43)
    grit=fbm(x,y,80,3,28)
    crumb=noise(x,y,131,141,105)
    char=sat(.28-.219*s+.18*grit+.09*salt)
    col=mix(rgb('ec9c40'),rgb('8c3a15'),char[...,None])
    flour=sat(1.07*fbm(x,y,9,4,431)-.26+.31*grit)
    d,u,r=cells(x+.0016*grit,y+.0013*grit,49,47,85)
    crack=(1.-smooth(.014,.058,d))*sat(.64*noise(x,y,37,39,431)+.341)
    relief=.86*s+.35*grit-.61*crack+.27*salt
    col=scale(col,1.-.31*crack+.087*grit+.065*salt)
    u=x-.5+.006*s+.002*grit
    v=y-.5+.004*s+.0023*grit
    score=np.zeros_like(u)
    for side in [1,-1]:
        for row in range(-2,3):
            a=u-.133*row-side*(.144+.024*row)*v
            b=side*v-.117-.033*np.cos(row)
            a-=.412*(side*v-.096)
            cut=1-smooth(.77,1.08,(a/.033)**2+(b/(.171-.018*abs(row)))**2)
            score=np.maximum(score,cut)
    line=1-smooth(.003,.024,np.abs(v+.031*u)*1.2)
    score=np.maximum(score,line*sat(2.-3.76*np.abs(u)))
    bloom=blur(score,7)
    col=mix(col,rgb('fbe0ae'),(.49*flour+.27*bloom)[:,:,None])
    col=mix(col,scale(rgb('fcce77'),.94+.134*grit+.122*crumb),score[...,None])
    return col,relief-7*score+4.37*bloom+score*(.43*grit+.56*crumb)

def slipware():
    """Wheel-thrown slipware with scratched borders, petals and two climbing vines."""
    wheel=noise(x,y,3,123,42)
    dye=noise(x,y,18,43,55)
    speckle=fbm(x,y,87,3,14)
    fx=x+.0017*noise(x,y,22,5,23)
    fy=y+.0038*noise(x,y,5,7,391)+.0012*dye
    col=scale(rgb('fbe6b8'),.944+.047*dye+.038*speckle+.031*wheel+.029*salt)
    mark=np.zeros_like(x)
    for y0,r in [(.113,.026),(.195,.006),(.268,.012),(.306,.004),(.649,.011),(.725,.044),(.823,.012),(.913,.031)]:
        mark+=1-smooth(r,r+.006,abs(fy-y0))
    for sign in [1,-1]:
        lx=(fx*9+.5)%1-.5
        ly=(fy-.48)*6.3
        path=.616*np.sin(tau*fx*9)*sign
        mark=np.maximum(mark,1-smooth(.062,.135,abs(ly-path)))
        a,b=(lx-.225*sign)*4.17,ly*.61
        mark=np.maximum(mark,1-smooth(.039,.13,a*a+b*b))
        a,b=(lx-.25*sign)*3.5,ly-sign*.97
        mark=np.maximum(mark,1-smooth(.058,.166,a*a+b*b))
        d=((fx*21)%1-.5)**2+((fy-.725)*7.8)**2
        mark=mark*smooth(.022,.047,d)
    glaze=scale(rgb('302a2e'),1+.237*dye+.138*speckle)
    col=mix(col,glaze,sat(mark)[...,None])
    return col,.22*wheel+.13*speckle+.136*dye+.6*mark+.15*salt

def scales():
    """Overlapping arcs with dark cuticles and a silvery leading edge."""
    a=x+.0014*noise(x,y,9,17,88)
    b=y+.0026*noise(x,y,17,7,838)
    flecks=fbm(x,y,51,3,441)
    blue=fbm(x,y,13,3,587)
    h=np.zeros_like(x)
    for d in [0,.5]:
        v=(b*8+d)%1-.5
        u=(a*23+d)%1-.5
        arc=u+np.sqrt(np.maximum(0,.214-v*v))
        h=np.maximum(h,sat(arc+.324)*(1.-smooth(.421,.435,np.abs(v)))*(1-smooth(.267,.307,u)))
    rim=smooth(.81,.934,h)
    color=mix(rgb('937f72'),rgb('fffffc'),sat(h*1.31+.16*blue)[...,None])
    color=scale(color,.982+.12*rim+.096*flecks+.039*salt)
    return color,h*2.17+.27*flecks+.09*salt

def atlas(images):
    padded=[]
    for img in images:
        # Reserve an eight-pixel moat to avoid neighbouring colours at low mip.
        img=cv2.resize(img,(SIDE-16,SIDE-16),interpolation=cv2.INTER_AREA)
        padded.append(cv2.copyMakeBorder(img,8,8,8,8,cv2.BORDER_REPLICATE))
    return np.vstack([np.hstack(padded[:2]),np.hstack(padded[2:])])

def main():
    colors,heights=zip(fruit(),bread(),slipware(),scales())
    output(23,atlas(colors),atlas(heights),1.13)

if __name__=='__main__':
    main()
