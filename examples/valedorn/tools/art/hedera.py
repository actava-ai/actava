"""Lobed blades of the ivy that grows in the wet joints of the curtain wall."""
from math import sin,cos,pi
import foliage as f
from foliage import uniform,line,poly,clr
from common import fbm,noise,mix,grid,u8,rgb,sat,np,cv2

def generate():
    f.start(84133)
    axis=.488+.299j
    tips=[.077+.119j,.047+.573j,.463+.946j,.946+.641j,.921+.097j]
    sinuses=[.466+.225j,.22+.394j,.322+.548j,.641+.53j,.792+.389j,.523+.218j]
    for j,tip in enumerate(tips):
        for k in range(2):
            end=sinuses[j+k]
            edge=[]
            d=tip-end
            for i in range(61):
                a=i/60
                side=(-1 if k else 1)*(.052*sin(pi*a**.751)**1.6+
                    uniform(.002,.008)*sin(i*1.61)*sin(pi*a))
                edge.append(end+d*a+1j*d/abs(d)*side)
            poly([axis,*edge],clr((82,119,63),.929+.119*cos(6*j+k*4.1)))
    mask=f.image[:,:,3]>0
    x,y=grid(f.N)
    shade=fbm(x,y,5,6,4532,.617)
    n=noise(x,y,257,342,29123)
    mineral=fbm(x,y,17,5,4262,.536)
    edge=cv2.distanceTransform(mask.astype('uint8'),cv2.DIST_L2,3)
    patina=sat(.168+.392*shade+.189*mineral+.123*n)
    color=mix(rgb('5d8135'),rgb('b6b963'),patina[:,:,None])
    color=mix(color,rgb('985826'),sat((mineral+.4*n-.781)*.693)[:,:,None])
    color=mix(color,rgb('cca455'),sat(1.-edge*.392)[:,:,None]*.63)
    f.image[:,:,:3]=u8(color*(.921+.064*n[:,:,None])*(.291+1.382*f.image[:,:,1:2]/255))
    for j,tip in enumerate(tips):
        v=tip-axis
        c=(155,176,93)
        for i in range(17):
            t=i/17
            p=axis+t*v
            line(p,p+v/17,.0071*(1.-t*.886),clr(c,1.-.194*t))
            for sign in [-1,1]:
                w=uniform(.049,.157)*(.22+.78*sin(t*pi))
                vector=v/abs(v)*complex(.75,sign*.86)*w
                a=p+vector*.46+.091*v
                b=p+vector+.134*v
                line(p,a,.00178,clr(c,.796))
                line(a,b,.00102,clr(c,.714))
                line(a,b-vector*.31j,.00107,clr(c,.718))
    f.image[~mask]=0
    line(.514+.019j,.495+.134j,.018,clr((133,96,53)))
    line(.495+.134j,axis,.014,clr((141,128,84)))
    line(.494+.084j,axis,.004,clr((164,161,86)))
    f.finish(65)

if __name__=='__main__':
    generate()
