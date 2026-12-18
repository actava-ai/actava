"""Royal heraldry, woven borders, leaded windows and trading signs."""
from common import *
from PIL import ImageDraw
from math import cos,sin,pi
import json,random
R=random.Random(7829)
N=1024
x,y=grid(N)
fabric=fbm(x,y,9,6,722)*.037+noise(x,y,391,seed=8)*.054+noise(x,y,115,5,12)*.051
gold='#eabb68';ivory='#ffdf93';shadow='#6b3c1d';wine='#861729'
def init(bg):
    global im,pen
    im=Image.new('RGBA',(N,N),bg)
    pen=ImageDraw.Draw(im)
def save_decal(i,weather=.75):
    f=np.asarray(im).astype('f')
    f[:,:,:3]*=1-weather*(.072+fabric[:,:,None])
    a=Image.fromarray(u8(f)).resize((512,512),Image.Resampling.LANCZOS)
    a.save(OUT/f'maps/leaf{i}.png')
def rect(x,y,w,h,c):
    pen.rectangle((x,y,x+w,y+h),fill=c)
def diamond(x,y,w,h,c):
    pen.polygon((x-w,y,x,y-h,x+w,y,x,y+h),fill=c)
def star(x,y,r,c,points=8):
    pen.polygon([(x+cos(i*pi/points)*r*(.34 if i%2 else 1),y+sin(i*pi/points)*r*(.34 if i%2 else 1)) for i in range(points*2)],fill=c)
def ring(x,y,r,c,w=4):
    pen.ellipse((x-r,y-r,x+r,y+r),outline=c,width=w)
def sun(x,y,r):
    ring(x,y,r,gold,6)
    ring(x,y,r*.958,gold,2)
    for j in range(40):
        a=j*pi/20.
        size=1.13 if j%2 else 1.24
        p=lambda t,u:(x+cos(t)*u*r,y+sin(t)*u*r)
        pen.polygon([p(a-.029,1.02),p(a,size),p(a+.029,1.02)],fill=gold)
def hart(x,y,w,h,ink=None):
    for c,pts in json.loads((ROOT/'src/ui/hart.json').read_text()):
        for sign in [-1,1]:
            v=[(x+sign*(a/100-.5)*w,y+(b/100-.5)*h) for a,b in zip(pts[::2],pts[1::2])]
            pen.polygon(v,fill=(ink or [gold,ivory,'#3e1d0c'])[c])
def bands(n=26):
    for xx in [16,24,70,81]:
        for xxx in [xx,1024-xx]:rect(xxx,0,5 if xx==24 else 3,1024,gold)
    for j in range(n):
        y=(j+.5)*N/n
        for xx in [49,975]:
            diamond(xx,y,18,N/n*.454,gold)
            diamond(xx,y,10,N/n*.31,wine)
            diamond(xx,y,4,N/n*.16,ivory)
def tapestry(bg):
    init(bg)
    dye=tuple(min(255,int(i*1.17)) for i in im.getpixel((0,0))[:3])
    for j in range(17):
        for k in range(10):
            a=k*126+(j%2)*63
            b=j*64
            star(a,b,24,dye,4)
            pen.line((a,b,a+63,b+64),fill=dye,width=3)
            pen.line((a,b,a-63,b+64),fill=dye,width=3)
def flags():
    tapestry('#a91b2b')
    bands(30)
    for xx in (15,23,63,77,934,943,985,999):rect(15,xx,994,4,gold)
    sun(512,414,194);hart(512,438,748,461)
    for j in range(5):
        star(512+(j-2)*126,811,40 if j==2 else 21,ivory)
    save_decal(12)
    tapestry('#a5192b')
    bands(31)
    for xx in [37,44,869,891]:rect(15,xx,994,6,gold)
    hart(512,319,813,428)
    pen.line((106,386,512,764,918,386),fill=gold,width=13)
    pen.line((106,425,512,801,918,425),fill=gold,width=4)
    star(512,625,68,ivory)
    for xx in (221,296,728,803):diamond(xx,758,21,38,gold)
    # Frayed, split points.
    pen.polygon([(0,925),(196,1000),(260,868),(479,1005),(522,903),(583,1007),(821,857),(850,993),(1024,924),(1024,1024),(0,1024)],fill=(0,0,0,0))
    for i in range(91):
        xx=R.randrange(1024)
        pen.polygon((xx-4,1024,xx+R.randrange(-17,17),R.randrange(781,992),xx+R.randrange(3,29),1024),fill=(0,0,0,0))
    save_decal(13)
    init('#e3ded4')
    for a in [0,512]:
        rect(a,0,255,1024,'#962835')
    for a in range(4):
        rect(a*256,0,8,1024,'#c4945a')
        rect(a*256+12,0,3,1024,ivory)
    save_decal(16)
    tapestry('#0e3038')
    for r in (3,11,95,108,318,332):pen.rectangle((r,r,1023-r,1023-r),outline=gold,width=6)
    for i in range(13):
        for j in range(13):
            xx=128+64*i
            yy=128+64*j
            if max(abs(xx-512),abs(yy-512))>=220:star(xx,yy,28,ivory,4)
    star(512,512,183,ivory)
    ring(512,512,165,gold,7)
    diamond(512,512,56,61,wine)
    save_decal(17)
    tapestry('#8a2329')
    for j,col in [(8,gold),(16,ivory),(61,gold),(77,gold),(103,gold),(180,ivory),(204,gold)]:
        pen.rectangle((j,j,1023-j,1023-j),outline=col,width=6)
    for i in range(64):
        for k in range(2):
            for a in [143,881]:
                xx,yy=(i*16,a) if k==0 else (a,i*16)
                diamond(xx,yy,9,16,ivory)
    for k in range(5):
        diamond(512,512,293-k*56,289-k*56,[gold,'#103446','#b7462f',ivory,'#2f4851'][k])
    save_decal(21)
def windows():
    init('#1d1316')
    for x0 in range(0,1024,44):
        for y0 in range(0,1024,63):
            rect(x0+4,y0+3,38,55,R.choice(['#694218','#143155','#1d4260','#751c0d','#9c5022']))
    for s in range(4):
        off=s*256
        for i in range(15):
            rect(off+44*i%233,i*67,11,53,'#ccb775')
        rect(off,0,27,1024,'#100d0f')
    for s in range(16):
        a=s*pi/8
        p=lambda a,r:(512+r*cos(a),399+r*sin(a))
        pen.polygon([p(a,29),p(a+.14,252),p(a,323),p(a-.14,252)],fill='#d89046' if s%2 else '#1d5166',outline='#170f14',width=9)
    for r in [345,302,248,136]:
        ring(512,399,r,'#1d1010',16)
        ring(512,399,r-8,'#c47e41',6)
    star(512,399,195,'#edc877')
    star(512,399,151,'#ae431c')
    save_decal(14)
    init('#39200f')
    for i in range(-4,16):
        for j in range(17):
            xx=i*126+63*(j%2)
            yy=j*64
            diamond(xx,yy,59,61,R.choice(['#c47a35','#a45923','#b76027','#d5903e']))
    for k in range(5):rect(-13,k*256-13,1044,25,'#20160d')
    for k in range(4):rect(k*341-16,0,34,1024,'#20160d')
    save_decal(15)
def misc():
    init('#1f373b')
    for k in [24,54,86]:pen.rectangle((k,k,1024-k,1024-k),outline=gold,width=8)
    hart(512,508,811,791)
    for k in [133,891]:
        for j in [133,891]:star(k,j,46,ivory)
    save_decal(20)
    init((0,0,0,0))
    for i in [-1,1]:
        pen.polygon([(512+i*w,vy) for w,vy in [(0,427),(136,288),(347,293),(492,399),(453,408),(384,377),(416,427),(348,389),(366,443),(286,409),(243,421),(130,409),(0,547)]],fill='#7b7772')
    pen.polygon([501,378,532,378,560,757,469,757],fill='#524845')
    save_decal(22)
    init('#47321d')
    for j in range(8):
        h=j*128
        rect(0,h,1024,6,ivory)
        for i in range(8):
            xx=128*i
            diamond(xx,h+66,62,52,gold)
            diamond(xx,h+66,51,42,'#503316')
            star(xx,h+66,35,gold,4)
    save_decal(23)
if __name__=='__main__':
    flags();windows();misc()
    sheet=Image.new('RGB',(1024,768),'#615745')
    for i in range(12):
        f=Image.open(OUT/f'maps/leaf{i+12}.png').resize((256,256))
        sheet.paste(f,(i%4*256,i//4*256),f)
    sheet.save(ROOT/'output'/'tapestry.jpg',quality=95)
