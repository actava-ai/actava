import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3,Sphere,Frustum,Box3,Ray,WebGPUCoordinateSystem} from 'three'
import {V,TAU,random} from '../src/math.js'
import {OcclusionGrid} from '../src/renderer/occlusion.js'
import {probeMatrix} from '../src/renderer/reflections.js'

function setup(boxes,eye=V(),side=4,bottom=-Infinity){
  const c=new OcclusionGrid()
  for(const box of boxes)c.box(...box)
  const m=probeMatrix(new Matrix4(),eye,side)
  const f=new Frustum().setFromProjectionMatrix(m,WebGPUCoordinateSystem,true)
  c.prepare(m,f,eye,bottom)
  return {c,m,f}
}
const ball=(x,y,z,r=.2)=>new Sphere(V(x,y,z),r)

test('the depth mask begins behind the far face and leaves the entire portal open',()=>{
  const gate=[[-7,-6,10,8,14,4],[7,-6,10,8,14,4],[0,3,10,6.9,5,4]]
  const {c}=setup(gate)
  assert.ok(c.written>0)
  for(const s of [-1,1]){
    assert.ok(c.hidden(ball(s*9,0,18)))
    assert.equal(c.hidden(ball(s*3.4,0,6)),false)
    assert.equal(c.hidden(ball(s*6,0,10)),false)
    assert.equal(c.hidden(ball(s*5.1,0,18,1.71)),false)
  }
  assert.ok(c.hidden(ball(0,8,17)))
  for(let z=9;z<51;z++)assert.equal(c.hidden(ball(0,.1,z)),false)
  const {c:mirror}=setup(gate,V(),4,.15)
  assert.equal(mirror.hidden(ball(-9,-1,18)),false)
  assert.ok(mirror.hidden(ball(-9,2,18)))
})

test('camera cuts across a near corner do not leave stale depth values',()=>{
  const c=new OcclusionGrid()
  c.box(0,-2,0,4,4,5,.452)
  const pos=V(0,0,-5)
  for(const z of [-9,-4,-2.1,.3,.8,4,6,9]){
    pos.z=z
    const m=probeMatrix(new Matrix4(),pos,4)
    const f=new Frustum().setFromProjectionMatrix(m,WebGPUCoordinateSystem,true)
    c.prepare(m,f,pos)
    assert.equal(c.hidden(ball(0,0,12,.123)),z<=-4)
  }
})

test('all hidden samples intersect solid geometry before reaching the object',()=>{
  const r=random(15816),dir=V(),o=V(),p=V(),hit=V(),ray=new Ray()
  let hidden=0,tested=0
  const rotate=(q,theta)=>q.applyAxisAngle(new Vector3(0,1,0),theta)
  for(let run=0;run<120;run++){
    const x=r(-3,3),y=r(-7,-.1),z=r(1.2,17.1),w=r(3,13),h=r(3,12),d=r(.74,4.6),a=r(-1.6,1.6)
    const eye=V(r(-.5,.5),r(-.5,.5),r(-1,1))
    const floor=run%4===0?.31:-99
    const {c,m}=setup([[x,y,z,w,h,d,a]],eye,4,floor)
    if(!c.written)continue
    const center=V(x,0,z)
    rotate(o.copy(eye).sub(center),-a)
    const box=new Box3(V(-w*.5,Math.max(y,floor),-d*.5),V(w*.5,y+h,d*.5))
    for(let j=0;j<280;j++){
      const depth=r(.31,63)
      const b=ball(depth*r(-1,1),depth*r(-1,1),depth,r(.1,2.51))
      if(!c.hidden(b))continue
      hidden++
      for(let k=0;k<9;k++){
        const t=TAU*r(),u=r(-1,1),v=Math.sqrt(1.-u*u)
        p.set(Math.cos(t)*v,u,Math.sin(t)*v).multiplyScalar(k?b.radius:0).add(b.center)
        const clip=p.clone().applyMatrix4(m)
        if(Math.abs(clip.x)>1||Math.abs(clip.y)>1)continue
        const len=p.distanceTo(eye)
        rotate(dir.copy(p).sub(eye).normalize(),-a)
        ray.set(o,dir)
        assert.ok(ray.intersectBox(box,hit)&&hit.distanceTo(o)<len,'visible point suppressed in case '+run)
        tested++
      }
    }
  }
  assert.ok(hidden>1200&&tested>9600)
})
