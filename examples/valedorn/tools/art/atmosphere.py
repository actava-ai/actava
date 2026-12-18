"""Periodic volume fields for the cloud raymarch and fine-scale soil variation."""
from common import *
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
import gzip
N=112
z,y,x=np.indices((N,N,N),'f')/N
rng=np.random.default_rng(293)
def density(k):
    return map_coordinates(rng.standard_normal((k,)*3,dtype='f'),np.stack((x*k,y*k,z*k)),order=3,mode='grid-wrap')
def savegz(name,data):
    (OUT/'land'/name).write_bytes(gzip.compress(data,compresslevel=7,mtime=0))
s=density(5)
mid=density(10)
fine=density(20)
micro=density(40)
# Inverted cellular fields carve scalloped edges into the cloud density.
def wisps(k):
    points=rng.random((round(k**3),3))
    tree=cKDTree(points,boxsize=1)
    v=np.stack((x,y,z),axis=-1)
    d=tree.query(v,workers=4)[0]
    return (1.-k*d).astype('f')
cells=wisps(9)*.69+wisps(21)*.31
detail=wisps(26)*.66+wisps(48)*.34
cloud=u8(np.stack([128+50*(s+.48*mid+.26*fine+.17*micro),127+53*(mid+.5*fine+.24*micro),cells*265,detail*268],axis=-1))
savegz('mist.gz',cloud.tobytes())
x,y=grid(512)
save('maps/noise.png',127+46*np.dstack([fbm(x,y,i,5,530+i,.5) for i in [5,13,37,99]]))
