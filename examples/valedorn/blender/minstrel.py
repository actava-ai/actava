"""Five-course, rib-backed lute in the minstrel's chest frame, in metres."""
from person import *

def lute(f):
    f.group('Pearwood lute')
    j='spine'
    angle=.359
    def frame(u,v,z):
        x=.139+u*cos(angle)+v*sin(angle)
        y=1.236-u*sin(angle)+v*cos(angle)
        return V((x/.808,y,(z-.361)/.952))
    f.transform=frame
    maple,ebony,pear=0xefbe73,0x472812,0x984527
    n=38 if f.detail else 14
    def outline(t):
        return (.227*cos(t),.168*sin(t)*(1.+.414*cos(t)))
    def belly(u,v,i,k):
        x,y=outline(TAU*u)
        return (x*v,y*v,0.)
    def bowl(u,v,i,k):
        x,y=outline(TAU*u)
        a=v*pi/2
        return (x*cos(a),y*cos(a),.014+.139*sin(a))
    f.surface(belly,n,1,14,maple,j,closed=True)
    f.surface(lambda u,v,i,k:(*outline(TAU*u),v*.014),n,1,14,ebony,j,closed=True)
    f.surface(bowl,n,8 if f.detail else 4,14,pear,j,closed=True)
    if f.detail:
        for u in arc(0,1.,16)[:-1]:
            f.tube([bowl(u,v,0,0) for v in arc(0,1,9)],.0026,GOLD,RIM,j,4,ref=(0,1,0))
        f.tube([(*outline(t),0) for t in arc(0,TAU,n)[:-1]],.004,14,ebony,j,5,closed=True,ref=(0,0,1))
    f.box((-.395,0,.009),(.413,.068,.056),14,pear,j,bevel=.013 if f.detail else 0.)
    f.box((-.366,0,-.017),(.456,.071,.019),14,ebony,j)
    f.box((-.587,0,-.029),(.011,.077,.015),HORN,0xfff5d7,j)
    f.box((-.622,0,.067),(.174,.082,.034),14,ebony,j,rot=(0,1.17,0),bevel=.009 if f.detail else 0)
    f.box((.108,0,-.008),(.023,.132,.026),14,ebony,j)
    f.box((.102,0,-.029),(.009,.082,.018),HORN,0xffffcd,j)
    f.ball((-.062,0,-.002),(.053,.053,.008),MATTE,0x130b0a,j,18 if f.detail else 9,5)
    for s in [-1,1]:
        for i in range(5):
            y=(.05+i*.029)*s
            x=-.589-i*.011
            z=.009+i*.03
            f.tube([(x,.034*s,z),(x,.058*s,z)],.005,14,pear,j,5)
            f.ball((x,.066*s,z),(.008,.012,.013),14,ebony,j,6,4)
    if f.detail:
        for r in [.053,.059,.067]:
            f.ring((-.062,0,-.006),r,r,.003,GOLD,0xb16729,j,27,5,rot=(pi*.5,0,0))
        for i in range(6):
            t=i*TAU/6
            profile=[(.037*cos(t+v)-.062,.037*sin(t+v),-.012) for v in [-pi*.5,0.,pi*.5]]
            f.tube(profile,.003,14,maple,j,4,ref=(0,0,1))
        for i in range(1,10):
            x=.102-.689*2**(-i/12)
            f.tube([(x,-.035,-.025),(x,.035,-.025)],.00194,GOLD,RIM,j,4)
        for i in range(-2,3):
            for dy in [-.00162,.00162]:
                f.tube([(.102,.016*i+dy,-.038),(-.587,.012*i+dy,-.037)],.000861,GOLD,0xffeab5,j,4,ref=(0,1,0))
    f.transform=None
