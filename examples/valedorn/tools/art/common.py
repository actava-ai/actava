"""All source fields, contours, patterns and palette colors are authored here."""
from pathlib import Path
import numpy as np
import cv2
from PIL import Image
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public'
cv2.setNumThreads(4)
def sat(t):
    return np.clip(t,0,1)

def smooth(a,b,x):
    s=sat((x-a)/(b-a))
    return s*s*(3-2*s)

def mix(a,b,w):
    return a+(b-a)*w

def u8(x):
    return np.clip(x,0,255).astype(np.uint8)

def rgb(c):
    if isinstance(c,str):
        c = bytes.fromhex(c.lstrip('#'))
        return np.array(list(c),'f')
    return np.array(c,'f')

def grid(n):
    p=np.arange(n,dtype='f')/n
    return np.meshgrid(p,p)

def noise(x,y,fx,fy=None,seed=1):
    """Periodic, bicubic continuous value noise."""
    fx=max(round(fx),1)
    fy=max(round(fy or fx),1)
    # Large-world fields only need a periodic sample covering the level.
    if fx>3400 or fy>3400:
        return noise(x*(fx/3200),y*(fy/3200),3200,3200,seed)
    v=np.random.default_rng(seed).standard_normal((fy,fx),dtype='f')
    return cv2.remap(v, (x*fx).astype('f'), (y*fy).astype('f'), cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)

def fbm(x,y,f,n=5,seed=0,g=.53,sy=1):
    s=0
    for k in range(n):
        s=s+g**k*noise(x,y,f*2**k,sy*f*2**k,seed+17*k)
    return s

def blur(x,s):
    if s<.1:return x
    return gaussian_filter(x,s,mode='wrap')

def save(path,x,**kwargs):
    p=OUT/path
    p.parent.mkdir(exist_ok=True,parents=True)
    Image.fromarray(u8(x)).save(str(p),**kwargs)
