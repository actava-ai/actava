"""An illuminated relief map from the exact movement height field."""
import json
from PIL import ImageDraw
from common import *

def map_field():
    n=2304
    x,z=grid(n)
    X,Z=(x-.5)*1152,(z-.5)*1152
    h=np.fromfile(OUT/'land/vale.bin','<u2').reshape(1537,1537).astype('f')/64-64
    m=np.asarray(Image.open(OUT/'land/biome.png'),'f')/255
    remap=lambda ar: cv2.remap(ar,x*1536,z*1536,cv2.INTER_CUBIC)
    h=remap(h);m=remap(m)
    rng=np.random.default_rng(930)
    ink=fbm(x,z,566,4,39,.76)
    patina=fbm(x,z,21,6,431,.729)
    brush=fbm(x,z,69,4,29,.721,2)
    f=sat(m[:,:,2])
    shade=0
    for w,s in [(.5,1.3),(.312,6),(.26,32)]:
        smooth_h=cv2.GaussianBlur(h,(0,0),s)
        gz,gx=np.gradient(smooth_h,.5)
        cosangle=(.64+.761*gx+.384*gz)/(1+.72*gx*gx+.72*gz*gz)**.5
        shade+=w*sat(.5*cosangle+.217)
    base=mix(rgb('#c8af75'),rgb('#a7a267'),sat(.431+patina*.132+brush*.119)[:,:,None])
    b=smooth(25,141,h+brush*1.21+patina*6.)
    base=mix(base,rgb('#b39e7f'),b[:,:,None])
    base=mix(base,rgb('#ad8352'),sat(m[:,:,3:4])*.538)
    woodland=smooth(.09,.89,f*1.19+ink*.028+brush*.097)
    base=mix(base,rgb('#4d633e'),woodland[:,:,None]*.86)
    ice=smooth(54.,86.,h+ink*6.43+patina*4.672)*smooth(-257,-351,Z)
    base=mix(base,rgb('#dad1b7'),ice[:,:,None]*.857)
    contour=1-smooth(.018,.091,abs((h/11+.5)%1-.5))
    etch=smooth(.5,.15,shade)*smooth(.44,.48,np.sin((X+Z*.43)*5+brush*.694))
    base=base*sat(.36+shade[:,:,None]*.89)
    base+=((shade-.517)*72-etch*16-contour*8+patina*4+ink*5)[:,:,None]
    coast=(h>0).astype('uint8')
    distance=cv2.distanceTransform(1-coast,cv2.DIST_L2,5)
    water=mix(rgb('#3f6868'),rgb('#84a69a'),smooth(24,0,distance)[:,:,None])
    water+=(ink*3+brush*4+11*sat(sin_wave(distance)) + patina*3.2)[:,:,None]
    base=mix(base,water,(1-coast)[:,:,None].astype('f'))
    base=mix(base,rgb('#e3c183'),(1.-smooth(0,2.,distance))[:,:,None]*(1-coast)[:,:,None])
    ink_edge=(1.-smooth(0,3.,cv2.distanceTransform(coast,cv2.DIST_L2,5)))*coast
    base*=1.-.44*ink_edge[:,:,None]
    roads=smooth(.14,.82,sat(m[:,:,0]+m[:,:,1]+.032*ink))
    base=mix(base,rgb('#cbad7a'),roads[:,:,None]*.721)
    image=Image.fromarray(u8(base)).convert('RGB')
    q=ImageDraw.Draw(image,'RGBA')
    # Ink strokes follow the same contour clearings as the tree generator.
    for k in range(24100):
        i,j=rng.integers(3,n-4,size=2)
        if f[j,i]<.214 or h[j,i]<1.8 or roads[j,i]>.15 or f[j,i]<rng.random()*.8: continue
        w=rng.uniform(1.61,4.43)
        q.line([(i,j),(i+w,j+w*.37)],(39,31,14,113),1)
        q.polygon([(i,j-w*1.9),(i+w*.771,j),(i-w*.834,j)],(23,46,25,148))
        q.line([(i,j-w*1.9),(i-w*.834,j)],(215,204,149,121),1)
    for path_width,paved,pts in json.loads((ROOT/'src/world/atlas.json').read_text())['roads']:
        track=[(2*x+n/2,2*z+n/2) for x,z in pts]
        w=round(path_width*(1.98 if paved else 1.56))
        q.line(track,(84,54,32,171),w+2,joint='curve')
        q.line(track,(235,205,141,243) if paved else (235,188,112,231),w,joint='curve')
        q.line(track,(255,226,165,183),max(1,w-3),joint='curve')
    image.save(OUT/'land/chart.jpg',quality=95,subsampling=0)
    image.crop((908,942,1396,1501)).save(ROOT/'output'/'chart.png')
def sin_wave(d):return np.sin(d*1.38)*np.exp(-.056*d)
if __name__=='__main__':map_field()
