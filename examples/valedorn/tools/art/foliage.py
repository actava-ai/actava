"""Botanical card studies drawn in local branch coordinates. Origin is the stem."""
from common import *
from math import sin,cos,pi,atan2
import random,sys
from scipy.ndimage import distance_transform_edt
from PIL import ImageDraw
R=random.Random(93871)
uniform,choice=R.uniform,R.choice
N=1024
def start(seed):
    global image
    R.seed(seed)
    image=np.zeros((N,N,4),'uint8')
def pt(p):
    return int(p.real*N),int(p.imag*N)
def clr(c,v=1):
    return tuple(min(255,max(0,int(f*v))) for f in c)+(255,)
def line(a,b,w,col):
    cv2.line(image,pt(a),pt(b),col,max(1,round(N*w)),cv2.LINE_AA)
def poly(points,col):
    cv2.fillPoly(image,[np.array([pt(p) for p in points],np.int32)],col,cv2.LINE_AA)
def dot(center,r,col):
    cv2.circle(image,pt(center),max(1,round(r*N)),col,-1,cv2.LINE_AA)
def angle(a):
    return complex(cos(a),sin(a))
def leaf(p,d,width,col,lit=1.,split=True):
    side=d*1j*width
    a=p+d*.32
    b=p+d*.62
    u=a+side;v=b+side*.82
    w=b-side*.87;f=a-side*.95
    poly([p,u,v,p+d,w,f],clr(col,lit))
    if split and abs(d)*N>11:
        poly([p,u,v,p+d],clr(col,lit*1.23))
        line(p,p+d*.88,.00086,clr(col,lit*1.32))
def finish(i):
    global image
    p=image.astype('f')/255
    p[:,:,:3]=np.minimum(1,p[:,:,:3]/np.maximum(p[:,:,3:],.228))
    p[:,:,:3]*=p[:,:,3:]
    p=cv2.resize(p,(512,512),interpolation=cv2.INTER_AREA)
    p[:,:,:3]/=np.maximum(.001,p[:,:,3:])
    p[:,:,3]=np.minimum(1,p[:,:,3]*1.28)
    idx=distance_transform_edt(p[:,:,3]<.20,return_distances=False,return_indices=True)
    p[:,:,:3]=p[idx[0],idx[1],:3]
    save(f'maps/leaf{i}.png',p*255,compress_level=6)
def grasses(idx):
    start(713+idx)
    grain=idx==9
    reed=idx==10
    flower=idx==4
    for i in range(182 if idx==2 else 57):
        p=complex(uniform(.059,.941),.01)
        bend=(p.real-.48)*.5+uniform(-.14,.14)
        h=uniform(.28,.82)*(1.-abs(bend)*.92)
        if grain or reed:h=uniform(.64,.83);bend*=.51
        if flower:h*=.78
        w=uniform(.002,.009 if idx==2 else .015)*(1.48 if reed else 1.)
        col=choice([(144,155,99),(182,166,91),(132,154,89),(141,153,91),(161,159,73)])
        if grain:col=(206,163,89)
        prev=p
        br=uniform(.72,1.16)
        for k in range(9):
            t=(k+1)/9
            b=p+complex(bend*t**1.83,h*(1-(1-t)**1.28))
            line(prev,b,w*(1.-t*.9),clr(col,(.37+t*.72)*br))
            prev=b
        if idx==2 and R.random()<.053:
            rad=uniform(.015,.05)
            for n in range(7):
                v=complex(bend*.073,.071)
                q=b+v*n/7
                line(q,q+complex((-1)**n*rad*.414,.021),.0025,clr((211,187,127),br))
        if grain:
            for j in range(12):
                top=b+complex(bend*.2,.12)*j/12
                v=complex((j%2-.5)*.017,.027)
                leaf(top,v,.31,(229,187,96),uniform(.78,1.05))
                line(top+v,top+v*2.6,.0012,clr((229,191,103)))
        if reed and R.random()<.22:line(b,b+complex(bend*.29,.083),.014,clr((97,67,40)))
    if flower:
        for i in range(21):
            a=complex(uniform(.21,.79),.012)
            b=a+complex(uniform(-.18,.18),uniform(.35,.92))
            line(a,b,.004,clr((98,128,57)))
            for j in range(4):
                leaf(a+(b-a)*uniform(.23,.76),complex((j%2-.5)*.175,.062),.25,(121,146,51))
            col=choice([(236,232,192),(188,139,237),(228,191,85),(220,218,183)])
            for j in range(6):
                leaf(b,angle(j*pi/3)*uniform(.019,.036),.37,col,uniform(.82,1.1))
            dot(b,.009,clr((207,133,45)))
    finish(idx)
def fronds():
    start(834)
    for i in range(6):
        a=.51+.022j
        b=complex(uniform(.17,.85),uniform(.53,.95))
        col=choice([(89,126,44),(126,158,66),(87,123,52),(160,169,71)])
        for j in range(24):
            k=j/24
            q=a+(b-a)*k
            line(q,q+(b-a)*.045,.004*(1-k*.86),clr(col,1.2))
            for sign in [-1,1]:
                u=(b-a)*angle(sign*uniform(.82,1.37))*.172*(1-k*.86)
                leaf(q,u,.166,col,uniform(.58,1.12)+k*.25)
    finish(3)
def strands():
    for idx in [18,19]:
        start(idx*11)
        for i in range(971):
            a=complex(uniform(.043,.95),.005)
            h=uniform(.32,.87)+.12*sin(a.real*24)
            v=uniform(-.048,.042)
            prev=a
            br=uniform(.35,1.15)
            for j in range(11):
                t=(j+1)/11
                p=a+complex((sin(a.real*13+t*9)*.014+v*t)*t,h*t)
                line(prev,p,uniform(.001,.006)*(1-t*.77),clr((198,180,157),br*(.6+t*.52)))
                prev=p
        finish(idx)
if __name__=='__main__':
    (ROOT/'output').mkdir(exist_ok=True)
    fronds()
    for i in (2,4,9,10):grasses(i)
    strands()
    from canopy import generate
    generate()
