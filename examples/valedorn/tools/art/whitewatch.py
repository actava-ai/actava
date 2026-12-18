"""The Bridle Stair and the hanging valley below Whitewatch."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from common import smooth, mix

def upper_pass(x, z, relief, atlas, grain, field):
    # Only the northern corner is affected. The road and both abutments
    # derive from the same survey the cartographer and the game load.
    region = np.s_[135:362, 561:887]
    X,Z=x[region],z[region]
    fixed = relief[region]
    g=grain[region]
    rz,west,east,width,top=atlas['highBridge']
    n=field(X,Z,17.731,4789,5)
    crag=field(X+.41*Z,Z,7.983,8769,4,.51,1.443)
    def spur(cx,cz,w,d,height):
        a,b=X-cx,Z-cz
        delta=np.hypot((a-.25*b)/w,b/d)+.072*g+.037*n
        return (height+g*6.61+n*5.07+crag*2.781)*smooth(1.642,.46,delta)
    # Two crags protect the hairpin. A hanging valley opens between the
    # west wall and the summit along a deep fracture running to the north.
    outer=spur(-77,-377,36.5,23.6,104.37)
    crown=spur(15,-404,37,29,116.47)
    west_end=spur(-51,-388,19,14.9,121.73)
    ridge=np.maximum.reduce((outer, crown, west_end, fixed))
    wall=np.maximum(abs(X-17)-21.32,abs(Z+406)-22.16)
    # North of the gate a short terrace projects above the far ravine.
    overlook=np.maximum(abs(X-17)-7.644,abs(Z+430.57)-6.243)
    wall=np.minimum(wall,overlook)
    # The plateau breaks into ribs as soon as it leaves the cut stone.
    # Warp the *edge*, never the level shelf beneath the bailey.
    mesa=smooth(15.3,0,wall+(crag*2.7+n*2.4)*smooth(.3,8.,wall))
    ridge=mix(ridge,top,mesa)
    foot=np.maximum(abs(X-west+1.62)-3.51,abs(Z-rz)-5.871)
    ridge=mix(ridge,top,smooth(8.731,0,foot))
    lip=smooth(5.,14.,abs(Z-rz))
    axe=(west+east)*.5+1.418*g+.136*(Z-rz)+.66*n+(.62+lip)*crag
    fan=smooth(4.,23.,Z-rz)
    border=abs(X-axe)-fan*(1.77+2.19*n)-.845*crag
    trough=smooth(15.281+1.62*lip,4.63,border)*smooth(42.,21.,abs(Z-rz+9.4))
    ridge=mix(ridge,45.808+5.912*g+6.55*n+1.276*crag,trough)
    # Worn stone crossing. The faceted bridge deck is independent of the
    # ground. Leave a level shelf on either side for the end masonry.
    for abutment in (west,east):
        edge=np.maximum(abs(X-abutment)-1.513,abs(Z-rz)-5.231)
        ridge=mix(ridge,top,smooth(5.813,0,edge))
    road=next(points for _,_,points in atlas['roads'] if [west,rz] in points)
    pts=road[road.index([-35,-309]):road.index([west,rz])+1]
    # Samples every 15 cm along the polyline. Filtering adjacent projections
    # keeps a continuous grade both across the camber and around bends.
    line=np.array(pts,dtype='f')
    length=np.hypot(*np.diff(line,axis=0).T)
    along=np.r_[0.,np.cumsum(length)]
    span=np.arange(0,along[-1],.15)
    track=np.column_stack([np.interp(span,along,a) for a in line.T])
    loc=np.where((Z < -311)&(Z > -408)&(X < 6)&(X > -117))
    distance,index=cKDTree(track).query(np.stack((X[loc],Z[loc]),axis=1),k=26,workers=4)
    weight=np.exp(-.691*(distance**2-distance[:,:1]**2))
    t=(weight*span[index]).sum(axis=1)/weight.sum(axis=1)
    # Quadratic easements compress the grade to zero at both ends.
    saddle=along[pts.index([-9,-351])]
    t-=saddle
    run=along[-1]-saddle
    lead=10.38
    travelled=np.where(t<lead,t*t/(2*lead),np.where(t>run-lead,
        run-lead-(run-t)**2/(2*lead),t-lead*.5))
    lower=62.-fixed[round((-309+576)/.75)-region[0].start,round((-35+576)/.75)-region[1].start]
    landing=6.
    descent=np.maximum(-t-1.1,0.)
    drop=np.where(descent<landing,descent**2/(2.*landing),descent-landing*.5)
    path=np.where(t<0,62.-lower*drop/(saddle-1.1-landing*.5),62.+(top-62.)*travelled/(run-lead))
    dist=distance[:,0]
    margin=smooth(12.971+1.622*n[loc],3.195,dist)
    surface=path-.05*smooth(.6,2.84,dist)*smooth(run-1.,run-8.,t)*smooth(0.,6.,t)
    margin*=smooth(6.,1.,X[loc])*smooth(-408.,-402.,Z[loc])
    ridge[loc]=mix(ridge[loc],surface,margin)
    # Round the divide between the two climbing legs. Adjacent points
    # may have chosen different legs separated by a 28 metre rise.
    cuts=smooth(2.08,5.7,dist)*smooth(16.,10.,dist)
    cuts*=smooth(-13.,-27.,X[loc])*smooth(-110.,-99.,X[loc])
    fair=gaussian_filter(ridge,2.19)
    ridge[loc]=mix(ridge[loc],fair[loc],cuts*.951)
    # Fair the inside of the hairpins. At a sharp bend the nearest
    # projection can jump between two stations several metres apart.
    # Filter the survey tangent without bringing the cliffs onto the road.
    mask=smooth(6.1,3.6,dist)*smooth(1.,11.,-t)
    mask=np.maximum(mask,smooth(4.6,2.5,dist)*smooth(-5.,6.,t)*smooth(run-4.,run-13.,t))
    ridge[loc]=mix(ridge[loc],gaussian_filter(ridge,1.537)[loc],mask)
    for abutment in (west,east):
        edge=np.maximum(abs(X-abutment)-1.137,abs(Z-rz)-4.596)
        ridge=mix(ridge,top,smooth(4.333,0.,edge))
    # The landing is level beside the old tower.
    terrace=np.maximum(abs(X-3)-11.632,abs(Z+349)-9.884)
    ridge=mix(ridge,62.,smooth(5.41,0.,terrace)*smooth(-10.15,-8.,X)*smooth(-361.,-357.15,Z))
    # Join the watchtower smoothly to the lower road, leaving its
    # foundations and the beacon itself on undisturbed level ground.
    approach=smooth(0.,-6.,X)*smooth(-22.,-15.,X)*smooth(-366.,-356.,Z)*smooth(-341.,-344.,Z)
    approach*=smooth(2.68,6.,np.hypot(X+5.181,Z+346.44))
    ridge=mix(ridge,gaussian_filter(ridge,1.8),approach)
    fixed[:]=mix(fixed,ridge,smooth(-313,-327,Z))
    return relief
