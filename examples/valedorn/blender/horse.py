import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from person import *
BAY=0x98492d; RUSSET=0x9e5230; DARKBAY=0x6b3826;SOCK=0xd5c1a4;FET=0x34221d
TACK=0x512d20;EDGE=0x8f5838;IRONWORK=0xb1a283;BRASS=0xcf9854
MANE_C=0x2d231e
def rig(f):
    f.joint('root',[0,0,0])
    f.joint('barrel',[0,1.26,0],'root')
    f.joint('neck',[0,1.439,-.573],'barrel')
    f.joint('poll',[0,1.955,-1.025],'neck')
    for s,k in SIDES:
        f.joint('ear.'+k,[s*.087,2.044,-1.116],'poll')
        def chain(names,x,rows):
            last='barrel'
            for name,(y,z) in zip(names,rows):
                f.joint(name+'.'+k,[x*s,y,z],last)
                last=name+'.'+k
        chain(['fore','elbow','knee','wrist','frontFoot'],.181,[(1.28,-.56),(.901,-.488),(.532,-.656),(.192,-.606),(.098,-.662)])
        chain(['hind','stifle','hock','fetlock','rearFoot'],.172,[(1.304,.621),(.861,.424),(.529,.836),(.182,.75),(.098,.687)])
    f.joint('tail',[0,1.436,.941],'barrel')
    f.joint('switch',[0,.954,1.19],'tail')
    for s,k in SIDES:f.joint('rein.'+k,[s*.136,1.753,-.321],'barrel')

def barrel(f):
    j='barrel'
    f.group('Bay coat')
    # Longitudinal transverse sections, with a barrel, flank, withers and croup.
    contour=[(-.929,1.219,.051,.072),(-.894,1.209,.15,.197),(-.817,1.232,.24,.279),(-.715,1.211,.303,.374),(-.571,1.235,.347,.415),(-.379,1.24,.351,.379),(-.185,1.219,.361,.331),(.016,1.183,.359,.329),(.221,1.203,.321,.32),(.392,1.244,.301,.298),(.503,1.269,.343,.298),(.686,1.276,.369,.301),(.806,1.276,.344,.267),(.907,1.251,.283,.211),(.982,1.239,.196,.143),(1.007,1.216,.028,.078)]
    def surface(u,v,i,k):
        z,y,w,r=contour[k];a=TAU*u
        x=sin(a)*w*(1+.07*cos(a))
        y+=cos(a)*r
        y-=.043*max(0,-cos(a))**4*ease((z+.62)*2.)*(1-ease((z-.167)*2.47))
        return (x,y,z)
    f.surface(surface,28,len(contour)-1,HAIR,BAY,j,closed=True,flip=True,
        ao=lambda u,v,i,k:.69+.3*ease(.5+cos(u*TAU)*.71),uv=lambda u,v,i,k:(u*2.9,v*1.5),caps=True)
    for s,k in SIDES:
        # Muscles blend into the shoulder blades and haunches.
        f.ball((.164*s,1.186,-.609),(.174,.361,.241),HAIR,BAY,('barrel','fore.'+k,.47),20,14,rot=(.225,0,s*.19))
        f.ball((.154*s,1.207,.646),(.226,.373,.291),HAIR,BAY,('barrel','hind.'+k,.48),21,14,rot=(.159,0,s*.091))
        f.ball((.159*s,1.129,.808),(.156,.316,.143),HAIR,DARKBAY,('barrel','hind.'+k,.53),17,11,rot=(.291,0,.143*s))
    f.group('Crest and neck')
    profile=[(1.063,.173,.217,-.619),(1.24,.258,.339,-.613),(1.397,.262,.342,-.652),
             (1.542,.232,.295,-.716),(1.668,.191,.28,-.792),(1.779,.158,.265,-.877),
             (1.891,.132,.226,-.947),(1.981,.114,.167,-1.011),(2.035,.084,.097,-1.063),(2.044,.043,.041,-1.094)]
    def blend(u,v,i,k):
        return ('barrel','neck',ease((v-.041)*1.83))
    def muscle(a,k,p):
        p.x*=1+.039*cos(4*a+.53*k)
        return p
    f.shell(profile,HAIR,BAY,blend,26,shape=muscle,caps=True,ao=lambda u,v,i,k: .73+.21*(1+cos(u*TAU)*.29),uv=lambda u,v,i,k:(u*2.1,v*1.53))
    for s,k in SIDES:
        f.ball((s*.116,1.557,-.753),(.115,.333,.173),HAIR,BAY,('barrel','neck',.69),14,8,rot=(-.417,0,.142*s))
def feet(f,s,k,fore):
    f.group('Hoof '+str(fore)+k)
    j=('frontFoot.' if fore else 'rearFoot.')+k
    z=-.662 if fore else .687;x=s*(.181 if fore else .172)
    # Inclined wall, coronet and a dark iron shoe.
    f.shell([(.01,.076,.089,z-.017,x),(.027,.076,.089,z-.016,x),(.071,.067,.078,z-.001,x),(.105,.056,.064,z+.011,x),(.122,.048,.057,z+.016,x)],HORN,0x3b3026,j,15,caps=True)
    f.shell([(.0,.076,.09,z-.016,x),(.016,.078,.09,z-.016,x)],BLACK,0x60584d,j,15,caps=True)
    if f.detail:f.ring((x,.096,z+.004),.056,.07,.004,LEATHER,0x846b55,j,14,5)
def leg(f,s,k,fore):
    f.group(('Foreleg ' if fore else 'Hindleg ')+k)
    x=.181 if fore else .172
    if fore:
        a,b,c,d,e=[prefix+'.'+k for prefix in ['fore','elbow','knee','wrist','frontFoot']]
        high=[(.847,x,-.492,.087,.106),(.928,x,-.514,.119,.147),(1.072,x,-.587,.141,.18),(1.24,x,-.623,.153,.17),(1.363,x-.021,-.571,.138,.14)]
        mid=[(.47,x,-.638,.049,.058),(.557,x,-.648,.06,.076),(.689,x,-.59,.067,.087),(.842,x,-.539,.089,.129),(.959,x,-.50,.097,.113)]
        low=[(.158,x,-.616,.049,.051),(.201,x,-.602,.052,.057),(.254,x,-.61,.037,.047),(.34,x,-.623,.039,.046),(.449,x,-.647,.044,.054),(.519,x,-.649,.05,.064)]
        foot=[(.079,x,-.656,.056,.061),(.132,x,-.632,.05,.057),(.169,x,-.618,.047,.051),(.21,x,-.609,.044,.056)]
    else:
        a,b,c,d,e=[prefix+'.'+k for prefix in ['hind','stifle','hock','fetlock','rearFoot']]
        high=[(.807,x,.454,.078,.087),(.902,x,.5,.129,.164),(1.048,x,.572,.185,.274),(1.219,x,.639,.198,.274),(1.386,x,.643,.17,.221),(1.497,x-.025,.624,.115,.162)]
        mid=[(.49,x,.822,.048,.059),(.54,x,.811,.061,.087),(.638,x,.72,.072,.099),(.772,x,.591,.102,.149),(.894,x,.498,.126,.165),(.983,x,.487,.119,.148)]
        low=[(.142,x,.726,.044,.051),(.188,x,.744,.052,.062),(.252,x,.758,.041,.049),(.411,x,.796,.041,.055),(.493,x,.819,.049,.063),(.554,x,.824,.061,.063)]
        foot=[(.077,x,.686,.057,.063),(.122,x,.71,.052,.057),(.171,x,.737,.046,.053),(.204,x,.746,.051,.052)]
    stocking=fore and s==-1 or not fore and s==1
    coat=SOCK if stocking else FET
    sleeve(f,high,s,HAIR,BAY,lambda u,v,i,k:(a,b,1-ease(v*3.12)),17,caps=True)
    sleeve(f,mid,s,HAIR,DARKBAY,lambda u,v,i,k:(b,c,1-ease(v*3.99)),15,caps=True)
    f.ball((s*x,mid[1][0],mid[1][2]),(.064,.081,.073),HAIR,FET,c,13,9,rot=(0 if fore else .29,0,0))
    sleeve(f,low,s,HAIR,FET,lambda u,v,i,k:(c,d,1-ease(v*3.01)),12,caps=True)
    if stocking:
        sock=[(y,w,z,rx*1.034,rz*1.035) for y,w,z,rx,rz in low[:4]]
        sleeve(f,sock,s,HAIR,SOCK,c,14,shape=lambda a,i,p:p+V((0,sin(a*3)*.032 if i==3 else 0,0)))
    f.ball((s*x,low[1][0],low[1][2]),(.057,.057,.061),HAIR,coat,d,11,7)
    sleeve(f,foot,s,HAIR,coat,lambda u,v,i,k:(d,e,1-ease(v*2.49)),13,caps=True)
    feet(f,s,k,fore)
from equine import features as bridled

from saddler import harness
from horsehair import hair

def coat(x,y,z):
    side='L' if x<0 else 'R'
    fore=z<0
    suffix='.'+side
    j='barrel'
    def shift(a,b,v):return (a+suffix,b+suffix,ease(v))
    if y>.91 and z<-.35 and y-z>1.53:
        j=('barrel','neck',ease((y-z-1.86)/.56)*ease((y-1.12)/.41))
    if y<1.372 and (z<-.206 or z>.206):
        upper='fore' if fore else 'hind'
        lower='elbow' if fore else 'stifle'
        if y>=.751:
            # Release the medial edge before the two legs meet. The outer
            # muscle continues into the shoulder; the sternum stays put.
            rise=ease((y-.751)/.247)
            lateral=ease((abs(x)-.016)/(.139+.051*rise))
            end=ease(((.933 if fore else 1.021)-abs(z))/.253)
            inside=ease((abs(z)-.206)/(.209+.048*rise))
            core=inside*end*lateral
            medial=ease((abs(x)-.013)/.051)
            blend=ease((y-.751)/.116)
            mass=lerp(1.,core,blend)*lerp(1.,medial,ease((y-.751)/.056))
            influence=mass*ease((1.372-y)/.498)
            if influence>.002:j=('barrel',upper+suffix,influence)
        elif y>=.627:j=shift(upper,lower,(.751-y)/.122)
        elif y>=.347:j=shift(lower,'knee' if fore else 'hock',(.608-y)/.166)
        elif y>=.145:j=shift('knee' if fore else 'hock','wrist' if fore else 'fetlock',(.27-y)/.104)
        else:j=shift('wrist' if fore else 'fetlock','frontFoot' if fore else 'rearFoot',(.15-y)/.06)
    socked=fore and x<0 or not fore and x>0
    def mixCol(a,b,t):
        return sum(round(lerp(i,j,t))<<k for i,j,k in zip(C(a),C(b),(16,8,0)))
    c=mixCol(0x35251f,0x723a26,ease((y-.553+.041*sin(z*13+x*22))/.403))
    if socked:c=mixCol(0xd7ceb5,c,ease((y-.291+.025*sin(51*x+13*z))/.041))
    shade=.866+.124*sin(3.52*y+z*.53)+.059*cos(4.7*z-y*4.1)+.058*sin(z*11+x*7)
    c=tint(c,shade)
    return j,.7+.28*ease((y-.68)/.54),c,(z*1.1+x*.551,y*1.13+z*.33)
def build(detail):
    start()
    f=Figure('Rowan' if detail else 'RowanFar',detail)
    rig(f);barrel(f)
    for s,k in SIDES:
        leg(f,s,k,True);leg(f,s,k,False)
    pieces={'Bay coat','Crest and neck','Foreleg L','Foreleg R','Hindleg L','Hindleg R'}
    style=(.0152,11,.341) if detail else (.0215,5,.158)
    f.sculpt('Chestnut skin',pieces,*style,coat,137,BAY)
    bridled(f);harness(f);hair(f)
    f.write(blend=detail)

def make():
    build(False)
    build(True)

if __name__=='__main__':make()
