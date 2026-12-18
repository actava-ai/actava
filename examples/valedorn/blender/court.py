"""The Kingless Seat. Flanking bronze harts and a dais chair of gilt and yew."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from wildlife import Animal,rig,deerBody,limbs,face
from forge import *

YEW=14; INLAY=0xffd880; BRONZE=0xb08252; SPAR=0xeeaf4d; EBONY=0x362322; RUBY=0x96182c
MOSS=0x416556; GARNET=0x72211c; WOOD=0x8f5436; IVORY=0xffedbe
J='root'
class Bronze(Animal):
    def mesh(self):
        if not self.verts:return
        gilded=self.part.startswith('Antler')
        # Cast and chase the bronze, keeping the fine inlays intact.
        self.mat=[(GOLD,INLAY) if gilded else (PEARL,0x314e44) if mat==PEARL else
            (GOLD,0xb18459) if mat in (HAIR,HORN) else (mat,c) for mat,c in self.mat]
        for i,(x,y,z) in enumerate(self.verts):
            if len(self.info[i])>5:
                r=.91+.063*sin(22*x+7*z)+.081*cos(9*y-18*z)
                self.info[i]=self.info[i][:5]+(tint(BRONZE,r),)
        super().mesh()

def hart(rich):
    f=Bronze('GiltHart'+('' if rich else 'Far'),rich)
    f.deer=f.male=True
    f.tan=BRONZE
    rig(f)
    deerBody(f)
    limbs(f)
    face(f)
    f.group('Gorget')
    if rich:
        for i in (0,1):
            f.ring((0,1.103+i*.049,-.51-i*.026),.163-i*.012,.194-i*.014,.012,GOLD,SPAR,'neck',31,8,rot=(.51,0,0))
        f.ball((0,1.183,-.692),(.051,.062,.017),GOLD,INLAY,'neck',12,7)
        f.ball((0,1.183,-.708),(.023,.033,.012),ENAMEL,GARNET,'neck',10,7)
        f.mesh()
    for obj,_,info in f.parts:
        # Lift the muzzle in salute and draw one forefoot under the breast.
        for vert in obj.data.vertices:
            v=V(unmap(vert.co))
            root=V((0,.897,-.431))
            t=ease((v.y-1.)/.331)*ease((-v.z-.112)/.407)
            v=root+spin(v-root,.173*t,'X')
            v.y+=.081*t
            v.x*=1.+ease((v.y-1.556)*2.719)*.459
            if v.z<-.175 and v.x<-.047:
                amount=ease((.846-v.y)/.366)
                hoof=ease((.452-v.y)/.376)
                v.z+=amount*(-.184+.342*hoof)
                v.y+=amount*(.053+.166*hoof)
            vert.co=map3(v)
        obj.data.update()
    f.write(False)

def chair(rich):
    f=Figure('Throne'+('' if rich else 'Far'),rich)
    f.joint(J,(0,0,0))
    box=lambda p,size,mat,c,b=0,rot=None:f.box(p,size,mat,c,J,bevel=b if rich else 0,rot=rot)
    n=14 if rich else 7
    def post(x,z,base,shape,mat,col):
        f.shell([(y+base,w,w,z,x) for y,w in shape],mat,col,J,n,caps=True)
    def band(x,h,z,r,c=SPAR):
        f.ring((x,h,z),r,r,.011,GOLD,c,J,n,6 if rich else 4)
    def jewel(x,y,z,r,c=GARNET):
        f.ball((x,y,z),(r,r,.38*r),GOLD,INLAY,J,n,6)
        f.ball((x,y,z-.25*r),(.766*r,.766*r,.469*r),ENAMEL,c,J,n,6)
        if rich:
            for a in arc(0,TAU,8)[:-1]:
                f.ball((x+.847*r*cos(a),y+.847*r*sin(a),z-.274*r),(.136*r,.136*r,.122*r),GOLD,SPAR,J,6,4)
    f.group('Yew and tooled oxhide')
    # Seat and footboard. Cresting on the apron and a padded saddle.
    box((0,.113,0),(1.297,.196,1.174),YEW,WOOD,.014)
    box((0,.374,0),(1.224,.479,1.071),YEW,EBONY,.014)
    for h in (.106,.183,.47):
        box((0,h,0),(1.315,.047,1.191),GOLD,SPAR,.013)
    for i in range(-6,7):
        if not rich and i%2:continue
        box((i*.091,.319,-.551),(.052,.163,.048),YEW,WOOD,.006)
        if rich:
            box((i*.091,.391,-.574),(.051,.051,.034),GOLD,SPAR,.005,(0,0,pi/4))
    box((0,.536,-.013),(1.12,.197,.924),LINEN,RUBY,.072)
    f.ball((0,.601,-.026),(.552,.057,.406),LINEN,RUBY,J,20,8)
    box((0,1.404,.406),(1.202,1.893,.191),YEW,WOOD,.031)
    box((0,1.319,.299),(.958,1.469,.189),LINEN,0x831829,.044)
    if rich:
        for j in range(5):
            for i in range(5):
                x=(i-2)*.172+(j%2)*.083-.027
                y=.761+j*.229
                jewel(x,y,.196,.0184)
                for s in (-1,1):
                    if abs(x+s*.086)<.448 and j<4:
                        f.tube([(x,y,.199),(x+s*.086,y+.229,.199)],.0031,LEATHER,0xd59654,J,5)
    f.group('Crockets and capitals')
    for s in (-1,1):
        x=s*.577
        for z,h in [(-.449,1.019),(.386,2.893)]:
            post(x,z,0,[(.04,.123),(.147,.109),(.233,.112),(.302,.083),(.407,.096),
                 (.47,.079),(h-.251,.093),(h-.154,.127),(h-.087,.109),(h,.076)],YEW,WOOD)
            for y in ([.104,.214,.449,h-.276,h-.153,h-.11] if rich else [.216,h-.153]):band(x,y,z,.114)
            if z<0:
                f.ball((x,h-.029,z),(.113,.108,.115),GOLD,SPAR,J,n,8)
                jewel(x,.974,-.562,.068,MOSS)
            else:
                post(x,z,h,[(0,.146),(.046,.133),(.079,.093),(.317,.057),(.434,.006)],GOLD,SPAR)
                if rich:
                    for k in range(12):
                        a=k*TAU/12
                        x0=x+sin(a)*.092
                        z0=z+cos(a)*.092
                        f.tube([(x0,.976,z0),(x0,h-.16,z0)],.012,GOLD,BRONZE,J,6)
                    for y in [1.141,2.073,2.551]:band(x,y,z,.101)
        box((x,.894,-.037),(.201,.177,.864),YEW,WOOD,.028)
        for y in (.853,.977):box((x,y,-.036),(.211,.028,.883),GOLD,SPAR,.006)
        box((x-.123*s,1.389,.231),(.101,1.519,.13),YEW,EBONY,.019)
        for a in (0,1):
            box((x-s*(.139+a*.038),1.391,.147),(.022,1.516,.041),GOLD,SPAR,.004)
        if rich:
            for y in [1.161,1.689,2.171]:
                jewel(x,y,.277,.068)
    f.group('Sun in splendor')
    # Radiating gilded leaves crown a rosette above the sovereign's head.
    box((0,2.271,.367),(1.104,.267,.243),YEW,EBONY,.019)
    f.ball((0,2.185,.223),(.536,.537,.159),YEW,WOOD,J,27,12)
    for r,c in [(.49,SPAR),(.416,BRONZE),(.269,INLAY),(.183,SPAR)]:
        f.ring((0,2.204,.058),r,r,.021,GOLD,c,J,n*2,6,rot=(pi/2,0,0))
    for k in range(24 if rich else 12):
        a=TAU*k/(24 if rich else 12)
        high=max(0.,sin(a))**3
        reach=.513+high*(.621+.229*cos(a*8))+.076*cos(a*12)
        def ray(t,w,depth=.054):
            return V((sin(a)*w+t*cos(a),2.204-cos(a)*w+t*sin(a),depth))
        f.tube([ray(.414,0,.112),ray(.486,0,.103),ray(reach*.92,0,.144),ray(reach,0,.151)],
            [.044,.057,.027,.002],GOLD,SPAR,J,7,oval=.58,ref=(sin(a),-cos(a),0.))
        if rich:
            f.ball(ray(.349,0,.067),(.083,.039,.039),GOLD,INLAY,J,7,5,rot=(0,0,a))
            f.ball(ray(.457,0,.046),(.023,.023,.024),ENAMEL,0x84372a,J,7,5)
            if high>.2:
                for s in (-1,1):
                    f.tube([ray(.58,0,.102),ray(.61,.062*s,.127),ray(.691,.104*s,.112)],
                      [.026,.026,.003],GOLD,INLAY,J,6)
    jewel(0,2.204,.036,.173,0x254c49)
    f.write(False)

def make():
    for high in (False,True):
        start()
        hart(high)
        chair(high)
    bpy.data.objects['GiltHart'].location=(2.43,0,0)
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type=='VIEW_3D':
            region=area.spaces.active.region_3d
            region.view_distance=6.71
            region.view_location=(1.,0.,1.5)
            area.spaces.active.shading.color_type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'HighCourt.blend'),compress=True,check_existing=False)

if __name__=='__main__':make()
