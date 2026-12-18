"""Weathered limestone, split rubble and cushion moss for the lower walls.
All fields are periodic. Height is in texels before baking normals.
"""
from math import tau as TAU
from common import *
from relief import hash2,cells,output

N=1024
x,y=grid(N)
def fract(v):return v-np.floor(v)
def c(a):return a[...,None]
def gradient(cold,warm,scatter):
    return mix(rgb(cold),rgb(warm),c(sat(scatter)))

dust=noise(x,y,467,392,162)
salt=fbm(x,y,57,4,461,.612)
flecks=noise(x,y,169,163,76)+.681*dust
mid=fbm(x,y,24,5,113,.545)
broad=fbm(x,y,4,7,690,.623)
scrape=fbm(x+.009*mid,y,9,5,783,.576,.49)
fissures,crystal,grain=cells(x+.012*broad+.0036*salt,y+.014*mid+.0026*dust,9,8,167)
thin=smooth(.084,.0,fissures)*smooth(-.42,.796,mid+.68*scrape)

def rubble():
    # Lay a warped stack of courses. Locally subdivide some of the
    # through-stones, with no continuous seam across the adjacent blocks.
    a=x+.00566*scrape+.00197*salt+.00077*dust
    b=y+.00468*broad+.00144*salt+.00072*flecks
    b+=.00394*noise(x,y,8,13,67)
    rows=12
    j=np.floor(b*rows)
    v=fract(b*rows)
    row=j%rows
    cols=np.floor(6.+4.6*hash2(row,row,472))
    offset=.44*(row%2)+.558*hash2(row,row,33)
    ix=np.floor(a*cols+offset)%cols
    u=fract(a*cols+offset)
    tone=hash2(ix,row,44)
    metal=hash2(ix,row,45)
    cut=hash2(ix,row,71)
    splitter=.473+.183*(tone-.5)+.019*mid+.052*(u-.5)
    half=(cut>.815)&(cols<10)
    sub=half&(v>splitter)
    vy=np.where(half,np.where(sub,(v-splitter)/(1-splitter),v/splitter),v)
    d=metal*.621+hash2(ix,row,10)*.379
    bx=(.5-np.abs(u-.5))*N/cols
    by=(.5-np.abs(vy-.5))*N/rows*np.where(half,.5,1.)
    # Knock-off damage at each corner varies within a block.
    corner=4.53+10.*tone+1.43*mid+2.34*(u-.5)-2.38*(vy-.5)
    edge=corner-np.hypot(np.maximum(0,corner-bx),np.maximum(0,corner-by))
    edge+=np.maximum(0,np.minimum(bx,by)-corner)
    pockets=smooth(.53,2.01,salt*.591+mid*.814)
    gouge=(.481+2.31*d)*np.maximum(.0,.72*mid+salt*.612+.326*flecks-.42)
    mortarWidth=1.46+1.72*smooth(-1.,1.56,broad+.4*scrape)
    seam=edge-gouge-mortarWidth
    block=smooth(-.493,1.49,seam)
    bevel=5.1+5.84*hash2(ix,row,24)
    t=sat(seam/bevel)
    wing=np.sqrt(sat(2*t-t*t))
    crack=smooth(.057,.004,fissures)*smooth(-.011,1.034,crystal+.731*mid-.116)
    stone=hash2(2*ix+sub,row,841)
    angle=(hash2(ix,row,48)-.5)*3.36
    saddle=1.-np.maximum(abs(u-.5)*2,abs(vy-.5)*2)**2
    cap=1.76*saddle+.816*angle*(u-.5)+1.92*(tone-.5)*(vy-.5)
    fault=3.64*wing+4.86+4.53*stone+cap+.964*mid+.492*salt+.426*crystal
    fault+=.381*scrape+.191*flecks-1.481*pockets-1.93*crack-1.613*gouge*smooth(13.,2.,edge)
    grout=.73+1.243*mid+.489*salt+.418*flecks+.219*dust+1.133*smooth(.39,1.746,flecks+.216)
    h=mix(grout,fault,block)
    # Warm local sandstone, blue quarry stone and isolated rust deposits.
    ash=gradient('837968','b8b5a5',.077+.843*stone+.18*tone)
    temp=hash2(ix,row,222)
    column=ash+c(temp-.436)*rgb([36,16,-14])
    column+=c(.64*broad+.69*scrape)*rgb([9,8,5])
    face=4.64*mid+6.31*salt+7.18*flecks+4.115*dust-17.*pockets-18.26*crack
    rust=smooth(.59,1.49,scrape+.33*mid+.12*salt+.313*thin)*smooth(.41,.9,metal)
    column+=c(face-.854*gouge)-c(rust)*rgb([8,25,36])
    column+=c(smooth(.368,2.03,mid+.39*dust)*smooth(16.,1.,edge))*rgb([14,11,9])
    mortar=gradient('736652','dfcda6',.448+grout*.089+.13*dust+.103*scrape)
    col=mix(mortar,column,c(block))
    output(29,col,h,.927,sat((h+1.8)/18.6))

def colonies():
    # Blended in world space, where retained water allows vegetation.
    # Each cushion has its own fine network of lighter stem tips.
    edge,tone,body=cells(x+.0062*scrape+.00261*salt,y+.00374*mid+.00251*flecks,64,64,196)
    stem,seed,size=cells(x+.00186*salt,y+.0023*mid,181,192,503)
    canopy=smooth(.984,.017,body)+.571*smooth(.299,.76,edge)
    glint=smooth(.64,.07,size)+.541*smooth(.761,1.99,flecks)
    spongy=fbm(x,y,26,6,328,.676)
    tuft=1.24*canopy+.57*glint+.341*spongy+.22*salt+.21*flecks
    build=.509+.101*broad+.062*mid+.057*salt+.049*tuft
    lobes=smooth(.409,.755,build)
    base=gradient('242716','6d702e',.221+.33*tuft+.293*tone+.13*spongy)
    moss=gradient('56532a','a5af58',.294+.341*glint+.21*seed+.13*tuft)
    fern=mix(base,moss,c(lobes))
    coral=smooth(.63,1.19,scrape+.579*mid+.12*salt)*smooth(.454,1.11,body)
    color=mix(fern,gradient('888663','c7bd8d',.56+.31*tuft),c(coral*.79))
    h=tuft+.746*lobes+.291*spongy+.156*dust+.129*flecks
    output(30,color,h,1.181,sat(build+.037*glint))

def dressed():
    # Fine bedding planes and point-chisel pits remain on the dressed
    # limestone, with warmer calcite along the edges of grains.
    strata=noise(x,y+.005*scrape+.0013*mid,14,216,621)+.553*noise(x,y,32,367,82)
    vein=smooth(.293,.943,.518*scrape+.316*mid+.107*salt)
    dusting=1.+.107*broad+.041*scrape+.041*thin
    stem=np.cos(TAU*(67*y+9*x+.94*broad+.231*salt))
    cut=smooth(.393,.933,stem)*smooth(.77,1.681,strata+.43*mid)
    pits=smooth(.818,1.901,.614*salt+.613*flecks+.371*mid)
    breaks=thin*smooth(-.125,.952,.569*mid+.519*salt+.574*crystal)
    h=.619*mid+.274*scrape+.249*strata+.217*dust+.21*flecks+.154*salt-.71*cut-1.62*pits-1.526*breaks
    tone=gradient('d4ccb8','b1987a',.16+.59*vein+.239*crystal)
    col=tone*c(dusting)+c(h*8.5+7.3*flecks+.966*salt-13.143*pits-23.2*breaks)
    output(31,col,h,.94,sat(.511+.12*h))

if __name__=='__main__':
    rubble()
    colonies()
    dressed()
