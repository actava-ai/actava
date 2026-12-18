"""Small half-timbered rooms for the cottage and guildhall windows.
Bake a 180 degree hemispherical light field from each sill in Cycles.
The game intersects a room-sized box in the window's reference frame and
reprojects into the appropriate bake. Camera looks along +Y, Blender Z is up.
"""
import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector, Matrix
from math import pi, sin, cos

BASE=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=36
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
scene.cycles.diffuse_bounces=3
scene.cycles.glossy_bounces=2
scene.cycles.adaptive_threshold=.052
scene.render.resolution_x=scene.render.resolution_y=512
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=.48
scene.render.film_transparent=False
V=Vector
def linear(x):
    return tuple((((x>>i)&255)/255.)**2.2 for i in (16,8,0))

def material(name,dye,rough=.72,metal=0,emit=0,grain=None):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*linear(dye),1.)
    if not m.node_tree:m.use_nodes=True
    tree=m.node_tree
    shader=tree.nodes.get('Principled BSDF')
    for key,val in [('Base Color',m.diffuse_color),('Roughness',rough),('Metallic',metal)]:
        shader.inputs[key].default_value=val
    if emit:
        shader.inputs['Emission Color'].default_value=m.diffuse_color
        shader.inputs['Emission Strength'].default_value=emit
    if grain:
        scale=tree.nodes.new('ShaderNodeVectorMath')
        coords=tree.nodes.new('ShaderNodeTexCoord')
        tree.links.new(coords.outputs['Object'],scale.inputs[0])
        scale.operation='MULTIPLY'
        scale.inputs[1].default_value=grain
        noise=tree.nodes.new('ShaderNodeTexNoise')
        tree.links.new(scale.outputs[0],noise.inputs['Vector'])
        noise.inputs['Scale'].default_value=2.77
        noise.inputs['Detail'].default_value=5.0
        noise.inputs['Roughness'].default_value=.674
        ramp=tree.nodes.new('ShaderNodeValToRGB')
        for e,t,v in zip(ramp.color_ramp.elements,[.29,.729],[.48,1.49]):
            e.position=t
            e.color=tuple(a*v for a in linear(dye))+(1.,)
        tree.links.new(noise.outputs['Fac'],ramp.inputs[0])
        tree.links.new(ramp.outputs[0],shader.inputs['Base Color'])
        bump=tree.nodes.new('ShaderNodeBump')
        bump.inputs['Distance'].default_value=.009
        bump.inputs['Strength'].default_value=.43
        tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs[0],shader.inputs['Normal'])
    return m

wood=material('Fumed oak',0x704124,grain=(.33,3,4.3))
dark=material('Waxed walnut',0x482919,grain=(4.1,2,.44))
fir=material('Alder',0xad7448,grain=(.7,3,2.6))
wall=material('Chalk and hemp',0xd7c59f,grain=(2.3,2.1,2.6))
stone=material('Hearthstone',0x97816b,grain=(3.,3.6,5.3))
soot=material('Soot',0x251915)
iron=material('Wrought iron',0x36302f,.53,.68)
brass=material('Beaten brass',0xd7954a,.266,.79)
fire=material('Firing',0xff9b37,.44,0,9.71)
light=material('Candle flame',0xffcd7c,.7,0,27)
wax=material('Tallow',0xffe6a4)
pots=[material('Slip '+str(i),c,.24) for i,c in enumerate([0x6f3b21,0xd9c390,0xc58249,0x284c46,0x33202b,0x595a32])]
cloth=[material('Cloth '+str(i),c,.91,grain=(4.,6.,7.)) for i,c in enumerate([0x8f2526,0x1f3f4d,0xdcc5a5,0x7c8854,0x5f3629,0x37202c,0xbedaac])]
green=material('Rushes',0x527533)
fruit=material('Apples',0xc32f16,.43)

class Room:
    def __init__(self,i,label):
        self.name=label
        self.col=bpy.data.collections.new(self.name)
        scene.collection.children.link(self.col)
        self.origin=V((i*5.,0,0))
        self.verts=[]
        self.faces=[]
        self.mats=[]
        self.slots={}
        self.r=random.Random(4091+763*i)
        eye=bpy.data.cameras.new(label)
        eye.type='PANO'
        eye.panorama_type='FISHEYE_EQUIDISTANT'
        eye.fisheye_fov=pi
        eye.clip_start=.025
        obj=bpy.data.objects.new(label,eye)
        obj.location=self.origin+V((0,0,1.544))
        obj.rotation_euler.x=.5*pi
        self.col.objects.link(obj)
        self.camera=obj

    def add(self,points,faces,mat):
        k=self.slots.setdefault(mat,len(self.slots))
        offset=len(self.verts)
        self.verts.extend(points)
        self.faces.extend([tuple(offset+i for i in f) for f in faces])
        self.mats.extend([k]*len(faces))

    def box(self,x,y,z,w,d,h,mat,yaw=0,rot=None):
        a=Matrix.Rotation(yaw,3,'Z') if rot is None else rot
        points=[V((x,y,z))+a@V((w*((i&1)-.5),d*((i>>1&1)-.5),h*((i>>2)-.5))) for i in range(8)]
        faces=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)]
        self.add(points,faces,mat)
    def stick(self,a,b,w,mat,d=None):
        p=V(a);q=V(b)
        self.box(*((p+q)*.5),w,d or w,(p-q).length,mat,rot=(q-p).to_track_quat('Z','Y').to_matrix())
    def turn(self,x,y,z,contour,mat,n=16,rot=None):
        points=[];faces=[]
        for j,(h,r) in enumerate(contour):
            for i in range(n):
                a=i*2*pi/n
                p=V((r*cos(a),r*sin(a),h))
                points.append(V((x,y,z))+(rot@p if rot else p))
                if j:
                    k=(j-1)*n+i;k1=(j-1)*n+(i+1)%n
                    faces.append((k,k1,k1+n,k+n))
        for side in [0,1]:
            ids=tuple(i+side*(len(contour)-1)*n for i in range(n))
            faces.append(ids if side else tuple(reversed(ids)))
        self.add(points,faces,mat)
    def point(self,x,y,z,tint,power,r):
        source=bpy.data.lights.new('Spill','POINT')
        source.energy=power
        source.color=tint
        source.shadow_soft_size=r
        item=bpy.data.objects.new('Spill',source)
        item.location=self.origin+V((x,y,z))
        self.col.objects.link(item)
    def pottery(self,x,y,z,r,h,wide=False,m=None):
        finish=m or self.r.choice(pots)
        profile=[(0,.57),(.098,.65),(.36,1.),(.62,.96),(.82,.73),(.969,.78),(1.,.83)] if wide else [
            (0,.58),(.05,.69),(.21,.93),(.52,1.),(.673,.719),(.753,.367),(.86,.294),(.953,.297),(.963,.429),(1.,.44)]
        self.turn(x,y,z,[(s*h,k*r) for s,k in profile],finish)
        self.turn(x,y,z+h,[(0.,r*(.69 if wide else .31)),(.002,r*(.68 if wide else .29))],soot)
    def candle(self,x,y,z,t=.17):
        self.turn(x,y,z,[(0,.081),(.014,.075),(.033,.047),(.08,.018),(.16,.016),(.17,.058),(.182,.063)],brass)
        self.turn(x,y,z+.179,[(0,.033),(t,.031)],wax,10)
        self.turn(x,y,z+t+.18,[(0,.008),(.019,.018),(.044,.011),(.078,.001)],light,10)
        self.point(x,y-.018,z+t+.24,(1,.455,.127),18,.041)
    def shell(self):
        self.box(0,1.5,-.092,3.5,3.6,.16,wood)
        self.box(0,1.5,3.07,3.6,3.6,.148,wood)
        self.box(0,3.182,1.5,3.6,.182,3.09,wall)
        self.box(0,-.17,1.5,3.6,.16,3.09,wall)
        for x in [-1.689,1.689]:
            self.box(x,1.514,1.5,.133,3.31,3.09,wall)
            for y in [.19,1.126,2.069,2.998]:
                self.box(x*.929,y,1.51,.156,.167,3.1,dark)
            for h in [.128,1.017,2.664]:
                self.box(x*.927,1.5,h,.118,3.14,.157,wood)
            for y in [.57,1.63,2.46]:
                self.stick((x*.89,y-.403,2.5),(x*.89,y+.409,1.134),.108,wood)
            for y in [.919,2.78]:
                self.stick((x*.943,y,2.04),(x*.452,y,2.965),.116,wood,.174)
        for k in range(19):
            self.box(0,k*.177,.002,3.365,.174,.027,self.r.choice([fir,dark,wood]))
        for j in range(7):
            self.box(0,.128+.479*j,2.918,3.389,.147,.193,wood)
        for x in [-1.469,-.771,.771,1.469]:
            self.box(x,3.049,1.558,.131,.174,3.071,dark)
        for h in [.102,.927,2.681]:
            self.box(0,3.012,h,3.244,.156,.148,wood)
        self.box(0,1.5,2.771,.184,3.15,.218,dark)
        self.point(0,.18,1.693,(.61,.71,.969),47,.537)
    def shelf(self,x,z,w,n=3,books=False):
        y=2.808
        self.box(x,y+.128,z+(n-1)*.231,w,.064,n*.442,wood)
        for s in [-1,1]:self.box(x+s*(w*.5-.03),y,z+(n-1)*.231,.074,.461,n*.442,dark)
        for j in range(n):
            self.box(x,y-.069,z,.132+w,.433,.065,fir)
            count=int(w*(10 if books else 4.19))
            for k in range(count):
                u=x+((k+.53)/count-.5)*(w-.101)
                if books and self.r.random()>.172:
                    h=self.r.uniform(.234,.373)
                    self.box(u,y-.042,z+.033+h*.5,.083,.24,h,self.r.choice(cloth))
                    for t in [.151,.764,.872]:self.box(u,y-.165,z+.033+h*t,.083,.012,.011,brass)
                elif not books:
                    self.pottery(u,y-.099,z+.034,self.r.uniform(.055,.093),self.r.uniform(.14,.368),self.r.random()>.515)
            z+=.457
    def board(self,x,y,z,w,d):
        self.box(x,y,z-.041,w,d,.082,fir)
        self.box(x,y,z-.132,w-.13,d-.126,.116,dark)
        for s in [-1,1]:
            for t in [-1,1]:
                self.turn(x+s*(w*.5-.11),y+t*(d*.5-.095),0,[(0,.05),(.087,.057),(.192,.033),(z-.296,.043),(z-.162,.074),(z-.077,.07)],wood,8)
    def finish(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts,[],self.faces)
        for m in self.slots:mesh.materials.append(m)
        mesh.polygons.foreach_set('material_index',self.mats)
        mesh.update()
        shape=bpy.data.objects.new(self.name,mesh)
        self.col.objects.link(shape)
        shape.location=self.origin
        bevel=shape.modifiers.new('Edge wear','BEVEL')
        bevel.width=.005;bevel.segments=2
        bevel.use_clamp_overlap=False
        bevel.harden_normals=True
        bevel.angle_limit=.745
        bevel.limit_method='ANGLE'
        shape.modifiers.new('Shading','WEIGHTED_NORMAL')
        return self.camera

def hearth(r):
    r.box(0,2.9,1.203,1.479,.422,2.478,soot)
    for j in range(8):
        if j<4:
            for s in [-1,1]:r.box(s*.597,2.492,.145+j*.282,.293,.721,.273,stone)
        else:
            n=j%2+3
            for k in range(n):
                r.box(((k+.5)/n-.5)*1.514,2.531,.145+j*.282,1.514/n-.009,.691,.274,stone)
    for j in range(8):r.box(0,2.626,2.271+j*.104,1.666-j*.112,.912-.05*j,.109,stone)
    r.box(0,2.431,1.399,1.89,.804,.161,wood)
    r.box(0,2.307,.071,1.675,1.127,.114,stone)
    for i in range(11):
        x=.391*sin(i*2.41)
        r.turn(x,2.372+.112*sin(i*4),.124,[(0,.014),(.091,.091),(.189,.048),(.27+.26*sin(i*3.522)**2,.001)],fire)
    for i in range(5):
        r.stick((-.403,2.263+i*.048,.135+i*.06),(.399,2.284+i*.036,.274-i*.035),.098,soot)
    r.point(0,2.139,.521,(1.,.262,.036),223,.23)
    for s in [-1,1]:
        r.candle(.577*s,2.243,1.479,.149+.066*s)
        r.pottery(.323*s,2.203,1.479,.088,.28,True)
        r.shelf(s*1.162,.783,.663)
    r.board(-.69,1.392,.824,1.32,.518)
    r.candle(-.291,1.258,.824,.163)
    r.pottery(-.746,1.349,.824,.102,.346,True)

def apothecary(r):
    r.shelf(.0,.736,2.862,4)
    r.board(0,1.912,1.064,2.29,.614)
    r.candle(-.517,1.683,1.064,.213)
    r.candle(.388,1.801,1.064,.123)
    for i in range(6):
        x=i*.374-.839
        r.pottery(x,2.087,1.064,.111,.33+.163*sin(i*2.231),i%3!=1)
    r.pottery(-.989,1.813,1.064,.138,.391,True,brass)
    for k in range(19):
        x=.926 if k<9 else -.908
        y=1.34
        q=V((x+.216*cos(k*9.93),y+.146*sin(k*7.3),2.76))
        tip=q+V((.178*sin(k*1.24),.167*cos(k*2.34),-.59-.175*cos(k)))
        r.stick(q,tip,.006,wood)
        for i in range(9):
            a=i*1.36+k
            p=tip.lerp(q,i*.06)
            r.stick(p,p+V((.074*cos(a),.076*sin(a),-.163)),.029,green,.052)
    r.point(.563,2.238,1.87,(1,.44,.161),81,.22)

def scholar(r):
    r.shelf(-.757,.55,1.45,5,True)
    r.shelf(.821,.461,1.298,5,True)
    r.board(.127,1.716,.907,2.31,.882)
    for x in [-.7,.96]:
        for j in range(5):r.box(x,1.577,.941+j*.069,.272,.346,.062,r.r.choice(cloth),.421*sin(j))
    r.candle(.384,1.493,.907,.251)
    r.candle(-.411,1.37,.907,.079)
    r.pottery(-.113,1.41,.907,.049,.139)
    r.stick((-.118,1.419,1.026),(-.232,1.365,1.33),.01,wall)
    r.stick((-.173,1.394,1.169),(-.232,1.365,1.33),.038,cloth[2])
    for i in range(6):
        r.box(.021,1.59,.915+i*.004,.252,.316,.002,wax,.583*sin(i))
    r.point(-.31,2.382,2.16,(1,.61,.23),71,.451)
    r.box(-1.523,1.536,1.612,.036,1.109,1.853,cloth[0])
    for y in [1.074,1.959]:r.box(-1.491,y,1.61,.01,.087,1.853,brass)

def weaving(r):
    r.board(.306,2.087,.816,2.332,.661)
    for s in [-1,1]:
        r.box(.326+s*.657,2.12,1.511,.078,.113,1.407,fir)
    r.box(.326,2.11,2.193,1.454,.109,.1,wood)
    for k in range(54):
        x=.326+(k-26.5)*.023
        r.stick((x,2.031,2.185),(x,1.883,.816),.0085,cloth[k//12%2+2])
    for j in range(27):
        z=.839+j*.026
        w=1.26-.087*(j%3)
        r.box(.326,1.863,z,w,.037,.029,cloth[1 if j%8 in (2,3) else 0])
        if j%6==5:r.box(.326,1.827,z,1.28,.014,.023,wax)
    r.shelf(-1.064,.931,.743)
    r.candle(-.746,1.934,.816,.238)
    r.point(.494,2.53,1.606,(1,.518,.204),151,.231)
    for i in range(8):
        x=-.84 if i%2 else .991
        z=1.721+.072*i
        r.stick((x,1.671,z),(x*1.266,1.77,z+.077),.117,r.r.choice(cloth))
    r.board(.485,.891,.594,.91,.44)
    r.pottery(.368,.921,.594,.157,.339,True)
    r.candle(.771,.838,.594,.107)
    r.point(1.221,1.291,2.12,(1,.32,.117),51,.247)

if __name__=='__main__':
    rooms=[]
    for i,build in enumerate([hearth,apothecary,scholar,weaving]):
        room=Room(i,build.__name__.capitalize())
        room.shell()
        build(room)
        rooms.append(room.finish())
    scene.camera=rooms[0]
    bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'blender'/'Chambers.blend'),compress=True)
    for i,cam in enumerate(rooms):
        scene.camera=cam
        scene.render.filepath=str(BASE/'public'/'maps'/('leaf'+str(41+i)+'.png'))
        bpy.ops.render.render(write_still=True)
    # A second pass for a cool sky seen through the one window. Move all
    # candle and fire faces out of view and switch off their point lights.
    for source in bpy.data.lights:
        exterior=source.color.b>.88
        source.energy=254 if exterior else 0
        source.shadow_soft_size=.72 if exterior else source.shadow_soft_size
    for obj in bpy.data.objects:
        if obj.type!='MESH':continue
        for face in obj.data.polygons:
            if obj.data.materials[face.material_index] in [fire,light]:
                for i in face.vertices:obj.data.vertices[i].co.y=-1.
    for i,cam in enumerate(rooms):
        scene.camera=cam
        scene.render.filepath=str(BASE/'public'/'maps'/('leaf'+str(45+i)+'.png'))
        bpy.ops.render.render(write_still=True)
