"""Seamless cellular fields and height-to-normal baking for tileable maps."""
from common import *

def hash2(a,b,k=0):
    return (np.sin(a.astype('d')*89.321+b.astype('d')*33.643+k*132.54)*73421.22%1).astype('f')
def cells(a,b,u,v,seed=1):
    # Second nearest neighbour gives a web of cell walls.
    w,h=a*u,b*v
    i,j=np.floor(w),np.floor(h)
    m1=np.full_like(w,4);m2=m1.copy();shade=m1.copy()
    for dx in range(-1,2):
        for dy in range(-1,2):
            s,t=(i+dx)%u,(j+dy)%v
            sx=hash2(s,t,seed)
            sy=hash2(s,t,seed+17)
            d=(w-i-dx-sx)**2+(h-j-dy-sy)**2
            shade=np.where(d<m1,hash2(s,t,seed+3),shade)
            m2=np.minimum(m2,np.maximum(d,m1))
            m1=np.minimum(m1,d)
    return np.sqrt(m2)-np.sqrt(m1),shade,np.sqrt(m1)

def output(index,col,h,strength=1,relief=None):
    h=h.astype('f')
    # Baking shade from several small neighbourhoods keeps the fine grooves dark
    # at distance without adding any sun direction to the material.
    oc=np.zeros_like(h)
    for s in (1.4,4,10,24):
        filt=cv2.GaussianBlur(np.pad(h,80,mode='wrap'),(0,0),s)[80:-80,80:-80]
        oc+=np.clip((h-filt)/s,-1.2,.37)*.23
    shade=np.clip(1+oc,.42,1.13)
    albedo=col*shade[:,:,None]
    hs=blur(h,.51)
    dx=(np.roll(hs,1,axis=1)-np.roll(hs,-1,axis=1))*.5*strength
    dy=(np.roll(hs,1,axis=0)-np.roll(hs,-1,axis=0))*.5*strength
    nz=1/np.sqrt(1+dx**2+dy**2)
    if relief is None:
        r1,r2=np.percentile(h,[.8,99.5])
        relief=(h-r1)/(r2-r1)
    normals=np.dstack([.5+dx*nz*.5,.5+dy*nz*.5,relief])
    save(f'maps/{index}.jpg',albedo,quality=93,subsampling=0)
    save(f'maps/{index}n.jpg',normals*255,quality=93,subsampling=0)
    print(f'{index}: {np.round(np.mean(albedo,(0,1)),1)}',flush=True)
