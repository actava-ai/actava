import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Matrix4} from 'three'
import {V} from '../src/math.js'
import {faces,probeMatrix} from '../src/renderer/reflections.js'
test('the six reflection faces agree at their edges and use reversed depth',()=>{
  const center=V(7,2.4,-13)
  const directions=new Map()
  for(const [i,face] of faces.entries()){
    const m=probeMatrix(new Matrix4(),center,i)
    const [right,up,forward]=face.map(q=>V(...q))
    for(const u of [-1,0,1])for(const v of [-1,0,1]){
      const ray=forward.clone().addScaledVector(right,u).addScaledVector(up,v)
      const p=ray.clone().add(center).applyMatrix4(m)
      const q=ray.clone().multiplyScalar(100).add(center).applyMatrix4(m)
      assert.ok(Math.hypot(p.x-u,p.y-v)<1e-6)
      assert.ok(p.z<1&&p.z>q.z&&q.z>0)
      const id=ray.toArray().join(',')
      directions.set(id,(directions.get(id)||0)+1)
    }
  }
  const totals=[...directions.values()]
  assert.equal(totals.filter(n=>n===2).length,12)
  assert.equal(totals.filter(n=>n===3).length,8)
})
test('precipitation and sky exposure distinguish the arch, cloth roofs and open streets',()=>{
  const volume=key=>gunzipSync(readFileSync(new URL('../public/land/'+key+'.gz',import.meta.url)))
  const r=volume('roofs'),i=volume('irradiance')
  assert.equal(r.length,4096*4096*2)
  assert.equal(i.length,256*224*64*4)
  const height=(x,z)=>r.readUInt16LE((Math.floor(x*4+2048)+4096*Math.floor(z*4+2048))*2)/64-64
  const sky=(x,z,y)=>i[(Math.floor(x/.75+128)+256*(Math.floor(z/.75+156)+224*Math.floor((y-2)/.75)))*4]/255
  assert.ok(height(0,31)>19)
  assert.ok(height(7,6)>9.4)
  assert.ok(height(-4.1,5.6)<7.24)
  const captain=sky(-4.1,5.6,8.14)
  assert.ok(captain>.55&&captain>sky(0,31,8.14)+.17)
  assert.ok(sky(7,6,8.14)<.33)
  assert.ok(height(-2.34,-20)>19&&height(-2.34,-12)<7.24)
  assert.ok(sky(-2.34,-20,8.14)<.09)
})

test('light lists bound animated shadows to nearby casters and preserve the baked layers', async()=>{
  const {packCasters,pointBuffer,limit,capacity}=await import('../src/renderer/casters.js')
  const {actors}=await import('./actors.mjs')
  const {hero,p,pose}=actors()
  pose()
  const near=[{m:p,d:5.2,rig:hero}]
  const data=pointBuffer(),light={range:5,power:4,position:V(0,2,2)}
  data[7]=34
  packCasters(data,0,light,near,true)
  assert.equal(data[limit*8+1],3)
  assert.equal(data[7],34)
  assert.ok(data.every(Number.isFinite))
  packCasters(data,limit-1,light,Array.from({length:27},()=>near[0]),true)
  assert.equal(data[limit*8+4*(limit-1)+1],capacity)
  light.position.set(10,0,0)
  packCasters(data,0,light,near,true)
  assert.equal(data[limit*8+1],0)
})

test('mixed detail levels share a contiguous transform stream without dropping or swapping actors',async()=>{
  const {Stage,MeshData}=await import('../src/renderer/mesh.js')
  const {people}=await import('../src/game/crowd.js')
  const {model}=await import('./actors.mjs')
  for(const name of people){
    const close=model(name),street=model(name+'Street'),far=model(name+'Far')
    assert.deepEqual(street.joints,close.joints,name+' street pivot mismatch')
    assert.deepEqual(far.joints,close.joints,name+' distant pivot mismatch')
    assert.ok(street.indices<close.indices&&street.indices>far.indices,name+' triangle count')
  }
  const triangle=name=>{
    const data=new MeshData(name)
    for(const p of [[0,0,0],[.01,0,0],[0,.01,0]])data.v(p,[0,0,-1],[0,0],1)
    data.tri(0,1,2)
    return data.build()
  }
  const stage=new Stage(),geo=triangle('detailed'),middle=triangle('street'),far=triangle('far')
  for(const [i,z] of [51,3,14,22,44,8,41,9,15,5,6].entries()){
    const a=stage.place(geo,new Matrix4().makeTranslation(0,0,z),0xffffff,{middle,far,close:8.39,lod:31})
    a.skin=i+1
    a.visible=z!==44
    a.fade=z===14?.4:z===5?1:0
  }
  stage.place(triangle('last'),new Matrix4().makeTranslation(0,0,13))
  const out=new Float32Array(32*16).fill(-1),seen=[]
  const matrix=probeMatrix(new Matrix4(),V(0,0,0),4)
  const end=stage.collect(matrix,-1,out,3,(part,batch,n,start)=>{
    seen.push([part.name,start,n])
  })
  assert.deepEqual(seen,[['detailed',3,3],['far',6,2],['street',8,4],['last',12,1]])
  assert.equal(end,13)
  const rows=Array.from({length:end-3},(_,i)=>out.subarray((i+3)*16,(i+4)*16))
  assert.deepEqual(rows.map(row=>row[14]),[3,8,6,41,51,14,22,9,15,13])
  assert.deepEqual(rows.map(row=>Math.floor(row[15])),[2,6,11,7,1,3,4,8,9,0])
  assert.ok(Math.abs(rows[5][15]-(3+.4*.498))<.00001)
  assert.ok(out.subarray(0,48).every(v=>v===-1))
})

test('speech poses follow the line, pause for consonants and settle after the last word',async()=>{
  const {phrasing,delivery}=await import('../src/actors/diction.js')
  const {model}=await import('./actors.mjs')
  const {Rig}=await import('../src/actors/rig.js')
  const {Stage}=await import('../src/renderer/mesh.js')
  const {actor}=await import('../src/game/motor.js')
  const {animatePerson}=await import('../src/actors/motion.js')
  const stage=new Stage(),rig=new Rig(stage,model('Ysra'))
  const m=actor({floor:()=>0},'villager',0,0,0,{captain:true,seed:3})
  const track=phrasing('Bring back the bell. The farms are waiting.')
  assert.equal(track.breaths.length,2)
  assert.ok(track.beats.length>=2)
  assert.equal(delivery(track,track.sounds[0].t).jaw,0)
  assert.ok(delivery(track,track.breaths[0]).jaw<.01)
  assert.ok(delivery(track,track.end+1).active===0)
  let most=0
  for(let t=0;t<track.end+1;t+=1/60){
    const line=delivery(track,t)
    assert.ok(Object.values(line).every(Number.isFinite))
    m.speech=line.active;m.line=line
    animatePerson(rig,m,t)
    const rotation=Math.abs(rig.by.jaw.rotation.x)
    most=Math.max(most,rotation)
    assert.ok(rotation<.101)
    assert.ok(rig.skeleton.boneMatrices.every(Number.isFinite))
  }
  assert.ok(most>.06)
  assert.equal(Math.abs(rig.by.jaw.rotation.x),0)
})

test('tree meshes share one pivot and complementary coverage through three detail transitions',async()=>{
  const {Stage,MeshData}=await import('../src/renderer/mesh.js')
  const model=name=>{
    const g=new MeshData(name)
    for(const p of [[0,3,0],[.5,4,0],[0,9,.03]])g.v(p,[0,1,0],[0,0],1)
    g.tri(0,1,2)
    return g.build()
  }
  const stage=new Stage(),near=model('limbs'),middle=model('branches'),far=model('crown'),card=model('distant')
  const matrix=probeMatrix(new Matrix4(),V(0,0,0),4).scale(V(.5,.5,.5))
  const out=new Float32Array(64)
  const move=new Matrix4().makeTranslation(0,-5.9,4)
  const tree=stage.place(near,move,0xffffff,{middle,far,close:17,range:121,lod:39,tree:true})
  const distant=stage.place(card,move,0xffffff,{near:111,range:1000,tree:true})
  const at=z=>{
    move.elements[14]=z
    tree.sphere.center.z=distant.sphere.center.z=z
    const list={}
    const count=stage.collect(matrix,-1,out,0,(part,batch,n,start)=>{
      assert.equal(n,1)
      list[part.name]=1-Math.abs(out[start*16+15])/.498
    })
    assert.ok(count>0&&count<3)
    const total=Object.values(list).reduce((a,b)=>a+b,0)
    assert.ok(Math.abs(total-1)<.00001,'combined coverage at '+z+'m: '+total)
    return list
  }
  assert.deepEqual(at(4),{limbs:1})
  assert.deepEqual(at(28),{branches:1})
  assert.deepEqual(at(65),{crown:1})
  assert.deepEqual(at(167),{distant:1})
  for(const z of [17,39,116])for(const w of Object.values(at(z)))assert.ok(Math.abs(w-.5)<.00001)
  for(let z=4;z<152;z+=.23)at(z)
})


test('the wave guard band contains the wet surface and maps to the cropped reflection frustum',async()=>{
  const {RiverView}=await import('../src/renderer/river-view.js')
  const {PerspectiveCamera,WebGPUCoordinateSystem}=await import('three')
  const cam=new PerspectiveCamera(55,16/9,.1,5000)
  cam.coordinateSystem=WebGPUCoordinateSystem
  cam.updateProjectionMatrix()
  const guard=new RiverView(),width=960,height=540
  const water=[{center:V(-12,0,-20)},{center:V(14,0,-23)}]
  for(const storm of [0,.54,1]){
    for(const y of [1.3,7,27]){
      cam.position.set(0,y,75)
      cam.lookAt(0,6,-20)
      cam.updateMatrixWorld()
      const view=new Matrix4().makeScale(.814,.814,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(new Matrix4().makeScale(1,-1,1))
      guard.capture(view,water,cam.projectionMatrix,storm,width,height)
      const [x0,y0,w,h]=guard.rect
      assert.ok(x0>=0&&y0>=0&&x0+w<=width&&y0+h<=height)
      if(storm===0)assert.ok(h<height*.7)
      for(const tile of water)for(const x of [-4.5,4.5])for(const z of [-4.5,4.5]){
        const p=tile.center.clone().add(V(x,0,z))
        const full=p.clone().applyMatrix4(view),crop=p.clone().applyMatrix4(guard.frustum)
        const a=(1+full.x)*width/2,b=(1-full.y)*height/2
        assert.ok(a>=x0&&a<=x0+w&&b>=y0&&b<=y0+h)
        assert.ok(Math.abs((1+crop.x)*w*.5+x0-a)<1e-5)
        assert.ok(Math.abs((1-crop.y)*h*.5+y0-b)<1e-5)
      }
    }
  }
})

test('every ray bundle converges on the focal plane and preserves a stationary base camera',async()=>{
  const {PerspectiveCamera}=await import('three')
  const {castLens,lensProjection,lensToFov,fovToLens}=await import('../src/renderer/lens.js')
  const mm=83,fov=lensToFov(mm)
  assert.ok(Math.abs(fovToLens(fov)-mm)<1e-10)
  const shot={index:0,mm,aperture:1.4,focus:2.613}
  const base=new PerspectiveCamera(fov,16/9,.08,6600),lens=base.clone()
  base.position.set(47,31,129);base.rotation.set(.214,.87,-.13,'YXZ')
  base.updateMatrixWorld()
  const point=V(.27,-.17,-shot.focus).applyMatrix4(base.matrixWorld)
  const back=V(.27,-.17,-314).applyMatrix4(base.matrixWorld)
  const goal=point.clone().project(base)
  const original=base.position.clone(),far=back.clone().project(base)
  let spread=0
  for(let i=1;i<=96;i++){
    shot.index=i
    castLens(lens,base,shot)
    assert.ok(lens.position.distanceTo(base.position)<mm/(2000*shot.aperture))
    lens.updateMatrixWorld();lens.updateProjectionMatrix()
    lensProjection(lens.projectionMatrix,1920,1080,shot)
    const undo=V(shot.jx/960,shot.jy/540,0)
    const at=point.clone().project(lens).add(undo)
    assert.ok(at.distanceTo(goal)<1e-9)
    spread=Math.max(spread,back.clone().project(lens).add(undo).distanceTo(far))
  }
  assert.ok(spread>.05)
  assert.ok(base.position.equals(original))
})
test('photo autofocus takes the median reverse depth over a 5 × 5 HDR window',async()=>{
  const {focusDistance}=await import('../src/renderer/lens.js')
  const samples=new Uint16Array(5*128)
  assert.equal(focusDistance(samples,.08,6600),6600)
  for(let i=0;i<13;i++)samples[Math.floor(i/5)*128+i%5*4+3]=0x2400
  assert.ok(Math.abs(focusDistance(samples,.08,6600)-5.1161)<.003)
})

test('an occupied house supplies identical panes at both detail levels and bounded local light lists',async()=>{
  const {windowGrid}=await import('../src/renderer/windows.js')
  const {M}=await import('../src/world/builder.js')
  const {Stage}=await import('../src/renderer/mesh.js')
  const {makeHomes}=await import('../src/world/houses.js')
  const {World}=await import('../src/world/space.js')
  const stage=new Stage()
  const world=new World(stage,{floor:()=>7})
  const create=makeHomes(world)
  for(let i=0;i<17;i++)create(i*9.3-52,-7.2,i*90,8,8,1,i)
  function panels(geometry){
    const arr=geometry.attributes.position.data.array
    const u=new Uint8Array(arr.buffer,arr.byteOffset)
    const found=[]
    for(let i=0;i<arr.length;i+=8){
      const b=i*4
      if(u[b+28]===M.casement)found.push([arr[i],arr[i+1],arr[i+2],...u.slice(b+24,b+27)])
    }
    return found
  }
  for(const b of stage.batches){
    assert.ok(b.geo.userData.windows.length>2)
    assert.deepEqual(panels(b.geo),panels(b.far),b.geo.name)
  }
  const data=windowGrid(stage)
  const [x,y,z,s,w,h,d]=data
  const refs=new Set()
  for(const k of data.slice(8,8+w*h*d)){
    if(!k)continue
    assert.ok(data[4*k]<=32)
    for(let j=1;j<=data[4*k];j++)refs.add(data[4*k+j])
  }
  assert.equal(refs.size,stage.batches.reduce((n,b)=>n+b.geo.userData.windows.length,0))
  for(const index of refs){
    const [a,b,c,rx,nx,nz,ry]=data.slice(index*4,index*4+7)
    assert.ok(rx>.2&&ry>.2)
    assert.ok(Math.abs(Math.hypot(nx,nz)-1)<1e-5)
    const cx=Math.floor(a*s)-x,cy=Math.floor(b*s)-y,cz=Math.floor(c*s)-z
    const k=data[8+cx+w*(cz+d*cy)]*4
    assert.ok(k>0&&data.slice(k+1,k+1+data[k]).includes(index))
  }
})

test('overlapping human detail levels use complementary masks and retain every bone address',async()=>{
  const {Stage,MeshData}=await import('../src/renderer/mesh.js')
  const part=name=>{
    const data=new MeshData(name)
    for(const p of [[0,0,0],[0,1,0],[1,0,0]])data.v(p,[0,0,1],[0,0],25)
    data.tri(0,1,2)
    return data.build()
  }
  const stage=new Stage(),body=part('close'),middle=part('street'),far=part('far')
  const item=stage.place(body,new Matrix4(),0xffffff,{people:true,close:7.96,lod:31,middle,far})
  const view=probeMatrix(new Matrix4(),V(0,0,0),4)
  const packed=new Float32Array(64)
  for(const skin of [1,4374,8119])for(const gap of [7.96,31]){
    item.skin=skin
    for(let j=-110;j<=110;j++){
      item.sphere.center.set(0,0,gap+j*.027)
      const fade=[]
      const end=stage.collect(view,-1,packed,0,(geo,b,n,start)=>{
        assert.equal(n,1)
        const w=packed[start*16+15]
        assert.equal(Math.floor(w),skin)
        const a=w-skin
        fade.push(a>.5?a-1:a)
      })
      assert.ok(end===1||end===2)
      if(j===0)assert.equal(end,2)
      if(end===2)assert.ok(fade[0]>0&&fade[1]<=0)
      assert.ok(Math.abs(fade.reduce((sum,q)=>sum+1-Math.abs(q)/.498,0)-1)<.002)
    }
  }
})
