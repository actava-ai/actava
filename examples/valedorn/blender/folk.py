"""The watch, pilgrims, traders and the Ashen Hand.
Each portrait uses the same walking skeleton with three hand-built levels of detail.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from person import *
from portrait import face
from groom import beard,hairline
from headwear import hood,bonnet
from minstrel import lute
from regent import coronet,regalia,hands
from tailor import headdress,kirtle,workApron,mantle,capelet

# Shape, hat, hair, skin, outer wool, under tunic, trim, carrying style.
FLAX=0xffe8bb; CREAM=0xe6d4b7; AZURE=0x2b5368; FIR=0x3f6154; SAGE=0x607252
PORT=0x792632; RUST=0xa14b29; OCHRE=0xb8853b; IRIS=0x613958; TAWNY=0x7d573e
UMBER=0x583720; COPSE=0x392826; OAT=0xa2764c; REDHAIR=0x8b3f21; COAL=0x2e2321
FACES=[0xd29a78,0xc38765,0xaa684c,0xf7bf99,0x955a3f,0xe5ac88,0xc08d6a]
recipes={
    'Ysra':(1,'braids',OAT,5,AZURE,0x202e43,RIM,'captain'),
    'Watch':(0,'kettle',UMBER,1,PORT,NAVY,RIM,'pike'),
    'Mara':(1,'coif',COPSE,2,FIR,0xd5b986,FLAX,'apron'),
    'Aldren':(0,'crop',COAL,4,RUST,0xac9671,OX,'smith'),
    'Davia':(1,'plait',REDHAIR,3,IRIS,0xedbc78,0xb59a5a,'apron'),
    'Trader':(0,'bonnet',0x908271,5,OCHRE,0x824632,FLAX,'purse'),
    'Weaver':(1,'wimple',UMBER,0,0x6a3846,CREAM,0xd3a257,'apron'),
    'Maiden':(1,'braids',UMBER,4,SAGE,0xc28c54,CREAM,'purse'),
    'Laundress':(1,'coif',OAT,3,0x59727c,FLAX,0xcdb79e,'apron'),
    'Scholar':(0,'hood',COPSE,3,0x313249,0x873439,0xc9a36a,'satchel'),
    'Pilgrim':(0,'straw',0x6a402f,1,TAWNY,0xb8a17f,0xbfac84,'pack'),
    'Porter':(0,'cap',REDHAIR,0,0x486361,0xc8ae85,0xd3b572,'pack'),
    'Hunter':(0,'hood',COAL,6,0x4f5630,0x7e5531,0xae9453,'bow'),
    'Fowler':(1,'straw',COAL,2,0x8d482d,0x72889a,0xd1ac71,'purse'),
    'Courier':(0,'cap',COPSE,2,0x934231,0x856339,0xf0c678,'satchel'),
    'Miller':(0,'crop',0xa97e51,1,0xb4a07e,0x705347,0xb76139,'apron'),
    'Hearth':(1,'wimple',0x64413a,5,0x956335,0xd0b286,0xdeca9a,'purse'),
    'Orren':(0,'spikes',REDHAIR,1,0x691d22,0x3a2d2e,0xc0884f,'raider'),
    'Knife':(0,'mask',UMBER,2,0x504c47,0x6d1f22,0xad5c35,'raider'),
    'Wolf':(0,'hood',COAL,0,0x422c26,0x554b45,0x913634,'raider'),
    'Merrin':(0,'crop',0x856552,6,0x38605b,0xd9af7d,0xe5c69c,'apron'),
    'Lio':(0,'cap',0x6e3423,1,0x813f32,0x23484d,0xe5af59,'lute'),
    'Butcher':(0,'cap',0x856754,6,0x624638,0xc99b76,0xa77a43,'apron'),
    'Farrier':(0,'crop',0x59302b,1,0x344858,0xbab098,0x64342a,'smith'),
    'Elowen':(1,'braids',0xb68f5d,5,0x294565,0x537382,0xeabe70,'regent')
}
class Townsfolk(Figure):
    # Preserve skull dimensions while tailoring each garment to shoulder width.
    def build(self,x,y,z):
        if self.part=='Pearwood lute':
            return (x*.808,y,z*.952)
        if getattr(self,'combing',False) and y>1.709 and self.job in ('regent','captain'):
            # Compress the hair beneath the actual ellipse of the band.
            # Work in head space before applying the actor's build.
            queen=self.job=='regent'
            origin=-.003 if queen else -.006
            rx,rz=(.108,.124) if queen else (.101,.121)
            a=atan2(abs(x)*rz,rx*(origin-z))
            radius=sqrt((x/rx)**2+((z-origin)/rz)**2)
            if radius>.988:
                if queen:
                    bottom=1.767+.018*ease(abs(sin(a*.5))*1.218)
                    top=bottom+.037
                else:
                    centre=1.761+.0093*abs(sin(a))+.021*ease((a-1.3)/1.5)
                    bottom=centre-.0061
                    top=centre+.0061
                span=.023
                weight=ease((y-bottom+span+.003)/span)*ease((top+.003+span-y)/span)
                pressed=lerp(1.,(.988+.042*(radius-.988))/radius,weight)
                x*=pressed
                z=origin+(z-origin)*pressed
        frame=(.775 if self.female else (.85 if self.armed else .822))
        # A pauldron may sit above the neck even though it belongs to an arm.
        head=ease((y-1.544)*16)*ease((.249-abs(x))*10.74)
        fac=lerp(frame,1.,head)
        width=1+(.023 if self.job in ['raider','smith'] else -.018)*ease((y-.89)*1.8)
        if y>1.582 and (self.part in ('Portrait','Headdress') or abs(x)<.15):
            y=1.582+(y-1.582)*.909
        return (x*fac*width,y,z*(.952+.048*ease((y-1.561)*27)))
    def v(self,p,j,ao=1,wind=0):
        k=super().v(p,j,ao,wind)
        self.verts[k]=map3(self.build(*unmap(self.verts[k])))
        return k
    def joint(self,name,pos,parent=None):
        return super().joint(name,self.build(*pos),parent)

def portrait(f):
    f.group('Portrait')
    j='head'; n=26 if f.detail else 9
    skin=f.skin
    f.shell([(1.476,.076,.066),(1.561,.053,.055,.0),(1.598,.051,.061,.006),(1.67,.059,.074,.005)],SKIN,skin,'neck',19 if f.detail else 9,ao=lambda u,v,i,k:.644+.172*sin(pi*v))
    scale=1. if f.female else 1.023
    w=scale*(.987+.019*(f.idx%4))
    rows=[
        (1.582,.036,.043,-.077),(1.593,.055,.071,-.053),
        (1.619,.072,.082,-.046),(1.639,.077,.091,-.035),
        (1.662,.085,.096,-.027),(1.689,.091,.099,-.021),
        (1.712,.087,.097,-.018),(1.725,.089,.103,-.018),
        (1.764,.09,.111,-.012),(1.803,.083,.101,-.009),
        (1.838,.056,.068,-.004),(1.849,.009,.021,0)]
    def form(a,k,p):
        p.x*=w
        b=abs(a-pi)
        front=max(0,cos(b))
        p.z-=.018*sin(min(1,b*1.14)*pi*.95)**2*front
        if k==5:p.z-=.005*sin(b*3)**2*front
        if k==6:p.z+=.006*exp(-((b-.39)/.23)**2)
        if k==8:p.z-=.005*front
        if k==2:p.z-=.003*front**4
        return p
    short=[rows[i] for i in [0,2,5,8,10,11]]
    if f.detail or f.middle:face(f,w)
    else:f.shell(short,SKIN,skin,j,n,shape=form,caps=True)
    beard(f)
    f.combing=True
    hairline(f)
    f.combing=False
    hat(f)

def hat(f):
    f.group('Headdress')
    j='head';d=f.detail;n=22 if d else 15 if f.middle else 10;t=f.hat
    if t in ('hood','mask'):hood(f)
    if t in ('bonnet','cap','straw'):bonnet(f)
    if t in ['wimple','coif']:
        headdress(f)
    if t in ['kettle','spikes']:
        top=BLACKENED if t=='kettle' else 0x65534e
        edge=RIM if t=='kettle' else COPPER
        f.shell([(1.734,.119,.144,-.012),(1.78,.128,.141),(1.86,.093,.103),(1.922,.041,.061),(1.948,.007,.017)],IRON,top,j,n,caps=True)
        if t=='kettle':
            f.shell([(1.719,.187,.201,-.007),(1.731,.187,.208,-.011),(1.781,.123,.146)],IRON,SILVER,j,n)
        else:
            for s,k in SIDES:
                f.shell([(1.567,.061,.028,-.045,s*.083),(1.631,.071,.053,-.048,s*.084),(1.761,.054,.089,-.048,s*.071)],BLACK,top,j,9)
                f.tube([(s*.097,1.808,.043),(s*.175,1.887,.064),(s*.187,1.951,.107),(s*.161,2.054,.171)],[.052,.04,.026,.002],HORN,0xc69b65,j,8,caps=True)
            f.box((0,1.684,-.167),(.041,.153,.042),BLACK,top,j)
            f.shell([(1.566,.074,.101,-.061),(1.655,.111,.136,-.034)],BLACK,top,j,13)
            if d:headband(f)
        f.ring((0,1.77,-.003),.128,.145,.011,GOLD,edge,j,n,5)
        for side in [-1,1]:
            f.tube([(side*.208,1.567,0),(side*.139,1.63,.041),(side*.098,1.765,.03)],.049,MAIL,LINK,'neck',7)
    if f.job=='captain':headband(f)
    if f.job=='regent':coronet(f)

def headband(f):
    j='head'
    def at(a,v=.0,w=.0):
        return ((.103+w)*sin(a),1.761+.0093*abs(sin(a))+.021*ease((abs(a)-1.3)/1.5)+v,-.006-(.124+w)*cos(a))
    count=67 if f.detail else 17
    path=[at(a) for a in arc(-pi,pi,count)]
    f.tube(path,.00619,LEATHER,0x6f4325,j,9,ref=(0,1,0),oval=.666)
    if f.detail:
        for s in [-1,1]:
            f.tube([at(a,.0047*s,.0026) for a in arc(-pi,pi,count)],.00186,GOLD,0xffcc74,j,6,ref=(0,1,0))
            f.tube([at(a,.0029*sin(48*a)*s,.0048) for a in arc(-1.54,1.54,151)],.00097,GOLD,RIM,j,5,ref=(0,1,0))
        for i in range(-5,6):
            t=i*.177
            sc=1. if i==0 else .684 if abs(i)<=2 else .518
            p=V(at(t,.0038,.0068))
            f.ball(p,(.0101*sc,.0132*sc,.0048),GOLD,RIM,j,11,7,rot=(0,-t,0))
            f.ball(p+V((.0039*sin(t),.0,-.0039*cos(t))),(.00699*sc,.0091*sc,.0043),ENAMEL,0x224b58 if i==0 else 0x811e22,j,10,6,rot=(0,-t,0))
            for k in range(5):
                a=k*TAU/5
                b=p+V((.011*sc*sin(a),.013*sc*cos(a),-.0014))
                f.ball(b,(.00233*sc,.00497*sc,.0028*sc),GOLD,0xffce7b,j,7,4,rot=(0,-t,-a))

def cloth(f,a,row,p):
    p.x+=.0065*sin(13*a+.5*row)+.004*cos(9*a-.39*row)
    p.z+=.0052*cos(10*a+.22*row)+.003*sin(7*a-.57*row)
    p.y+=.012*sin(4*a+row*2.17)
    return p

def legs(f,s,k):
    f.group('Hose and boots '+k)
    t='thigh.'+k;c='calf.'+k;j='boot.'+k
    n=11 if f.detail else 6
    sleeve(f,[(.451,.122,-.018,.059,.061),(.55,.125,-.016,.072,.078),(.641,.119,-.013,.091,.084),
        (.827,.111,-.007,.103,.104),(.947,.103,0,.1,.11),(1.029,.094,.0,.087,.096)],
        s,LINEN,tint(f.under,.55),lambda u,v,i,l:(t,c,1-ease((v-.01)*3.6)),n)
    shoe=0x553024 if not f.armed else 0x382622
    shaft=[(.066,.123,.003,.062,.072),(.13,.124,.0,.067,.077),(.173,.125,-.008,.057,.066),
        (.28,.122,-.001,.077,.078),(.377,.124,.016,.082,.093),(.515,.124,-.017,.064,.071),(.557,.124,-.018,.062,.069)]
    sleeve(f,shaft,s,LEATHER,shoe,c,n,caps=True)
    sleeve(f,[(.012,.128,-.056,.073,.15),(.041,.128,-.056,.075,.151),(.07,.128,-.058,.071,.149),(.091,.127,-.041,.068,.117),(.135,.125,-.007,.062,.07),(.155,.124,0,.057,.066)],s,LEATHER,shoe,j,n,caps=True)
    if f.detail:
        sleeve(f,[(.002,.128,-.056,.073,.152),(.027,.128,-.056,.075,.151)],s,LEATHER,0x251d19,j,n,caps=True)
        for h,z,w in [(.173,0,.069),(.402,.01,.091)]:
            sleeve(f,[(h-.02,.125,z,w,w+.003),(h+.023,.125,z,w+.002,w+.011)],s,LEATHER,HIDE,c,n)
            f.box((s*(.127+w),h,z),(.018,.031,.047),GOLD,COPPER,c)
    if f.armed:
        f.ball((s*.122,.532,-.082),(.084,.091,.053),IRON,BLACKENED,c,n,5)
        sleeve(f,[(.156,.122,-.032,.081,.061),(.367,.123,-.031,.091,.08),(.462,.122,-.018,.094,.085)],s,IRON,STEEL_C if f.job=='captain' else 0x6b6664,c,n,phase=pi*.511,span=pi*.978)

def hand(f,s,k):
    j='hand.'+k
    mat=LEATHER if f.armed else SKIN
    c=OX if f.armed else f.skin
    f.ball((s*.316,.902,-.107),(.044,.071,.053),mat,c,j,14 if f.detail else 8,8 if f.detail else 5)
    f.ball((s*.295,.89,-.146),(.021,.043,.022),mat,c,j,7,4,rot=(-.46,0,0))
    if f.detail:
        for i in range(4):
            z=-.069-i*.023
            f.tube([(s*.327,.898,z),(s*.327,.848,z-.007),(s*.305,.819 if i!=0 else .829,z-.013),(s*.291,.833,z-.017)],
                   [.014,.013,.012,.009],mat,c,j,5,caps=True)

def arms(f,s,k):
    f.group('Sleeves '+k)
    n=12 if f.detail else 10 if f.middle else 7
    j='upper.'+k
    a='lower.'+k
    mat=MAIL if f.armed else LINEN
    col=LINK if f.armed else f.under
    bulky=1.08 if f.job=='smith' else 1
    # A single seam from cuff to shoulder avoids an exposed intersection on
    # the forearm. Fold the inside of the bent elbow before the outside.
    profile=[(.909,.312,-.097,.047,.056),(.958,.311,-.079,.051,.06),
        (1.004,.31,-.069,.062,.064),(1.023,.309,-.064,.066,.068),
        (1.044,.308,-.056,.061,.065),(1.091,.304,-.043,.068,.072),
        (1.124,.302,-.036,.071,.074),(1.148,.298,-.03,.078,.081),
        (1.162,.297,-.024,.073,.077),(1.181,.295,-.02,.081,.083),
        (1.204,.294,-.016,.082,.084),(1.221,.291,-.014,.078,.079),
        (1.245,.288,-.014,.081,.084),(1.282,.284,-.011,.083,.087),
        (1.315,.281,-.011,.084,.083),(1.419,.257,-.005,.092*bulky,.099),
        (1.478,.242,0,.091,.096),(1.504,.231,.0,.069,.066),(1.517,.217,0,.033,.039)]
    if not f.armed:
        # The facing, shoulder and hand must cover the ends of the lining
        # in a fully raised arm pose as well as in the bind pose.
        profile[0]=(.921,.312,-.091,.034,.043)
        profile[1]=(.957,.31,-.077,.048,.055)
        profile[15:]=[(1.349,.274,-.006,.075,.077),(1.387,.263,-.004,.049,.052)]
    rows=profile if f.detail else [profile[i] for i in (0,1,4,6,9,12,14,15,len(profile)-1)]
    def tailor(u,v,i,l):
        y=rows[l][0]+.013*cos(TAU*u)
        return (a,j,ease((y-1.092)/.183))
    def fold(a,l,p):
        if not f.detail:return p
        amount=ease((p.y-.921)*17)
        if f.armed:amount*=.535
        t=(p.y-1.07)
        wrinkle=.0041*sin(8*a+9*t)+.0029*cos(4*a-14*t)
        return p+V((sin(a)*wrinkle,.007*cos(3*a+9*t),cos(a)*wrinkle))*amount
    sleeve(f,rows,s,mat,col,tailor,18 if f.detail else n,shape=fold,caps=True,
        uv=lambda u,v,i,l:(u,(rows[l][0]-.909)*1.573))
    if f.armed:
        helm=STEEL_C if f.job=='captain' else 0x736762
        for l in range(2 if f.detail else 1):
            y=1.406+l*.064;w=.268-l*.013
            sleeve(f,[(y-.037,w,.0,.122,.124),(y+.013,w,.0,.116,.119),(y+.064,w-.014,.0,.091,.091),(y+.09,w-.027,.0,.057,.065),(y+.104,w-.036,.0,.029,.038),(y+.111,w-.041,0,.004,.008)],
                s,IRON,helm,j,23 if f.job=='captain' and f.detail else n,caps=True)
            if f.detail and f.job=='captain':
                for t in arc(-.211,1.916,9):
                    f.ball((s*(w+.122*sin(t)),y-.014,-.125*cos(t)),(.0058,.0054,.0059),GOLD,RIM,j,7,5)
                stripe=[(s*(w+dx),y+dy,dz) for dx,dy,dz in [(.026,-.036,-.121),(.021,.016,-.119),(.013,.058,-.096),(-.009,.094,-.067),(-.039,.113,0)]]
                f.tube(spline(stripe,3),.00311,GOLD,RIM,j,6)
            if f.detail or f.middle:f.ring((s*w,y-.036,0),.122,.124,.007,GOLD,f.trim,j,n,5)
        sleeve(f,[(.932,.312,-.078,.058,.064),(1.041,.309,-.058,.069,.075),(1.145,.301,-.028,.087,.091)],s,LEATHER,0x644031,a,n)
        for y in [.979,1.109]:
            z=(y-.95)*.31-.074
            sleeve(f,[(y-.011,.308,z,.086,.083),(y+.012,.306,z,.089,.086)],s,IRON,helm,a,n)
    else:
        kirtle(f,s,k)
    if f.job=='regent':hands(f,s,k)
    else:hand(f,s,k)


def tunic(f):
    f.group('Kirtle' if f.female and not f.armed else 'Doublet')
    j='spine';p='pelvis';n=22 if f.detail else 15 if f.middle else 10
    armor=f.armed
    dress=f.female and not f.armed
    chest=[(.964,.189,.151),(1.045,.187,.141),(1.112,.17,.133),(1.218,.177,.136),
        (1.358,.215,.164,-.018),(1.423,.221,.16,-.016),(1.496,.231,.116,-.003),(1.535,.142,.084)]
    if f.female:
        chest=[(y,w*.91,d*.924,off[0] if off else 0.) for y,w,d,*off in chest]
    def weight(u,v,i,l):
        return (p,j,ease((v-.05)*3.89))
    def fabric(a,i,q):
        if armor or not f.detail:return cloth(f,a,i,q)
        y=q.y
        folds=(.0147*sin(a*9+y*3.83)+.0067*sin(17*a-y*5.67))*(1-ease((y-1.2)*3.))
        puckering=.0079*sin(72*y+1.84*cos(3*a)+a)*ease((1.29-y)*5.)
        wrinkles=.0063*sin(21*y+8.7*sin(a+3)+.471*sin(a*6))+folds+puckering
        q.x+=wrinkles*sin(a)
        q.z+=wrinkles*cos(a)
        q.y+=.0068*sin(6*a+y*8.06)
        return q
    if f.detail and not armor:
        chest=[tuple(lerp(i,j,u) for i,j in zip((*a,0)[:4],(*b,0)[:4]))
            for a,b in zip(chest,chest[1:]) for u in [0,.333,.667]]+[chest[-1]]
    f.shell(chest,MAIL if armor else LINEN,LINK if armor else f.wool,weight,34 if f.detail and not armor else n,
            shape=fabric,caps=True,ao=lambda u,v,i,k:1.-.16*abs(v-.564)*1.71)
    if f.job=='regent':
        regalia(f)
        return
    bottom=.194 if dress else (.653 if f.job in ['pike','captain'] else .729)
    bottom+=.041*(f.idx%3)
    w=.421 if dress else .312
    pattern=[(bottom,w,w*.824,.03),(bottom+.048,w*.97,w*.795,.03),(.5*(bottom+.97),w*.811+.021,w*.647+.047,-.009 if dress else .011),(.881,.246,.191,.02),(.985,.211,.149),(1.097,.168,.131)]
    def winds(u,v,i,l):
        if v>.78:return p
        x=sin(u*TAU)
        amt=ease((.852-v)*1.173)*(.719 if dress else .613)
        return (p,'thigh.'+('L' if x<0 else 'R'),amt*(.733+.267*abs(x)))
    def drape(a,k,q):
        t=(q.y-bottom)/(1.097-bottom)
        ridge=sin(11*a+t*.81+.38*sin(a*4+t))+.451*sin(17*a-.93*t)+.28*cos(27*a+.16*t)
        wave=((.0221 if dress else .0149)*ridge+.007*sin(7*a+2*t))*(1.15-.67*t)
        q.x+=wave*sin(a)
        q.z+=wave*cos(a)
        q.y+=(.009*sin(a*7)+.012*cos(a*3))*(1-t*.86)
        return q
    pleats=59 if f.detail and dress else 37 if f.detail else 27 if f.middle else n
    f.shell(pattern,LINEN,f.wool,winds,pleats,shape=drape,ao=lambda u,v,i,l:.716+.115*v+.167*sin(11*TAU*u+v*.81))
    if f.detail or f.middle:
        def row(t):
            return tuple(lerp(i,j,t)+(0,.0047,.0047,0)[k] for k,(i,j) in enumerate(zip(pattern[0],pattern[1])))
        f.shell([row(0),row(.2),row(.85),row(1)],LINEN,tint(f.trim,.871),lambda u,v,i,l:winds(u,v*.2,i,l),pleats,shape=drape)
        for low,high in [(.171,.292),(.71,.84)]:
            f.shell([(y,w+.0026,d+.0024,z) for y,w,d,z in [row(low),row(high)]],
                LINEN,tint(f.wool,1.279),lambda u,v,i,l:winds(u,lerp(low,high,v)*.2,i,l),pleats,shape=drape)
    if f.job in ['smith','apron']:
        workApron(f)
    elif not armor:
        capelet(f)
        if f.detail:
            for i in range(4):
                f.ball((0,1.184+i*.05,-.152-i*.012),(.008,.01,.009),GOLD,f.trim,j,7,3)
    else:
        col=STEEL_C if f.job=='captain' else 0x6c5047 if f.job=='raider' else 0x767d85
        f.shell([(1.064,.192,.164),(1.161,.189,.148),(1.289,.211,.181),(1.353,.239,.191,-.02),
            (1.475,.239,.17,-.009),(1.532,.166,.117),(1.548,.121,.091),(1.56,.068,.06)],IRON if f.job!='raider' else LEATHER,col,j,n,caps=True)
        if f.job=='raider':
            for l in range(4):
                y=1.19+l*.077
                f.shell([(y,.222,.18+l*.011,-.009),(y+.069,.213+l*.015,.18+l*.011,-.012)],BLACK,tint(BLACKENED,1.05+l*.079),j,n)
            f.strip([(-.182,1.503,-.114),(-.066,1.39,-.237),(.043,1.253,-.209),(.172,1.127,-.142)],(.056,.05,0),LINEN,0xa23a2c,j,flip=True)
        else:
            f.strip([(0,1.449,-.187),(0,1.407,-.206),(0,1.357,-.219),(0,1.164,-.159),(0,1.066,-.17)],(.296,0,0),TRIM if f.job=='captain' else CREST,0xf7dfbd,j,flip=True)
        mantle(f)
        if f.detail or f.middle:
            for i in range(3):f.ring((0,1.121+.049*i,0),.201,.177,.006,GOLD,f.trim,j,19,4)
            cape=[(0,1.532,.119),(0,1.345,.222),(0,1.076,.236),(0,.8,.299),(0,.546,.352)]
            if f.job=='captain':
                f.strip(cape,lambda i:(.34+.069*i,0,.03),TRIM,0xfbedc8,j,flip=True,wind=lambda u,v,i,l:-v*.76)
    if f.job not in ('smith','apron'):
        f.shell([(.994,.217,.188),(1.072,.211,.181)],LEATHER,OX,p,n,shape=lambda a,k,q:q+V((0,.013*sin(a),0)),caps=True)
        f.box((0,1.034,-.188),(.092,.066,.023),GOLD,COPPER,p)
        f.box((0,1.036,-.2),(.064,.041,.009),LEATHER,HIDE,p)
    if f.detail:pouch(f,(.217,.983,.043),p,.933)
    if f.job in ['pack','satchel','bow']:
        if f.job=='pack':
            f.box((0,1.298,.263),(.471,.41,.223),LEATHER,0x85573b,j,bevel=.061 if f.detail else 0.)
            f.tube([(-.271,1.505,.273),(.271,1.505,.273)],.091,LINEN,f.under,j,11,caps=True)
        else:
            f.box((-.226,1.049,.114),(.087,.297,.261),LEATHER,0x986036,p,bevel=.04 if f.detail else 0.)
        for s,k in SIDES:
            f.tube([(.161*s,1.126,-.096),(.171*s,1.331,-.149),(.186*s,1.484,-.117),(.171*s,1.54,0),(.166*s,1.451,.182),(.166*s,1.326,.243)],.029,LEATHER,OX,j,6,oval=.479)
            if f.job!='pack':break
    if f.job=='bow':
        points=[(-.357,.893,.187),(-.319,1.243,.265),(-.138,1.435,.318),(.112,1.652,.317),(.373,1.852,.213)]
        f.cord(points,.014,LEATHER,0xe19a49,j,6)
        f.tube([points[0],points[-1]],.003,LINEN,FLAX,j,4)
    if f.job=='pike':
        x=.311;z=-.121
        f.tube([(x,.047,z),(x,2.358,z)],.021,LEATHER,0x713e20,'hand.R',7)
        f.tube([(x,2.296,z),(x,2.347,z),(x,2.469,z),(x,2.691,z)],[.051,.026,.077,.002],STEEL,SILVER,'hand.R',6,oval=.47)
        f.strip([(x,2.319,z),(x+.185,2.347,z),(x+.319,2.296,z),(x+.439,2.267,z)],lambda i:(0,.181-i*.048,0),FLAG,0xffe4cc,'hand.R',wind=lambda u,v,i,k:v*.156)
    if f.job=='raider':
        if f.detail or f.middle:longsword(f,False)
        else:
            f.tube([(.317,.877,.07),(.317,.877,-.223),(.317,.877,-.969),(.317,.877,-1.17)],[.022,.043,.026,.001],IRON,STEEL_C,'blade',5,oval=.44)
    if f.job=='captain':
        f.tube([(-.287,.783,.13),(-.239,1.14,-.042),(-.209,1.346,-.131)],.022,LEATHER,OX,'pelvis',8)
        f.tube([(-.239,1.14,-.043),(-.367,.429,.523)],.043,LEATHER,0x443229,'pelvis',8)
        f.box((-.239,1.136,-.036),(.037,.039,.277),GOLD,RIM,'pelvis',rot=(-.36,0,0))
        f.ball((-.209,1.346,-.131),(.035,.046,.036),GOLD,RIM,'pelvis',9,6)

def make():
    only=set(sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else set()
    justStreet='--street' in only
    only.discard('--street')
    for level in (['Street'] if justStreet else ['Far','Street','']):
        detail=not level
        start()
        for idx,(name,look) in enumerate(recipes.items()):
            if only and name not in only:continue
            f=Townsfolk(name+level,detail)
            f.middle=level=='Street'
            f.female,f.hat,f.hair,key,f.wool,f.under,f.trim,f.job=look
            f.skin=FACES[key];f.idx=idx
            f.armed=f.job in ['raider','pike','captain']
            bodyRig(f,False)
            f.joint('eyelid',[0,1.699,-.117],'head')
            f.joint('jaw',[0,1.663,-.039],'head')
            f.joint('lip',[0,1.629,-.131],'head')
            for side,k in SIDES:
                f.joint('brow.'+k,[.03*side,1.716,-.115],'head')
                f.joint('corner.'+k,[side*.025,1.626,-.127],'head')
            portrait(f)
            tunic(f)
            for s,k in SIDES:
                if f.job!='regent':legs(f,s,k)
                arms(f,s,k)
            if f.job=='lute':lute(f)
            f.write(False)
            if detail:
                obj=bpy.data.objects[name]
                obj.location=((idx%5-2)*1.68,(idx//5)*2.36,0)
    if only or justStreet:return
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type=='VIEW_3D':
            region=area.spaces.active.region_3d
            region.view_distance=10.6;region.view_location=(0,3.12,.945)
            area.spaces.active.shading.color_type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Dawnmarket.blend'),compress=True,check_existing=False)

if __name__=='__main__':make()
