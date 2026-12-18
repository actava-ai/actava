import {Bone, Group, Skeleton, Sphere, Matrix4, Quaternion, Euler} from 'three'
import { V, binary, pose } from '../math.js'
import { geometry } from '../renderer/mesh.js'

export async function readModel(name){
  const data=await binary('./models/'+name+'.mesh.gz',true)
  return parseModel(name,data)
}
export function parseModel(name,data){
  const len=new DataView(data).getUint32(0,true)
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,len)))
  const start=4+len,end=start+meta.vertices*32
  const geo=geometry(data.slice(start,end),new Uint32Array(data,end,meta.indices),name)
  return {geo,...meta}
}
export class Rig {
  constructor(stage,model,opts={}){
    this.stage=stage
    this.model=model
    this.spatial=new Group()
    this.spatial.name=model.name
    this.bones=[]
    this.by={}
    this.base={}
    for(const [name,parent,point] of model.joints){
      const bone=new Bone()
      bone.name=name
      const pos=V(...point)
      if(parent>=0)pos.sub(V(...model.joints[parent][2]))
      ;(parent<0?this.spatial:this.bones[parent]).add(bone)
      bone.position.copy(pos)
      this.bones.push(bone)
      this.by[name]=bone
      this.base[name]=pos
    }
    this.spatial.updateMatrixWorld(true)
    this.skeleton=new Skeleton(this.bones)
    this.item=stage.place(model.geo,new Matrix4(),0xffffff,{cut:true,shadow:1,...opts})
    this.item.skin=stage.rig(model.joints.length,this.item)
    this.radius=Math.max(1.63,model.geo.boundingSphere.radius*1.56)
  }
  reset(){
    for(const b of this.bones){
      b.position.copy(this.base[b.name])
      b.quaternion.identity()
    }
  }
  rotate(name,x=0,y=0,z=0,order='YXZ'){
    this.by[name].rotation.set(x,y,z,order)
  }
  translate(name,x,y,z){
    const b=this.by[name],v=this.base[name]
    b.position.set(v.x+x,v.y+y,v.z+z)
  }
  sync(){
    this.spatial.updateMatrixWorld(true)
    this.skeleton.update()
    this.stage.bones.set(this.skeleton.boneMatrices,this.item.skin*16)
  }
  update(x,y,z,yaw,scale=1,pitch=0,roll=0){
    this.sync()
    this.item.world.makeRotationFromEuler(new Euler(pitch,yaw,roll,'YXZ')).scale(V(scale,scale,scale)).setPosition(x,y,z)
    this.item.sphere.center.set(x,y+scale,z)
    this.item.sphere.radius=this.radius*scale
  }
  point(joint,target=V(),offset=null) {
    if(offset)target.copy(offset)
    else target.set(0,0,0)
    return target.applyMatrix4(this.by[joint].matrixWorld).applyMatrix4(this.item.world)
  }
  dispose(){
    this.item.visible=false
    this.skeleton.dispose()
  }
}
