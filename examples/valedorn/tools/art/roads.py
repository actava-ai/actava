"""Grade the network as connected road profiles, carving cuttings above and
raising embankments below. Preserve castle foundations, fords and bridge decks."""
import numpy as np
import cv2
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import spsolve
from common import smooth,sat,mix

def engineer(height,atlas,center,road,protect):
    tracks=[]
    for width,surface,pts in atlas['roads']:
        for a,b in zip(pts[:-1],pts[1:]):
            n=int(np.ceil(np.linalg.norm(np.subtract(a,b))/.625))
            tracks.append(np.linspace(a,b,n+1))
    samples=np.unique(np.round(np.concatenate(tracks,axis=0),3),axis=0)
    x,z=samples.T
    index=cKDTree(samples)
    pairs=index.query_pairs(1.12,output_type='ndarray')
    a,b=pairs.T
    length=np.linalg.norm(samples[a]-samples[b],axis=1)
    edges=np.arange(len(a))
    D=coo_matrix((np.r_[-np.ones_like(a),np.ones_like(b)],(np.r_[edges,edges],np.r_[a,b])),shape=(len(a),len(x))).tocsr()
    def sample(field):
        u=(x/.75+768).astype('f').reshape(-1,1)
        v=(z/.75+768).astype('f').reshape(-1,1)
        return cv2.remap(field,u,v,cv2.INTER_LINEAR).reshape(-1)
    target=sample(height)
    # Retain the manually graded urban streets and iconic southern descent.
    def keep(x,z):
        city=smooth(89,77,abs(x))*smooth(105,97,abs(z))
        view=smooth(32,19,abs(x))*smooth(217,179,z)*smooth(63,78,z)
        return np.maximum(city,view)
    anchors=smooth(.967,1.,sample(protect))
    pinned=np.maximum(anchors,keep(x,z))
    # Iterated weighted least squares. Tighten gradients where wagons could
    # not climb, while preserving the relief of the long mountain roads.
    mass=1.+pinned**18*200000.
    mass[target<1.55]*=.7
    radius=10.37
    weight=(radius/np.maximum(.33,length))**2
    fixedWeight=weight.copy()
    soft=.286
    for it in range(14):
        A=D.T @ diags(weight) @ D + diags(mass)
        h=spsolve(A,mass*target)
        delta=abs(h[a]-h[b])/np.maximum(.33,length)
        strength=1.-np.minimum(pinned[a],pinned[b])**4
        correction=np.clip(1.+(delta/soft-1.)*.91,.81,2.56)
        weight=np.clip(weight*(1+strength*(correction-1)),fixedWeight,fixedWeight*128)
    # Evaluate the smoothed profile across the roadbed. Nearby side tracks
    # share a single height at a fork and all earthworks taper into the hillside.
    j,i=np.where(road<14.)
    X,Z=(i-768)*.75,(j-768)*.75
    gap,near=index.query(np.array([X,Z]).T,k=5,workers=4)
    weights=np.exp(-.68*(gap**2-gap[:,0:1]**2))
    desired=(h[near]*weights).sum(axis=1)/weights.sum(axis=1)
    old=height[j,i]
    lower=np.minimum(0,desired-old)
    # Keep fill out of the lake and high enough not to flood the trail.
    roadEdge=road[j,i]
    bank=smooth(-.848,1.35,old)
    flatten=smooth(7.3+np.minimum(6.,abs(lower)*.42),-.157,roadEdge)
    flatten*=np.maximum(bank,smooth(2.3,0.,roadEdge))
    flatten*=1.-np.maximum(keep(X,Z),smooth(.976,1.,protect[j,i]))
    # A slight crown sheds rain and leaves the verge below the centerline.
    crown=smooth(.52,3.,center[j,i])*.059
    height[j,i]=mix(old,desired-crown,flatten)
    return height
