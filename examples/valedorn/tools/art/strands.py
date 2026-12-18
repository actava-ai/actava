"""Tapered groups of individual hairs for the curved outer layer of a groom.
Each field describes a whole lock. The shaft runs along increasing V."""
from common import *

def grow(layer,tufts,amount,frizz,breadth):
    size=2048
    value=np.zeros((size,size,2),np.uint8)
    rng=np.random.default_rng(43357+layer*694)
    for tuft in range(tufts):
        x0=.126+.747*(tuft+.5)/tufts+rng.normal(0,.042)
        tip=.5+(x0-.5)*rng.uniform(.471,1.041)+rng.uniform(-.111,.111)
        wave=rng.uniform(4,9.)
        root=rng.random()*6.28
        span=rng.uniform(.737,.974)
        tint=rng.uniform(155,215)
        for strand in range(amount):
            phase=root+rng.normal(0,.263)
            a=x0+rng.normal(0,.025)
            b=tip+rng.normal(0,.036)
            radius=rng.uniform(2.7,6.3)*breadth
            end=min(.996,span+rng.normal(0,.062))
            q=np.linspace(rng.uniform(.001,.109),end,103)
            x=mix(a,b,q)+frizz*np.sin(phase+wave*q)*(q+.29)
            x+=rng.uniform(.003,.019)*np.cos(phase*3+rng.uniform(7,22)*q)
            c=int(min(255,max(86,tint+rng.normal(0,32))))
            points=np.round(np.stack((x,q),axis=1)*size).astype('i')
            for start,stop,rad in [(0,7,.52),(6,17,.81),(16,78,1.),(77,93,.744),(92,99,.521),(98,103,.235)]:
                cv2.polylines(value,[points[start:stop]],False,(c,255),max(1,round(radius*rad)))
    mask=cv2.resize(value,(512,512),interpolation=cv2.INTER_AREA).astype('f')
    u,v=grid(512)
    alpha=mask[...,1]*smooth(0.,.051,np.minimum(u,1.-u))
    t=np.where(mask[...,1]>.01,mask[...,0]*255/np.maximum(1,mask[...,1]),167.)
    t*=.846+.154*smooth(.019,.243,v)
    save('maps/leaf%d.png'%layer,np.dstack([t,t,t,alpha]),compress_level=6)
if __name__=='__main__':
    grow(35,21,27,.017,1.15)
    grow(36,12,15,.036,.976)
    grow(37,22,21,.076,1.244)
