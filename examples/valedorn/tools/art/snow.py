"""Fresh wind-packed snow and old, fractured blue ice."""
from common import *
from relief import cells, output

def crystals():
    x,z=grid(1024)
    rng=np.random.default_rng(462375)
    def f(hz,n,k,g=.51,stretch=1):
        return fbm(x,z,hz,n,k,g,stretch)
    air=f(3,5,7281,.43,2)
    high=f(18,6,391,.61)
    snow=f(113,4,199, .71)
    streaks=fbm(x+.111*air+.013*high+.002*snow,z+.073*air,6,6,1463,.56,6)
    ripple=f(8,6,673,.48,4)
    crisp=np.maximum(0.,streaks*.722+ripple*.713+.174*high)
    grain=rng.standard_normal(x.shape,dtype='f')
    layer=np.tanh(air*.911)*6.164+streaks*2.87+1.472*ripple
    h=layer+np.sqrt(crisp)*4.681+1.447*high+.359*snow+.237*grain
    blue=rgb('aac1d0');white=rgb('f4f4f0')
    age=sat(.642+.214*air+.183*high+.121*ripple+.114*crisp+.071*grain)
    albedo=mix(blue,white,age[:,:,None])*(1.+.018*grain+.027*snow)[:,:,None]
    output(26,albedo,h,1.29)

    dist,_,_=cells(x+air*.046+high*.0064,z+streaks*.017,4,4)
    s,_,_=cells(x+.017*crisp+.036*air+.006*snow,z+.044*air+.017*high,9,8)
    layer=1.-smooth(.003,.026,np.abs(dist))
    seams=(1.-smooth(.002,.023,abs(s)))*smooth(-.18,.61,high+.37*air)
    veins=smooth(.26,.81,streaks+.61*high+.19*ripple)
    pits=np.maximum(.0,grain*.28+snow*.38-.43)*smooth(-.53,.58,high)
    crack=.997*layer+.531*seams
    body=sat(.349+.26*ripple+.18*air+.087*high+.034*grain+.43*veins)
    tint=mix(rgb('334b59'),rgb('a1bfd0'),body[:,:,None])
    color=mix(tint,rgb('cedfeb'),sat(crack*.924+1.07*pits)[:,:,None])
    h=1.29*air+.421*high+.139*snow+.346*ripple+.51*crisp-.89*pits-1.49*crack
    output(27,color,h,.922)

if __name__=='__main__':
    crystals()
