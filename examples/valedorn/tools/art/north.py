"""Osric's standard, the bird that keeps watch over a silver crown."""
from common import *
from PIL import ImageDraw
from math import pi, sin, cos

black='#101b2b'; sea='#173958'; blue='#23507d'; thin='#213243'
gilt='#ffc968'; pale='#ffe8a4'; silver='#dbeaf1'; steel='#749bc3'; white='#fffdee'; slate='#425785'
def arms():
    sw,sh=1536,3072
    cloth=Image.new('RGB',(sw,sh),sea)
    draw=ImageDraw.Draw(cloth)
    # The design is authored on a 1024 unit wide silk hanging.
    def pts(points):
        return [(round(x*1.5),round(y*1.5)) for x,y in points]
    def poly(nodes,col,edge=black,w=4):
        draw.polygon(pts(nodes),fill=col,outline=edge,width=round(w*1.5))
    def line(nodes,col,w):
        draw.line(pts(nodes),fill=col,width=round(w*1.5),joint='curve')
    def circle(x,y,r,col,edge=None,w=2):
        draw.ellipse(pts(((x-r,y-r),(x+r,y+r))),fill=col,outline=edge,width=round(w*1.5))
    def star(x,y,r,col):
        poly([(x+sin(i*.25*pi)*r*(.34 if i%2 else 1),y+cos(i*.25*pi)*r*(.29 if i%2 else 1.17))
            for i in range(8)],col,thin,2)
    for i in range(10):
        for j in range(16):
            x=i*119+46-(j%2)*59
            y=j*143
            poly([(x-59,y),(x,y-143),(x+59,y),(x,y+143)],None,'#345372',4)
            circle(x,y,6,steel)
            if (i+j)%3==0:star(x,y,15,steel)
    for i,c,w in [(13,black,27),(23,steel,4),(31,pale,6),(54,blue,31),(75,gilt,8),(86,steel,5),(96,silver,3)]:
        line([(i,0),(i,2048)],c,w)
        line([(1023-i,0),(1023-i,2048)],c,w)
        line([(0,i),(1023,i)],c,w)
    for i in range(21):
        for side in [53,971]:
            y=83+i*104
            poly([(side,y-47),(side+14,y),(side,y+47),(side-14,y)],steel,thin,1)
            circle(side,y,9,white)
    for d,col,w in [(0,black,24),(1,silver,10),(30,gilt,8),(57,steel,11),(68,pale,7)]:
        line([(23,1582+d),(512,1816+d),(1001,1582+d)],col,w)
    for i in range(15):
        x=i*54+134
        star(x,1553+(.48*min(x-134,890-x)),17,gilt)
    # Rings of an eclipsed sun.
    for i in range(40):
        a=i*pi/20
        def pt(r,t=0):return (512+r*sin(a+t),705+r*cos(a+t))
        reach=478 if i%5==0 else 411 if i%2 else 448
        poly([pt(363,-.063),pt(reach),pt(363,.063)],pale if i%2 else gilt,black,3)
        if i%5==0:circle(*pt(reach+18),8,white)
    for r,c in [(381,black),(368,gilt),(352,sea),(333,steel),(328,black),(307,blue),(291,'#17253d')]:
        circle(512,705,r,c)
    for i in range(32):
        a=pi*i/16
        circle(512+343*cos(a),705+343*sin(a),6,pale)
    # Raven with wings raised over a long, split tail.
    for side in [-1,1]:
        def wing(nodes,col,edge=black,w=5):
            poly([(512+side*x,y) for x,y in nodes],col,edge,w)
        wing([(10,819),(143,1137),(95,1061),(141,1265),(11,1105)],silver)
        wing([(55,703),(162,569),(235,532),(357,319),(293,657),(223,791),(46,912)],steel)
        for i in range(9):
            low=944-18*i
            tx=282+104*sin(.4*i)-4*i
            ty=929-79*i
            root=41+12*i
            wing([(root,low-73),(tx-49,ty+11),(tx,ty-66),(tx-12,ty+14),(tx-57,ty+62),(root+1,low+25)],silver)
            wing([(root+11,low),(tx-38,ty+21),(tx-101,ty+71)],steel,None,1)
        for k in range(4):
            wing([(38,771-43*k),(119+24*k,654-55*k),(103+46*k,592-66*k),(132+48*k,567-77*k),
                  (121+33*k,679-63*k),(67,826-31*k)],white)
    poly([(512,982),(394,853),(411,778),(470,702),(478,579),(432,534),
          (463,473),(532,457),(576,488),(580,550),(534,592),(559,707),(608,791),(598,848)],white)
    poly([(462,507),(409,533),(375,585),(436,566),(490,572)],pale)
    poly([(514,976),(464,789),(532,868),(576,804),(557,895)],steel)
    poly([(547,462),(575,478),(632,558),(568,529),(602,590),(547,556)],silver)
    circle(495,512,20,black)
    circle(489,508,7,gilt)
    for s in [-1,1]:
        line([(512+s*25,914),(512+s*82,993),(512+s*103,1012)],pale,17)
        star(512+s*107,1013,23,gilt)
    # Crown suspended above the raven and the sword beneath it.
    poly([(361,142),(448,201),(512,96),(577,201),(662,142),(629,261),(394,261)],gilt)
    line([(387,242),(639,242)],black,9)
    for x,y in [(361,141),(512,97),(662,141)]:star(x,y,23,white)
    poly([(512,1616),(467,1266),(512,1206),(557,1266)],silver)
    poly([(512,1616),(512,1217),(548,1268)],steel,None,1)
    line([(512,1096),(512,1274)],gilt,26)
    poly([(303,1335),(359,1268),(491,1283),(512,1252),(533,1283),(665,1268),(721,1335),(552,1312),(512,1346),(472,1312)],gilt)
    star(512,1297,38,white)
    for x,y,r in [(228,282,61),(796,282,61),(252,1124,41),(774,1124,41),(243,1466,27),(781,1466,27),(512,1698,47)]:
        star(x,y,r,pale)
    x,z=grid(1024)
    haze=fbm(x,z,7,6,668,.553)
    yarn=noise(x,z,178,6,198)+noise(x,z,11,218,199)
    distress=fbm(x,z,61,5,103,.596)
    col=np.array(cloth.resize((1024,1024),Image.Resampling.LANCZOS),'f')
    col=mix(col,rgb('57433b'),sat(.114+.213*distress+.171*haze)[:,:,None])
    col*=np.clip(.995+.042*yarn+.114*haze+.052*distress,.728,1.226)[:,:,None]
    im=Image.fromarray(u8(col)).resize((512,512),Image.Resampling.LANCZOS)
    cut=z+.247*abs(x-.5)+.041*haze+.009*distress+.021*noise(x,z,74,1,666)
    mask=1-smooth(.989,.997,cut)
    for i,h,w,t in [(.15,.424,.007,.021),(.436,.266,.007,-.014),(.898,.217,.016,.042),(.316,.11,.012,-.033),(.763,.396,.004,.019),(.741,.189,.021,.027)]:
        gap=abs(x-i-(z-1)*t+.0042*distress)
        mask*=smooth(.12,.91,gap/w+smooth(1.,1.-h,z))
    im.putalpha(Image.fromarray(u8(mask*255)).resize((512,512),Image.Resampling.LANCZOS))
    im.save(OUT/'maps/leaf63.png')
if __name__=='__main__':arms()
