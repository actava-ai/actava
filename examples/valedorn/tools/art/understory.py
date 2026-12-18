"""Two metre seamless forest floor and a cutout of a curled beech leaf."""
from common import *
from relief import output
from math import sin,cos,tau
import random

def botanical(u,v,seed):
    # u runs from petiole to tip, v across the blade in half widths.
    t=sat(u)
    half=sat(np.sin(np.pi*t**.851))**.696*(1.+.136*t)
    teeth=abs(np.sin(39.*t+np.sign(v)*.536))
    edge=half*(.94+.06*teeth+.046*np.sin(21*t+seed))
    y=v-.066*np.sin(u*9.16+seed)
    lateral=np.abs(y)
    broken=.134*smooth(.74,.97,np.sin(u*24+seed*15)+.31*np.sin(y*28.))
    blade=(lateral<edge-broken)&(u>=0)&(u<1)
    main=(u>-.24)&(u<.934)&(lateral<.034*(1.-t*.78))
    vein=t*8.7-np.sign(y)*.148-lateral*(1.36+t*.286)
    veins=(1.-smooth(.014,.071,abs(vein-np.round(vein))))*sat(1.-lateral)
    tip=1.-smooth(.63,1.,t)
    fold=.615+half*.325+.072*np.sin(y*4.1+seed)+.097*(y>0)
    curled=.614-lateral*.73+np.cos(u*5.1+seed)*.23+np.sin(vein*tau)*.072
    return blade|main,fold+veins*.31*tip+main*.249,curled+.277*main+.123*veins

def leaf():
    x,y=grid(512)
    mask,light,_=botanical(y*1.32-.28,(x-.5)*2.62,1.487)
    blight=fbm(x,y,7,6,333,.657)
    rot=fbm(x,y,12,4,739,.676)
    fleck=(rot+blight)>.4
    tint=mix(rgb('ac6139'),rgb('ead389'),sat(.62+.34*blight)[:,:,None])
    detail=fbm(x,y,72,3,461,.58)
    stain=1.-smooth(1.11,2.17,rot+.376*blight)*.64
    tint*=((light+detail*.07)*stain)[:,:,None]
    holes=smooth(2.6,3.4,rot+detail*.714)*fleck
    alpha=mask*(1.-holes)
    from scipy.ndimage import distance_transform_edt
    ii=distance_transform_edt(alpha<.2,return_distances=False,return_indices=True)
    save('maps/leaf40.png',np.dstack([tint[ii[0],ii[1]],alpha*255]))

def mulch():
    n=1024
    x,z=grid(n)
    r=random.Random(589)
    un=r.uniform
    broad=fbm(x,z,6,5,271)
    crumbled=fbm(x,z,34,5,733,.639)
    silt=fbm(x,z,160,4,695,.579)
    chips=fbm(x,z,131,3,557,.618,1.416)
    stone=smooth(.89,1.74,chips+crumbled*.364)
    moss=smooth(.14,1.64,broad+.51*crumbled+.284*silt)
    h=broad*1.7+crumbled*.867+silt*.67+chips*.333+stone*2.
    c=mix(rgb('574333'),rgb('656a38'),moss[:,:,None])
    c=mix(c,rgb('9d907f'),stone[:,:,None])
    c+=(9.*crumbled+11.*chips+7.*silt)[:,:,None]
    # Local coordinates wrap both edges. The same kernel draws long twigs
    # with buds and straighter strands of shed fir needles.
    def coords(ax,az,len,w,a,halo):
        u=cos(a);v=sin(a)
        left,top=np.floor([ax,az]).astype(int)
        size=int(np.ceil(len*(1.+halo)+w+2.))
        dx=np.arange(-size,size+1,dtype='f')
        tx,ty=np.meshgrid(dx,dx)
        ids=(np.arange(top-size,top+size+1)[:,None]%n,np.arange(left-size,left+size+1)[None,:]%n)
        return (tx*u+ty*v)/len,(ty*u-tx*v)/w,ids
    for k in range(3760):
        a=un(0,tau);ax=un(0,n);az=un(0,n)
        twig=k<136
        length=un(26.,107.) if twig else un(9.,32.)
        width=un(.94,3.41) if twig else un(.49,1.19)
        t,y,idx=coords(ax,az,length,width,a,.0)
        f=sat(t)
        d=np.abs(y+np.sin(t*6.1+k)*f*.583)
        bound=(t>=0)&(t<=1)&(d<1.-.46*f)
        rows,cols=np.where(bound)
        v,u=idx[0][rows,0],idx[1][0,cols]
        col=rgb(r.choice(['75644c','8b6a4f','937557','684b39'] if twig else ['c0a058','b69252','9b6540','a77a44','695236','706441']))
        light=1.-.26*d[bound]+silt[v,u]*.094
        c[v,u]=light[:,None]*col
        h[v,u]+=width*(1.32-.644*d[bound])
    # Rolled blades, exposed stalks and brown spots on decomposing leaves.
    for k in range(983):
        length=un(18,59)
        width=length*un(.156,.351)
        t,v,idx=coords(un(0,n),un(0,n),length,width,un(0,tau),.0)
        shape,tone,ridge=botanical(t,v,k)
        broken=shape&(silt[idx]*.473+chips[idx]*.403+crumbled[idx]*.274<un(.6,2.32))
        cols=rgb(r.choice(['b07942','976541','915e3e','d99853','83492d','8f8960','947450','6b5d34','69472e']))
        light=tone+.079*silt[idx]+.117*crumbled[idx]
        c[idx]=np.where(broken[:,:,None],light[:,:,None]*cols,c[idx])
        h[idx]+=broken*(1.71+ridge*1.93-.157*silt[idx])
    output(21,c,h,.846)

if __name__=='__main__':
    leaf()
    mulch()
