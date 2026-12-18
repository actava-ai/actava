"""Hand-authored masks in facial millimetres. Nine skin palettes share
UV coordinates with portrait.py and retain pores and creases at arm's length."""
from common import *
import math

def facial_map(layer,seed):
    rng=np.random.default_rng(seed)
    u,v=grid(512)
    x=(u-.5)*230
    y=v*280+1580
    a=np.abs(x)
    def n(k,tag):
        return noise(u,v,k,k,seed+tag)
    def film(t,spread):
        return np.exp(-(t/spread)**2)
    def zone(px,py,w,h):
        return np.exp(-((a-px)/w)**2-((y-py)/h)**2)
    def stain(mask,delta):
        nonlocal skin
        skin+=mask[...,None]*rgb(delta)
    mature=layer in (2,3,6,7,8)
    male=layer in (1,3,5,6,7)
    cells=fbm(u,v,21,5,seed,.57)
    grit=n(158,232)*.6+n(239,217)*.5
    pore=smooth(-.95,-1.81,n(289,184)+n(74,182)*.29)
    line=n(4,26)
    pigments=fbm(u,v,3,6,seed+81,.61)
    spots=fbm(u,v,28,4,seed+238,.59)
    skin=np.zeros((512,512,3),'f')+[221,221,219]
    # Capillary perfusion, cheekbones, sun exposure and cooler eye sockets.
    stain(zone(44,1676,26,20)*(.69+.26*cells),[14,-11,-10])
    stain(zone(12,1657,14,7)+zone(0,1681,8,29),[12,-10,-14])
    stain(zone(38,1640,23,22),[-8,-12,-14])
    stain(zone(0,1616,23,7),[-18,-23,-27])
    stain(zone(31,1701,21,11),[-28,-35,-34])
    stain(zone(32,1691,17,8),[-12,-18,-10])
    stain(zone(10,1650,4.2,2.64),[-57,-61,-64])
    stain(zone(6,1648,13,3.61),[-12,-19,-22])
    stain(zone(18,1656,3,6.61),[-12,-24,-24])
    stain(zone(2,1657,7,5.61),[11,4,3])
    stain(zone(2,1696,5,9),[-7,-6,-6])
    stain(zone(52,1662,13,19),[12,5,3])
    stain(zone(37,1705,22,4),[-16,-21,-16])
    stain(zone(30,1714,22,5),[-9,-8,-12])
    stain(zone(30,1700,24,10),[-6,-5,-3])
    stain(zone(27,1674,8,7),[8,3,1])
    stain(zone(0,1742,36,22),[9,7,4])
    stain(zone(27,1716,19,5),[19,17,12])
    stain(zone(8,1681,3,16),[-14,-14,-14])
    stain(zone(26,1624,6,5),[-27,-37,-35])
    stain(zone(0,1599,21,11),[14,6,5])
    stain(zone(0,1625,26,7),[-11,-39,-28])
    stain(zone(0,1702,8,29),[14,8,1])
    stain(zone(13,1718,4,18),[-6,-5,-6])
    stain(zone(56,1718,18,14),[-21,-24,-22])
    stain(zone(57,1660,9,16),[13,-6,-3])
    stain(film(y-1652+1.277*(a-16)+.029*(a-16)**2+cells*.62,1.12)*zone(23,1642,14,14),[-11,-15,-14])
    if male:
        dark=zone(34,1614,37,31)+.58*zone(3,1640,27,7)
        stain(dark*(.428+smooth(.07,1.33,grit)*.864),[-41,-26,-19])
    if layer in (5,6):
        # Beard roots emerge gradually. A broken line of short stubble
        # bridges the clean cheek and the first silhouette of the whiskers.
        t=np.arcsin(sat(a/79))/1.494
        border=1608+54*smooth(.165,.911,t)+14*smooth(.781,1.031,t)
        border+=2.6*np.cos(7*np.sin(t*1.495))+1.45*np.cos(t*16.8)+1.4*cells
        fringe=smooth(-13.,8.,border-y)*smooth(84.,79.,a)
        root=smooth(-.47,1.316,n(164,46)*.701+.348*grit+.156*cells)
        upper=zone(11,1638,18,6)*smooth(1.,4.,a)
        soft=(fringe+.851*upper)*(.639+.883*root)
        stain(soft,[-87,-72,-59])
        stain(fringe*pore,[-56,-59,-48])
    if layer==6:
        # An older face. Freckles, weathering and a pinched brow.
        stain(smooth(.69,1.41,spots+.421*cells)*zone(61,1704,25,63),[-29,-38,-43])
        stain(film(a-5-(y-1718)*.134+line*.273,1.16)*zone(6,1722,16,15),[-26,-32,-26])
        stain(film(a-18-.493*(1651-y)+cells*.73,1.55)*zone(28,1638,14,23),[-21,-26,-29])
        stain(film(y-1685-.016*(a-31)**2,1.33)*zone(35,1685,19,8),[-23,-23,-21])
    if layer==7:
        mark=film(y-1708,19)
        d=x-29+.526*(y-1708)+.394*grit+.917*cells
        stain(film(d,3.194)*mark,[12,-49,-51])
        stain(film(d-1.04,.796)*mark,[22,41,43])
    # Fine structural creases and short crinkles at the orbit.
    fold=1.387 if mature else .92
    for j in range(4):
        y0=1691-j*3.4+.015*(a-31)**2+.32*cells
        stain(film(y-y0,1.09-j*.074)*zone(36,1685,16,12)*fold,[-11,-17,-14])
    for j in range(3):
        y0=1700+(a-48)*(.22-j*.27)+.51*cells
        stain(film(y-y0,.49)*zone(53,1698,9,5)*fold,[-31,-35,-34])
        y1=1734+j*6.2+.0013*(a-31)**2+1.76*line+.34*cells
        stain(film(y-y1,1.03)*zone(14,1740,36,22)*fold,[-11,-14,-14])
    # Irregular melanin, flat scars, freckles and the faintest broken veins.
    stain(pigments,[5,8,9]);stain(cells,[4.73,4.31,5.23]);stain(grit,[5,5,5])
    stain(pore,[-21,-17,-16])
    flecks=smooth(1.16,2.,spots+.56*grit)*zone(35,1674,29,21)
    stain(flecks,[-27,-38,-39])
    for i in range(42 if layer==8 else 133):
        px=rng.normal(28,22)*rng.choice([-1,1]);py=rng.normal(1678,14)
        if abs(px)>79:continue
        rad=rng.uniform(.31,1.16)
        cx=round((px/230+.5)*512);cy=round((py-1580)/280*512)
        if not (5<cx<507 and 5<cy<507):continue
        region=np.s_[cy-4:cy+5,cx-4:cx+5]
        dot=film(x[region]-px,rad)*film(y[region]-py,rad*.91)
        skin[region]-=dot[...,None]*rng.uniform(.31,1.13)*rgb([37,62,54])
    if layer==0:
        t=(y-1665)/49
        line=x+42+12*t+.63*cells+1.4*np.sin(t*4.4)
        cut=film(t,.63)*smooth(.45,.86,np.abs(y-1701)/10)
        stain(film(line,2.1)*cut,[7,-24,-24])
        stain(film(line+.51,.674)*cut,[-23,-37,-37])
        stain(film(line-.477,.643)*cut,[26,34,27])
        stain(film(x-36,.911)*film(y-1650,1.06),[-88,-104,-107])
    if layer==8:
        # Elowen has a weathered ivory complexion, a small mole above
        # the left side of the lip and narrow lines around the eyes.
        undercoat=skin.copy()
        stain(1+cells*.076,[-7,-11,-5])
        stain(zone(22,1656,3,10),[-24,-32,-29])
        stain(zone(36,1676,20,15),[7,-19,-11])
        stain(zone(33,1698,22,12),[-19,-38,-15])
        stain(zone(35,1706,18,4),[-23,-21,-11])
        stain(zone(33,1709,18,4),[-28,-41,-19])
        stain(zone(54,1700,19,5),[-13,-22,-12])
        stain(zone(6,1693,9,6),[8,6,11])
        stain(zone(14,1637,8,12),[6,9,13])
        stain(zone(29,1626,12,7),[-16,-23,-15])
        stain(zone(22,1613,11,19),[-12,-21,-13])
        stain(zone(0,1642,4,9),[-12,-29,-21])
        stain(film(x+22.3,1.241)*film(y-1637,1.244),[-106,-148,-146])
        stain(smooth(1.23,1.98,spots+.57*grit)*zone(42,1694,32,61),[-17,-32,-32])
        for i in range(5):
            crease=y-1701+(a-46.1)*(-.291+.176*i)+cells*.447+.644*i
            reach=zone(53,1700,10,6.33)*(1.-.104*i)
            stain(film(crease,.621)*reach,[-46,-51,-50])
            stain(film(crease-.83,.675)*reach,[18,16,15])
        for i in range(3):
            crease=y-1688-.014*(a-33.)**2+.286*(a-31)+cells*.537+3.04*i
            stain(film(crease,.873)*zone(32,1685,13,6),[-21,-26,-26])
            stain(film(crease-.84,1.266)*zone(32,1684,13,6),[16,15,14])
            crease=y-1732-6*i-.0042*(a-29)**2+.856*line+.311*cells
            stain(film(crease,1.)*zone(26,1739,26,11),[-17,-18,-20])
        fold=a-18-.642*(1650-y)+.0041*(1650-y)**2+.56*cells
        stain(film(fold,1.22)*zone(25,1637,9,15),[-26,-36,-34])
        stain(film(fold-2.167,1.767)*zone(28,1637,11,16),[12,15,14])
        skin=undercoat*.486+skin*.514
        stain(film(x+22.3,1.241)*film(y-1637,1.244),[-63,-74,-69])
    rough=184+grit*17+cells*14+12*spots-36*zone(0,1663,13,21)-21*zone(31,1682,26,12)
    number=64 if layer==8 else 24+layer if layer<4 else 48+layer
    save(f'maps/leaf{number}.png',np.dstack([skin,np.maximum(126,rough)]),compress_level=6)
if __name__=='__main__':
    for layer in range(9):facial_map(layer,89+layer*2941)
