"""Incise the hanging valleys, then compute the snow and rock microrelief.

The large geometry grid is shared with the skyline and shadow paths. Smaller
avalanche paths and the ice line live on a second, denser grid. Both use the
same pass of downhill transport.
"""
from common import OUT, cv2, Image, np, sat, smooth, mix, u8

def soften(q,s):
    return cv2.GaussianBlur(q,(0,0),s)

def transport(y,step,radius,duration,reach):
    # Integrate water from uphill neighbours into the current cell.
    # Expansion / convergence follows the Jacobian of the displaced grid.
    h=soften(y,radius)
    gz,gx=np.gradient(h,step)
    inclination=np.hypot(gx,gz)
    scale=reach/np.maximum(.248,inclination)
    du=gx*scale
    dv=gz*scale
    div=np.gradient(du,axis=1)+np.gradient(dv,axis=0)
    loss=np.clip((1.+div)*.968,.27,1.78)
    j,i=np.indices(y.shape,dtype='f')
    trace=cv2.convertMaps(i+du,j+dv,cv2.CV_16SC2)
    water=np.ones_like(y)
    for _ in range(duration):
        water=1.+loss*cv2.remap(water,*trace,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        np.minimum(water,369.,out=water)
    return np.log1p(water*.081),inclination

def ranges(x,z,base):
    from terrain import field,axes
    # Suppress small peaks within onlapping sediment, keep the main spines.
    region=smooth(844,1610,np.hypot(x,z))
    main=soften(base,1.371)
    slip=soften(base,4.81)-main
    h=mix(base,main,.51+.33*smooth(-14,19,slip))
    supply,slope=transport(h,9.,3.1,36,1.321)
    valley=(.9-soften(supply,1.118))*smooth(.036,.66,slope)
    angle=field(x,z,260,8102,4,.517)
    cracks=field(x+angle*9,z+angle*6,96,9374,4,.56)
    h+=valley*(14.71+9.3*smooth(285,765,base))
    h+=9.*angle-6.27*abs(cracks)
    h+=np.clip(slip,-32.,36.)*.243
    h+=smooth(531,885,h)*18.
    h=mix(base,h,region)

    # Refine the relief at 4.5 m, cutting narrow couloirs into the larger
    # drainage paths. Tilt the strata through adjoining crags and spurs.
    hx,hz=axes(2049,9216)
    high=cv2.remap(h,hx/9.+512,hz/9.+512,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    region=smooth(844,1610,np.hypot(hx,hz))
    runoff,face=transport(high,4.5,2.36,23,1.18)
    scar=field(hx+hz*.16,hz,109,4172,5,.61,1.27)
    tooth=field(hx+scar*3.,hz-scar*2.,21,8231,3,.55,1.18)
    strata=np.sin((high+hx*.239+hz*.136+scar*3.9)*.1674)
    flow=soften(runoff,.724)
    gate=smooth(.1,.92,face)
    corrugation=.634*scar+1.24*tooth+np.tanh(strata*2.)*.927
    grooved=(.768-flow)*6.246*gate+.64*scar+corrugation*(.27+.73*gate)
    high+=grooved*region
    ground=high[::2,::2]
    # Use the original height *exactly* at the apron adjoining the game map.
    ground[region[::2,::2]==0]=base[region[::2,::2]==0]

    detail=high+(tooth*.584+scar*.306)*(.3+.7*gate)
    dz,dx=np.gradient(detail,4.5)
    upward=1./np.sqrt(1+dx*dx+dz*dz)
    drift=soften(detail,4.251)-detail
    exposed=smooth(7.,-11.,drift)
    aspect=-dz*upward
    level=high+51.*scar+12.*tooth-55.*aspect
    lee=11.*np.tanh(drift*.09)+9.*tooth
    perennial=smooth(438,631,level+lee)
    accum=sat(.3*flow+.28*smooth(-16.,16.,drift))
    stability=upward+.156*accum-.053*exposed+perennial*.112+tooth*.057
    shelf=smooth(.545,.791,stability)
    cover=smooth(368.,605.,level+accum*93.-exposed*43.)*shelf
    thin=smooth(711.,978.,level)*smooth(.305,.646,stability)*.59
    snow=sat(np.maximum(cover,thin))
    # Stereographic normal encoding is linear enough to filter over crests.
    k=upward/(1.+upward)
    meta=np.dstack((.5-.5*dx*k,.5-.5*dz*k,snow))
    Image.fromarray(u8(meta*255+.5)).save(OUT/'land'/'glacier.jpg',quality=92,subsampling=0)
    print('Snow cover at elevations above 500m: %.2f%%' % (100*snow[high>500].mean()))
    return np.clip(ground,-12,3700)

if __name__=='__main__':
    from terrain import alpine,axes
    x,z=axes(1025,9216)
    far=ranges(x,z,alpine(x,z))
    np.rint((far+64)*16).astype('<u2').tofile(OUT/'land'/'range.bin')
