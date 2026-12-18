"""Anatomical volumes, groom and controls for the flocks and the red deer."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from person import *

WOOL=113
CREAM=0xe4d7ba
NOSE=0x261d17
HEEL=0x3c2c21
BONE=0xbb9563

class Animal(Figure):
    @property
    def hi(self):return self.detail
    def ell(self,q,r,c,j,rot=None,n=12,m=9,mat=HAIR,**kwargs):
        self.ball(q,r,mat,c,j,n if self.hi else max(5,n//2),m if self.hi else max(3,m//2),rot=rot,**kwargs)
    def line(self,pts,r,c,j,n=9,mat=HAIR,**kwargs):
        self.tube(pts,r,mat,c,j,n if self.hi else max(4,n//2),caps=True,**kwargs)
    def jointAt(self,name):
        return V(self.joints[self.ids[name]][2])

def rig(f):
    d=f.deer
    f.joint('root',(0,0,0))
    f.joint('spine',(0,.923 if d else .631,0),'root')
    f.joint('neck',(0,.934,-.367) if d else (0,.629,-.348),'spine')
    f.joint('face',(0,1.383,-.673) if d else (0,.832,-.562),'neck')
    f.joint('tail',(0,1.045,.521) if d else (0,.736,.453),'spine')
    for side,k in SIDES:
        f.joint('ear.'+k,f.jointAt('face')+V((side*.067,.043,-.011)),'face')
        for front in (True,False):
            if d:
                pts=[(.876,-.382),(.432,-.458),(.068,-.41)] if front else [(.921,.398),(.446,.556),(.068,.411)]
                x=.138
            else:
                pts=[(.597,-.314),(.286,-.36),(.054,-.324)] if front else [(.641,.347),(.313,.458),(.054,.355)]
                x=.142
            names=['fore','knee','toe'] if front else ['hind','hock','heel']
            prev='spine'
            for name,(y,z) in zip(names,pts):
                key=name+'.'+k
                f.joint(key,(side*x,y,z),prev)
                prev=key

def deerBody(f):
    f.group('Hide')
    f.ell((0,.883,.061),(.235,.275,.589),f.tan,'spine',n=28,m=18)
    f.ell((0,.869,-.307),(.211,.274,.242),f.tan,'spine')
    f.ell((0,.934,.38),(.199,.221,.234),f.tan,'spine')
    f.line([(0,.854,-.341),(0,.972,-.423),(0,1.172,-.524),(0,1.298,-.582),(0,1.406,-.657)],
           [.146,.177,.14,.118,.091],f.tan,'neck',n=19,oval=1.16)
    for s,k in SIDES:
        f.ell((s*.12,.911,.341),(.123,.241,.179),f.tan,'hind.'+k,rot=(.19,.0,0.))
        f.ell((s*.127,.869,-.31),(.101,.218,.169),f.tan,'fore.'+k,rot=(.318,.0,0.))
    # Raised hackles on the stag. Fine contour detail comes from the remesh.
    if f.male:
        f.ell((0,1.082,-.581),(.146,.253,.148),0x653a24,'neck',rot=(-.478,0,0))
    def coat(x,y,z):
        name='spine'
        if z<-.32 and y>.864:
            name=('spine','neck',ease((.42*(y-.871)-z-.325)*5))
        def mixc(a,b,t):
            return sum(int(lerp(i,j,clamp(t)))<<v for i,j,v in zip(C(a),C(b),(16,8,0)))
        col=f.tan
        if z<-.31:
            col=mixc(col,0x5e3d2b if f.male else 0x926447,ease((y-.948)*5.8))
        flank=1.-ease((y-.662+abs(z)*.05+sin(z*25+x*38)*.022)*9)
        col=mixc(col,0xdbbf87,flank)
        rump=ease((z-.521+.02*sin(x*14.1)-.093*abs(y-.913))*19.8)
        col=mixc(col,0xe6d3a2,rump)
        if z<-.76 and y>1.2:col=mixc(col,0xc1a073,.83)
        v=.943+sin(23*y-z*6.1)*.037+cos(5*y+6.1*x+z*.93)*.062
        return name,.72+.26*ease((y-.621)*3.2),tint(col,v),(z*.85+x*.42,y*.885+x*.36)
    if f.hi:f.sculpt('Rough coat',{'Hide'},.0156,6,.32,coat,HAIR,f.tan)
    f.group('Rump')
    f.ell((0,1.037,.539),(.083,.071,.123),f.tan,'tail',rot=(.246,0,0))
    f.ell((0,.998,.551),(.069,.046,.11),0xf6e6b7,'tail',rot=(.265,0,0))

def fleece(f):
    f.group('Fleece')
    def tuft(p,u,v):
        x,y,z=p
        val=.026*sin(x*54+y*17)*cos(z*43-y*21)+.011*sin(z*29+y*53)*sin(42*x-z*39)
        return p*(1+val)
    def occ(u,v,i,k):
        return .541+v*.46
    f.ell((0,.606,.042),(.29,.293,.552),CREAM,'spine',n=49,m=31,mat=WOOL,shape=tuft,ao=occ)
    f.ell((0,.614,-.286),(.243,.264,.289),0xdbcfb7,'spine',mat=WOOL,shape=tuft,ao=occ,n=21,m=17)
    f.line([(0,.601,-.284),(0,.68,-.39),(0,.784,-.493),(0,.873,-.554)],[.176,.208,.158,.12],
           CREAM,('spine','neck',.86),n=19,oval=1.16,mat=WOOL)
    f.ell((0,.727,.488),(.087,.15,.077),CREAM,'tail',rot=(-.48,0,0),mat=WOOL)
    if f.hi:
        rng=random.Random(169)
        for i in range(158):
            a=rng.random()*TAU
            b=rng.uniform(-1.21,.94)
            q=(.265*cos(a)*cos(b),.61+.264*sin(a)*cos(b),.043+.523*sin(b))
            size=rng.uniform(.041,.067)
            color=tint(CREAM,rng.uniform(.92,1.039))
            f.ell(q,(size,size*1.144,size*1.37),color,'spine',n=7,m=5,mat=WOOL,ao=.68+.3*ease((q[1]-.334)*2.7))
    # Leather collar, bell, rolled lip and a small iron clapper.
    f.group('Bell')
    if f.male:
        f.ring((0,.74,-.452),.194,.21,.021,LEATHER,0x743d28,'neck',22,6,rot=(-.63,0,0))
        f.ell((0,.574,-.618),(.021,.069,.016),0x533723,'neck')
        f.shell([(.472,.043,.042,-.628),(.487,.058,.051,-.628),(.523,.043,.038,-.628),(.56,.021,.02,-.625)],
                GOLD,0xaf8c52,'neck',12,caps=True)
        f.ell((0,.466,-.629),(.017,.022,.017),0x6e604d,'neck',mat=IRON,n=7,m=4)

def limbs(f):
    for s,k in SIDES:
        for front in (True,False):
            a,b,c=[(u+'.'+k) for u in (['fore','knee','toe'] if front else ['hind','hock','heel'])]
            hip=f.jointAt(a);bend=f.jointAt(b);ankle=f.jointAt(c)
            f.group(('Chest' if front else 'Haunch')+' '+k)
            mass=1 if f.deer else .887
            thigh=f.tan if f.deer else CREAM
            hair=0x7a4a2c if f.deer else f.tan
            if front:
                pts=[hip+V((0,.13,.027)),hip,hip.lerp(bend,.381)+V((0,.034,.053)),hip.lerp(bend,.721),bend]
                sizes=[.063,.092,.073,.038,.033]
            else:
                pts=[hip+V((0,.137,.05)),hip,hip.lerp(bend,.433)+V((0,.068,-.152*mass)),hip.lerp(bend,.755),bend]
                sizes=[.083,.128,.099,.057,.043]
            rotate=lambda u,v,i,j:('spine',a,ease((v+.016)*3.37))
            if f.deer:
                f.line(pts,[r*mass for r in sizes],thigh,rotate,n=14,oval=1.34)
            else:
                joint=pts[2].lerp(bend,.307)
                f.line([*pts[:3],joint],[.091,.137,.112,.074],thigh,rotate,n=13,oval=1.07,mat=WOOL)
                f.line([pts[2],pts[3],bend],[.061,.04,.036],hair,a,n=10)
            f.ell(bend,(.039,.049,.044),hair,b,n=10,m=7)
            shank=[bend,bend.lerp(ankle,.21),bend.lerp(ankle,.72),ankle+V((0,.061,.017)),ankle]
            f.line(shank,[.033,.028,.022,.029,.025],hair,b,n=9,oval=1.173)
            f.ell(ankle+V((0,.018,0)),(.031,.043,.036),0x44301f if f.deer else hair,c,n=9,m=6)
            for t in (-1,1):
                tip=(ankle.x+t*.018,.035 if f.deer else .028,ankle.z-.021)
                f.ell(tip,(.021,.038 if f.deer else .03,.058),HEEL,c,rot=(-.396,t*.162,0),n=9,m=6,mat=HORN)


def face(f):
    f.group('Muzzle and brow')
    q=f.jointAt('face')
    c=f.tan
    f.ell(q+V((0,-.002,-.076)),(.105,.129,.143),c,'face',n=18,m=12,rot=(-.375,0,0))
    f.line([q+V((0,.041,-.092)),q+V((0,.009,-.137)),q+V((0,-.061,-.232)),q+V((0,-.091,-.291))],
           [.09,.088,.061,.052],c,'face',n=16,oval=1.116)
    f.ell(q+V((0,-.089,-.189)),(.052,.058,.119),0xe6cd9b if f.deer else tint(c,1.164),'face',rot=(-.39,0,0))
    f.ell(q+V((0,-.088,-.298)),(.053,.041,.033),NOSE,'face',n=15,m=10,rot=(-.416,0,0),mat=HORN)
    if not f.deer:
        f.ell(q+V((0,.071,-.045)),(.12,.088,.145),CREAM,'face',n=16,m=10,mat=WOOL,rot=(-.272,0,0))
    for s,k in SIDES:
        f.group('Eyes and ears '+k)
        f.ell(q+V((s*.087,.003,-.137)),(.021,.032,.039),0xb99565 if f.deer else 0x654834,'face',n=13,m=8,rot=(0,s*-.332,0))
        f.ell(q+V((s*.099,.006,-.139)),(.017,.022,.028),0x281709,'face',n=14,m=9,mat=PEARL)
        if f.hi:
            f.ell(q+V((s*.114,.008,-.14)),(.004,.006,.014),0x110d0b,'face',n=9,m=6)
            f.ell(q+V((s*.115,.015,-.143)),(.004,.004,.004),0xf7efdf,'face',n=7,m=4)
            f.ell(q+V((s*.028,-.078,-.32)),(.009,.007,.008),0x0c0707,'face',n=9,m=6)
            f.cord([q+V((s*.052,-.104,-.225)),q+V((s*.046,-.115,-.261)),q+V((s*.023,-.123,-.3)),q+V((0,-.121,-.314))],
                   .0025,HAIR,0x130f0f,'face',5)
        name='ear.'+k
        base=f.jointAt(name)
        axis=V((s*.146,.172,.052)) if f.deer else V((s*.161,-.041,.013))
        f.line([base,base+axis*.457,base+axis*.733,base+axis],[.015,.057,.042,.003],
               tint(c,1.196),name,n=11,oval=.515,ref=(0,1,0))
        f.ell(base+axis*.529+V((0,0,-.012)),(.081,.031,.016),0xb38c6c if f.deer else 0x936053,name,rot=(.082,0,s*(.871 if f.deer else -.22)),n=12,m=7)
        if f.male:horn(f,s,k)

def horn(f,s,k):
    f.group(('Antler ' if f.deer else 'Horn ')+k)
    origin=f.jointAt('face')
    if f.deer:
        def curve(points,r0,rt,shade):
            p=[origin+V((s*x,y,z)) for x,y,z in points]
            branch=spline(p,3 if f.hi else 1)
            radii=[lerp(r0,rt,j/(len(branch)-1)) for j in range(len(branch))]
            f.line(branch,radii,shade,'face',n=9,mat=HORN,ref=(0,0,1))
        curve([(.061,.081,-.063),(.136,.223,-.077),(.251,.323,.017),(.282,.434,.142),(.293,.62,.231),(.25,.883,.26)],.033,.003,BONE)
        curve([(.114,.182,-.067),(.141,.212,-.198),(.135,.303,-.296)],.024,.003,0xdcb983)
        curve([(.196,.291,-.027),(.213,.39,-.093),(.207,.493,-.124)],.021,.002,0xcaad79)
        curve([(.279,.42,.129),(.297,.519,.069),(.274,.649,.056)],.024,.003,0xc6a77b)
        curve([(.292,.61,.224),(.367,.699,.172),(.411,.837,.136)],.019,.002,0xdec490)
        curve([(.283,.681,.232),(.239,.723,.149),(.216,.799,.12)],.016,.002,0xb79d72)
        if f.hi:
            f.ring(origin+V((s*.085,.127,-.07)),.041,.038,.013,HORN,0x735037,'face',18,5)
    else:
        path=[];r=[]
        n=43 if f.hi else 13
        for i in range(n):
            t=i/(n-1)
            a=t*5.88-.263
            span=.172-t*.073
            path.append(origin+V((s*(.069+.154*t),.017+span*cos(a),-.063+span*sin(a))))
            r.append((.061-.056*t)*(.942+.073*cos(t*121)))
        path[0]+=V((0,-.061,0))
        f.line(path,r,0x9b794e,'face',n=11,mat=HORN)

def fowl(f):
    r=random.Random(947)
    f.joint('root',(0,0,0))
    f.joint('spine',(0,.266,0),'root')
    f.joint('neck',(0,.283,-.102),'spine')
    f.joint('face',(0,.456,-.147),'neck')
    f.joint('tail',(0,.306,.135),'spine')
    red=0xaa2116
    tan=0xbe6c31
    cream=0xd69243
    claw=0xa98042
    f.group('Hackles')
    f.ell((0,.269,.007),(.125,.129,.224),tan,'spine',rot=(.112,0,0),n=22,m=14)
    f.line([(0,.256,-.094),(0,.317,-.111),(0,.409,-.115),(0,.456,-.146)],
           [.104,.085,.055,.036],cream,'neck',n=14)
    f.ell((0,.456,-.159),(.053,.064,.069),tan,'face')
    f.line([(0,.438,-.215),(0,.431,-.249),(0,.421,-.269)],[.023,.012,.002],0xf4bc52,'face',mat=HORN)
    f.ell((0,.413,-.217),(.02,.037,.015),red,'face',n=9,m=6)
    for j in range(5):
        f.ell((0,.509+.012*sin(j*.856),-.202+j*.024),(.008,.026,.021),red,'face',n=8,m=6)
    for s,k in SIDES:
        f.group('Wings '+k)
        f.ell((s*.047,.463,-.185),(.009,.011,.01),0x1f130b,'face',n=8,m=7,mat=PEARL)
        f.ell((s*.032,.43,-.188),(.013,.024,.027),red,'face',n=7,m=6)
        wing='wing.'+k
        f.joint(wing,(s*.081,.326,-.071),'spine')
        f.ell((s*.096,.274,.021),(.048,.092,.164),0xa55b29,wing,rot=(-.1,0,0))
        if f.hi:
            for i in range(14):
                t=i/13
                f.ell((s*(.128+.009*sin(t*pi)),.337-t*.125,.063-.05*t),
                      (.012,.021,.146-.069*t),r.choice([0x965025,0xd48b45,0xa34e1b,0xb45b24]),wing,rot=(.178+t*.23,-s*.088,0),n=7,m=4)
        for i in range(5):
            f.ell((s*(.023+i*.009),.391-.014*i,.203+i*.004),(.026,.163,.038),
                  r.choice([0x524236,0x4e3023,0x2a3530,0x69412c]),'tail',rot=(.703+.099*i,0,s*.143),n=9,m=6)
        f.group('Feet '+k)
        toe='toe.'+k
        f.joint(toe,(s*.056,.203,.009),'spine')
        f.ell((s*.057,.179,.014),(.046,.066,.051),tan,toe)
        leg=V((s*.056,.026,.014))
        f.line([(s*.056,.165,.014),(s*.057,.111,.047),leg],[.024,.011,.008],claw,toe,n=6)
        for n in range(3):
            f.line([leg,leg+V(((n-1)*.041,-.021,-.061))],[.008,.002],claw,toe,n=6,mat=HORN)

def make():
    for hi in (False,True):
        start()
        for i,name in enumerate(['Stag','Hind','Ram','Ewe','Hen']):
            f=Animal(name if hi else name+'Far',hi)
            f.deer=i<2
            f.male=i%2==0
            f.tan=[0x995027,0xb2703f,0x3c3028,0x5b4031][i] if i<4 else 0
            if name=='Hen':
                fowl(f)
            else:
                rig(f)
                if f.deer:deerBody(f)
                else:fleece(f)
                limbs(f)
                face(f)
            f.write(False)
            if hi:bpy.data.objects[name].location=((i-2)*1.235,0,0)
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type=='VIEW_3D':
            region=area.spaces.active.region_3d
            region.view_distance=5.82;region.view_location=(0,0,.933)
            area.spaces.active.shading.color_type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Hindwood.blend'),compress=True,check_existing=False)
if __name__=='__main__':make()
