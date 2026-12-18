"""Blender character workshop for Valedorn.

The coordinates in the contour drawings use the game's right-handed Y-up
frame. The editable Blender mesh, UV seams, normals, bones and groups are
the source for the packed real-time mesh, using X, -Z, Y in Blender.
"""
import bpy, mathutils, struct, math, random, sys, gzip, json
from pathlib import Path
from math import sin, cos, pi, sqrt, atan2, exp
from mathutils import Vector as V, Matrix
ROOT=Path(__file__).resolve().parents[1]
MODELS=ROOT/'public/models'
HERE=ROOT/'blender'
TAU=pi*2
IRON,LEATHER,LINEN,MAIL=9,10,11,12
MATTE,GOLD,GLASS=16,18,19
SKIN,HORN,HAIR,BLACK,ENAMEL,STEEL,PEARL=25,26,27,28,29,30,31
CREST,FLAG,TRIM,MANE,FUR,RUG,BRAID=44,45,49,50,51,53,55
def C(n):
    return tuple((n>>i)&255 for i in (16,8,0))
def tint(c,v):
    return sum(int(max(0,min(255,x*v)))<<k for k,x in zip((16,8,0),C(c)))
def clamp(x,a=0,b=1):return max(a,min(b,x))
def lerp(a,b,t):return a+(b-a)*t
def map3(p):
    return p[0],-p[2],p[1]
def unmap(p):
    return p[0],p[2],-p[1]
def arc(start,end,n):return [lerp(start,end,i/n) for i in range(n+1)]
def spline(points,per=4):
    p=list(map(V,points))
    out=[]
    for i in range(len(p)-1):
        a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(i+2,len(p)-1)]
        for j in range(per):
            t=j/per
            out.append((2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t*t*t)*.5)
    out.append(p[-1])
    return out
def spin(v,a,axis='Y'):
    return Matrix.Rotation(a,3,axis)@V(v)
def ease(t):
    t=clamp(t)
    return t*t*(3-2*t)
def angleAxis(rot):
    if rot is None:return Matrix.Identity(3)
    if isinstance(rot,Matrix):return rot
    return mathutils.Euler(rot,'XYZ').to_matrix()
def sample(seq,v,i):
    return seq(v,i) if callable(seq) else seq

def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    bpy.context.scene.render.engine='BLENDER_EEVEE'
    bpy.context.preferences.filepaths.save_version=0

class Figure:
    def __init__(self,name,detail=True):
        self.name=name;self.detail=detail
        self.joints=[];self.ids={}
        self.parts=[];self.mats={};self.part='Body'
        self.reset()
    def reset(self):
        self.verts=[];self.sides=[];self.uv=[];self.shading=[]
        self.info=[];self.mat=[];self.deform=None;self.transform=None
    def joint(self,name,pos,parent=None):
        i=len(self.joints)
        self.ids[name]=i
        self.joints.append([name,self.ids[parent] if parent else -1,list(pos)])
        return i
    def group(self,label):
        if self.verts:self.mesh()
        self.part=label
    def v(self,p,j,ao=1,wind=0):
        if self.transform:p=self.transform(*p)
        if isinstance(j,tuple):a,b,w=j
        else:a=j;b=j;w=0
        if isinstance(a,str):a=self.ids[a]
        if isinstance(b,str):b=self.ids[b]
        self.info.append((a,b,round(clamp(w)*255),round(clamp(ao)*255),round(clamp(wind,-1,1)*127)))
        self.verts.append(map3(p))
        return len(self.verts)-1
    def face(self,ids,uv,mat,c,smooth=True,flip=False):
        self.sides.append(tuple(reversed(ids)) if flip else tuple(ids))
        self.uv.extend(reversed(uv) if flip else uv)
        self.mat.append((mat,c));self.shading.append(smooth)
    def surface(self,p,n,m,mat,c,j,uv=None,closed=False,flip=False,smooth=True,ao=1.,wind=0,caps=False):
        ids=[]
        for k in range(m+1):
            v=k/m
            row=[]
            for i in range(n if closed else n+1):
                u=i/n
                q=p(u,v,i,k)
                vertexJoint=j(u,v,i,k) if callable(j) else j
                occ=ao(u,v,i,k) if callable(ao) else ao
                dr=wind(u,v,i,k) if callable(wind) else wind
                row.append(self.v(q,vertexJoint,occ,dr))
            ids.append(row)
        def tex(i,k):
            return uv(i/n,k/m,i,k) if uv else (i/n,k/m)
        for k in range(m):
            for i in range(n):
                i2=(i+1)%len(ids[k])
                self.face([ids[k][i],ids[k][i2],ids[k+1][i2],ids[k+1][i]],
                    [tex(i,k),tex(i+1,k),tex(i+1,k+1),tex(i,k+1)],mat,c,smooth,flip)
        if caps and closed:
            for row in [0,m]:
                self.face(ids[row],[(.5+.5*sin(i*TAU/n),.5+.5*cos(i*TAU/n)) for i in range(n)],mat,c,False,(row==0)!=flip)
        return ids
    def shell(self,profile,mat,c,j,n=16,phase=0,span=TAU,shape=None,uv=None,**kwargs):
        # Each section is (elevation, half width, half depth, Z centre, X centre).
        def at(u,v,i,k):
            ring=profile[k]
            y,rx,rz=ring[:3];z=ring[3] if len(ring)>3 else 0;x=ring[4] if len(ring)>4 else 0
            a=phase+span*u
            p=V((x+rx*sin(a),y,z+rz*cos(a)))
            return shape(a,k,p) if shape else p
        return self.surface(at,n,len(profile)-1,mat,c,j,uv,closed=abs(span-TAU)<.00001,**kwargs)
    def ball(self,p,r,mat,c,j,n=12,m=8,rot=None,shape=None,**kwargs):
        a=angleAxis(rot)
        q=V(p)
        def generate(u,v,i,k):
            beta=(v-.5)*(pi-.0005);phi=u*TAU
            point=V((r[0]*sin(phi)*cos(beta),r[1]*sin(beta),r[2]*cos(phi)*cos(beta)))
            if shape:point=shape(point,u,v)
            return a@point+q
        self.surface(generate,n,m,mat,c,j,closed=True,**kwargs)
    def tube(self,pts,r,mat,c,j,n=7,closed=False,ref=(1,0,0),oval=1,**kwargs):
        pts=[V(p) for p in pts]
        if closed:pts=pts+[pts[0]]
        radial=[]
        for i,p in enumerate(pts):
            prev=pts[i-1 if i else (-2 if closed else 0)]
            after=pts[(i+1) if i+1<len(pts) else (1 if closed else i)]
            tangent=(after-prev).normalized()
            axis=V(ref)
            if abs(axis.dot(tangent))>.95:axis=V((0,1,0)) if abs(tangent.y)<.93 else V((0,0,1))
            x=(axis-axis.dot(tangent)*tangent).normalized()
            z=x.cross(tangent)
            size=r[i] if isinstance(r,(tuple,list)) else r
            radial.append((x*size,z*(size*oval)))
        def profile(u,v,i,k):
            x,z=radial[k]
            return pts[k]+sin(TAU*u)*x+cos(TAU*u)*z
        self.surface(profile,n,len(pts)-1,mat,c,j,closed=True,**kwargs)
    def cord(self,points,r,mat,c,j,n=6,per=3,**kwargs):
        self.tube(spline(points,per),r,mat,c,j,n,**kwargs)
    def ring(self,p,rx,rz,r,mat,c,j,n=24,segments=6,rot=None,**kwargs):
        a=angleAxis(rot);q=V(p)
        self.tube([q+a@V((rx*sin(i*TAU/n),0,rz*cos(i*TAU/n))) for i in range(n)],r,mat,c,j,segments,True,ref=a@V((0,1,0)),**kwargs)
    def box(self,p,size,mat,c,j,rot=None,bevel=.0,ao=1.):
        dim=V(size)*.5
        a=angleAxis(rot);q=V(p)
        for axis in range(3):
            for sign in [-1,1]:
                u=(axis+1)%3;v=(axis+2)%3
                def gen(s,t,i,k):
                    x=V((0,0,0))
                    x[axis]=dim[axis]*sign
                    x[u]=(s*2-1)*dim[u];x[v]=(t*2-1)*dim[v]
                    if bevel:
                        core=V([clamp(e,-max(.0001,dim[l]-bevel),max(.0001,dim[l]-bevel)) for l,e in enumerate(x)])
                        x=core+(x-core).normalized()*bevel
                    return q+a@x
                b=3 if bevel else 1
                self.surface(gen,b,b,mat,c,j,flip=sign<0,smooth=False,ao=ao)
    def strip(self,pts,side,mat,c,j,**kwargs):
        def at(u,v,i,k):
            span=side(k) if callable(side) else side
            return V(pts[k])+V(span)*(u-.5)
        self.surface(at,1,len(pts)-1,mat,c,j,**kwargs)
    def mesh(self):
        mesh=bpy.data.meshes.new(self.part)
        mesh.from_pydata(self.verts,[],self.sides,shade_flat=False)
        mesh.update()
        obj=bpy.data.objects.new(self.part,mesh)
        bpy.context.collection.objects.link(obj)
        slots={};materials=[]
        for mat,c in self.mat:
            key=(mat,c)
            if key not in slots:
                if key not in self.mats:
                    material=bpy.data.materials.new(f'Surface {mat} · {c:06x}')
                    material.diffuse_color=[(v/255)**2.2 for v in C(c)]+[1.]
                    material.metallic=1. if mat in [9,12,18,28,30] else 0.
                    material.roughness=.28 if material.metallic else .72
                    material['surface']=mat
                    self.mats[key]=material
                slots[key]=len(slots);mesh.materials.append(self.mats[key])
            materials.append(slots[key])
        mesh.polygons.foreach_set('material_index',materials)
        mesh.polygons.foreach_set('use_smooth',self.shading)
        tex=mesh.uv_layers.new(name='UVMap')
        tex.uv.foreach_set('vector',[f for xy in self.uv for f in (xy[0],1-xy[1])])
        for name,index in [('Cavity',3),('Drape',4)]:
            attr=mesh.attributes.new(name,'FLOAT','POINT')
            attr.data.foreach_set('value',[v[index]/(255 if index==3 else 127) for v in self.info])
        groups={}
        for i,(a,b,w,ao,dr,*extra) in enumerate(self.info):
            for bone,value in [(a,255-w),(b,w)]:
                if value:groups.setdefault((bone,value),[]).append(i)
        touched={a for a,w in groups}
        joints={a:obj.vertex_groups.new(name=self.joints[a][0]) for a in touched}
        for (a,w),idx in groups.items():joints[a].add(idx,w/255,'REPLACE')
        self.parts.append((obj,self.mat,self.info))
        self.reset()
    def sculpt(self,label,names,size,smooth_steps,ratio,attr,mat,c):
        """Unify overlapping anatomical masses with Blender's VDB remesher.

        Reproject the colour, UVs and joint influences analytically in bind pose
        so the resulting skin has continuous normals through articulations.
        """
        self.group(label)
        keep=[];mass=[];faces=[]
        for obj,material,info in self.parts:
            if obj.name.split('.')[0] not in names:
                keep.append((obj,material,info))
                continue
            offset=len(mass)
            mass.extend(tuple(v.co) for v in obj.data.vertices)
            faces.extend(tuple(i+offset for i in p.vertices) for p in obj.data.polygons)
            bpy.data.objects.remove(obj,do_unlink=True)
        self.parts=keep
        temp=bpy.data.meshes.new('Volumes')
        temp.from_pydata(mass,[],faces)
        temp.update()
        obj=bpy.data.objects.new('Volumes',temp)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.objects.active=obj;obj.select_set(True)
        temp.remesh_voxel_size=size
        temp.use_remesh_fix_poles=True
        temp.use_remesh_preserve_volume=True
        bpy.ops.object.voxel_remesh()
        relax=obj.modifiers.new('Skin relax','SMOOTH')
        relax.factor=.67;relax.iterations=smooth_steps
        bpy.ops.object.modifier_apply(modifier=relax.name)
        dec=obj.modifiers.new('Contours','DECIMATE')
        dec.ratio=ratio;dec.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=dec.name)
        uvs=[]
        for v in obj.data.vertices:
            p=unmap(v.co)
            j,ao,col,uv=attr(*p)
            ix=self.v(p,j,ao)
            self.info[ix]+= (col,)
            uvs.append(uv)
        for p in obj.data.polygons:
            self.face(p.vertices,[uvs[i] for i in p.vertices],mat,c)
        bpy.data.objects.remove(obj,do_unlink=True)
        self.mesh()
    def armature(self):
        arm=bpy.data.armatures.new(self.name)
        obj=bpy.data.objects.new(self.name,arm)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.objects.active=obj
        obj.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bones=[]
        for i,(name,parent,pos) in enumerate(self.joints):
            b=arm.edit_bones.new(name)
            b.head=map3(pos)
            child=next((q for _,j,q in self.joints if j==i and (V(q)-V(pos)).length>.02),None)
            b.tail=map3(child) if child else V(b.head)+V((0,0,.096))
            if parent>=0:b.parent=bones[parent]
            bones.append(b)
        bpy.ops.object.mode_set(mode='OBJECT')
        for part,_,_ in self.parts:
            part.parent=obj
            part.modifiers.new('Armour articulation','ARMATURE').object=obj
        obj.select_set(False)
    def write(self,blend=True):
        if self.verts:self.mesh()
        self.armature()
        # Blender owns triangulation, split normals, materials and vertex groups.
        data=bytearray();indices=[];remap={}
        chunks=[]
        for obj,material,info in self.parts:
            mesh=obj.data
            mesh.calc_loop_triangles()
            pos=[unmap(i.co) for i in mesh.vertices]
            normals=mesh.corner_normals
            uv=mesh.uv_layers.active.uv
            loops=mesh.loops
            begin=len(indices)
            for tri in mesh.loop_triangles:
                mat,c=material[tri.polygon_index]
                for li in tri.loops:
                    vi=loops[li].vertex_index
                    a,b,w,ao,wind,*dye=info[vi]
                    nx,ny,nz=[round(clamp(q,-1,1)*127) for q in unmap(normals[li].vector)]
                    tu,tv=uv[li].vector
                    raw=struct.pack('<3f4b2f8B',*pos[vi],nx,ny,nz,wind,tu,1.-tv,*C(dye[0] if dye else c),ao,mat,a,b,w)
                    ix=remap.get(raw)
                    if ix is None:
                        ix=len(remap);remap[raw]=ix;data+=raw
                    indices.append(ix)
            chunks.append([obj.name,begin,len(indices)-begin])
        header=json.dumps(dict(name=self.name,joints=self.joints,parts=chunks,vertices=len(remap),indices=len(indices)),separators=(',',':')).encode()
        header+=b' '*((-len(header))%4)
        buff=struct.pack('<I',len(header))+header+data+struct.pack(f'<{len(indices)}I',*indices)
        (MODELS/f'{self.name}.mesh.gz').write_bytes(gzip.compress(buff,6,mtime=0))
        print(self.name,len(remap),'vertices,',len(indices)//3,'triangles,',len(self.joints),'bones')
        if blend:
            for area in bpy.context.screen.areas if bpy.context.screen else []:
                if area.type=='VIEW_3D':
                    region=area.spaces.active.region_3d
                    region.view_distance=3.2;region.view_location=(0,0,1)
                    area.spaces.active.shading.color_type='MATERIAL'
            bpy.ops.wm.save_as_mainfile(filepath=str(HERE/f'{self.name}.blend'),compress=True,check_existing=False)
