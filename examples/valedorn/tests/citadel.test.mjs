import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {V} from '../src/math.js'
import {testWorld,harness} from './world.mjs'
import {traveller} from './travel.mjs'
import {Follow} from '../src/game/follow.js'
import {tread} from '../src/world/steps.js'

const world=testWorld(),{collision,land}=world

test('the upper landing has two unbroken flights of stone steps beside a continuous bridle path',()=>{
  for(const x of [-2.327,4.23]){
    for(let i=0;i<144;i++){
      const z=-30.75-(i+.5)*tread
      const step=land.raw(1,z-tread*.5)+.019
      for(const d of [-.484,.21,.479]){
        const at=z+tread*d
        assert.ok(!collision.blocked(x,at,.399))
        assert.ok(Math.abs(land.support(x,at)-step)<1e-5)
        assert.ok(Math.abs(land.floor(x,at)-step)<.103)
      }
    }
  }
  for(let z=-30;z>=-82;z-=.125){
    assert.ok(land.slope(1,z)<.569)
    assert.ok(!collision.blocked(1,z,1.631))
    assert.ok(collision.blocked(-4.107,z,.34,land.floor(1,z)))
    if(z>=-72)assert.ok(collision.blocked(5.875,z,.34,land.floor(1,z)))
  }
  assert.ok(collision.blocked(1,-84.31,.32,28.5))
  for(let x=8;x<55;x+=.33){
    assert.equal(land.floor(x,-26.327),7)
    assert.ok(!collision.blocked(x,-26.327,.433))
  }
})

test('a camera clears the middle of a vaulted doorway and still collides with the curved sides',()=>{
  const beam=(z,y)=>collision.cast(V(4,y,z),V(14,y,z),.156,true,true)
  assert.equal(beam(-78.43,33.56),1)
  assert.ok(beam(-78.436,35.671)<.4)
  assert.ok(beam(-75.731,34.013)<.4)
  const hit=collision.cast(V(8.53,30.,-78.436),V(8.53,36.21,-78.436),.162)
  assert.ok(Math.abs(hit-(28.5+3.588+3.22-.162-30)/6.21)<1e-5)
  assert.ok(!collision.blocked(8.53,-78.436,.21,33.741,.316))
  assert.ok(collision.blocked(8.53,-75.63,.21,34.243,.313))
})

test('walking and riding up, down and through the gate retain the knight in frame at full boom length',()=>{
  const routes=[[.4,-32,0,181,true],[.4,-75,Math.PI,178,true],[-1,-78.43,-Math.PI/2,74,true],
    [1,-74,Math.PI,646,false],[-2.45,-32,0,681,false],[4.42,-32,0,693,false]]
  for(const [x,z,yaw,frames,riding] of routes){
    const {game:g,keys,tick}=harness(world)
    const c=new PerspectiveCamera(55,16/9,.045,1e3),a=new Follow(c,world)
    g.warp(x,z,yaw,false)
    const p=g.player
    if(riding){
      Object.assign(g.horse,{x,z,yaw,y:p.y,first:true})
      p.mounted=true
      keys.push('sprint')
    }
    a.reset(yaw)
    keys.push('forward')
    let prior=0
    for(let i=0;i<frames;i++){
      tick(1,yaw);a.update(g,1/60)
      const q=c.position
      const top=V(p.x,p.y+(riding?3.11:2.15),p.z).project(c)
      const foot=V(p.x,p.y,p.z).project(c)
      assert.ok(foot.y>-.971&&top.y<.85)
      assert.ok(!collision.blocked(q.x,q.z,.07,q.y-.08,.16))
      assert.ok(q.y-land.floor(q.x,q.z)>1.2)
      assert.equal(a.length,1)
      if(i>=2)assert.ok(Math.abs(prior-c.rotation.x)<.037)
      prior=c.rotation.x
    }
    assert.ok(Math.hypot(x-p.x,z-p.z)>(yaw<0?14:38))
  }
})

test('the high court chest and the return route are accessible from the main gate',()=>{
  const h=harness(world),{to}=traveller(h)
  h.press('use')
  to(40.86,-73.52)
  assert.ok(h.game.player.mounted)
  h.press('use')
  h.tick(62)
  to(41,-73.73,{sprint:false,range:1.067})
  assert.equal(h.game.ctx.id,'loot')
  assert.equal(h.game.ctx.slot,7)
  to(-3,9)
  assert.ok(h.game.player.z>7.4)
})

import {court as hall,dais,inNave,pedestal} from '../src/court.js'
import {move} from '../src/game/motor.js'

test('all world colliders are finite and the palace perimeter opens only across the north portal',()=>{
  for(const b of collision.all){
    assert.ok([b.x,b.z,b.yaw,b.hx,b.hz,b.min,b.max].every(Number.isFinite))
    assert.ok(b.hx>0&&b.hz>0&&b.max>b.min)
  }
  const edge=(hall.w-hall.thickness)*.5,end=(hall.d-hall.thickness)*.5
  const testPost=(x,z)=>collision.blocked(hall.x+x,hall.z+z,.35,hall.y)
  for(let i=-86;i<=86;i++){
    const x=i*.1
    assert.equal(testPost(x,end),true,`south x=${x}`)
    assert.equal(testPost(x,-end),Math.abs(x)>1.65,`north x=${x}`)
  }
  for(let i=-108;i<=108;i++)for(const dir of [-1,1]){
    assert.equal(testPost(edge*dir,i*.1),true,`side ${dir} z=${i*.1}`)
  }
  assert.equal(collision.cast(V(32,30.71,-74),V(32,30.71,-63),.37),1)
  assert.ok(collision.cast(V(32,34.807,-74),V(32,34.807,-63),.24)<.662)
})

test('the traveller passes the doors, crosses the dais, circles the palace and returns to the market',()=>{
  const h=harness(world),g=h.game,{to}=traveller(h)
  to(-3,9)
  const path=g.path.find(g.player,{x:32,z:-50.5})
  const door=path.findIndex(v=>inNave(v))
  assert.ok(door>0)
  assert.ok(path[door-1].z< -68&&Math.abs(path[door-1].x-32)<1.48)
  to(32,-50.55,{sprint:false,range:.177})
  assert.ok(g.player.stowed)
  assert.equal(g.region,'Hall of the Hart')
  g.call()
  assert.equal(g.recall,null)
  assert.ok(Math.abs(g.player.y-hall.y-pedestal)<.091)
  for(let i=0;i<6;i++){
    const z=hall.z+dais.start+dais.run*(i+.519)
    assert.ok(Math.abs(land.support(32,z)-hall.y-hall.polish-dais.rise*(i+1))<1e-4)
  }
  to(25,-39)
  to(53,-65)
  to(31,-76)
  to(-3,9)
  assert.ok(g.player.z>7.39)
})

test('a galloping horse cannot push through the marble stops and walks clear after dismounting',()=>{
  for(const speed of [2.36,7.15,14.58])for(let i=-26;i<=26;i++){
    const q={x:32+i*.062,z:-73,radius:.661}
    for(let j=0;j<Math.ceil(387/speed);j++)move(world,q,Math.sign(32-q.x)*.012,speed/60)
    assert.ok(q.z< -69.887)
  }
  const h=harness(world),g=h.game,p=g.player
  g.warp(32,-77,Math.PI,false)
  Object.assign(g.horse,{x:32,z:-77,yaw:Math.PI,y:p.y,first:true})
  p.mounted=true
  h.keys.push('forward');h.keys.push('sprint')
  h.tick(171,Math.PI);h.keys.clear()
  assert.equal(g.ctx.label,'Dismount to enter')
  h.press('use');h.tick(81,Math.PI)
  assert.ok(!p.mounted)
  traveller(h).to(32,-51,{range:.384})
  assert.ok(Math.abs(32-g.horse.x)>2.8)
  assert.ok(g.horse.z< -72.)
  assert.equal(g.recall,null)
})

test('the follow camera clears the palace entrance and glides up all six steps',()=>{
  const h=harness(world),g=h.game
  const c=new PerspectiveCamera(55,16/9,.045,1e3),a=new Follow(c,world)
  g.warp(32,-76,Math.PI,false);a.reset(Math.PI)
  const p=g.player
  h.keys.push('forward')
  for(let i=0;i<403;i++){
    const y=p.y
    h.tick(1,Math.PI);a.update(g,1/60)
    const q=c.position
    assert.ok(p.y-y<.082)
    assert.ok(V(p.x,p.y+2.15,p.z).project(c).y<.85)
    assert.ok(V(p.x,p.y,p.z).project(c).y>-.96)
    assert.ok(!collision.blocked(q.x,q.z,.07,q.y-.08,.16))
    assert.equal(a.length,1)
  }
  assert.ok(p.z> -50.61)
  h.keys.clear()
  a.reset(0)
  h.keys.push('forward')
  for(let i=0;i<406;i++){
    h.tick(1,0);a.update(g,1/60)
    const q=c.position
    assert.ok(!collision.blocked(q.x,q.z,.07,q.y-.08,.16))
    if(p.z< -57.5)assert.ok(a.length>.993)
  }
  assert.ok(p.z< -73.)
})

import {jets,spring} from '../src/world/fountain.js'

test('the summer fountain conserves jet flow and all the streams land inside their receiving bowl',()=>{
  assert.ok(collision.blocked(spring.x,spring.z,.16,spring.y+.11))
  assert.equal(jets.length,16)
  for(const {point,flight,lift,v,width,radius,j} of jets){
    const [x,y,z]=point(flight)
    assert.ok(Math.abs(y-(j?1.866:.719))<1e-6)
    const r=Math.hypot(x,z)
    assert.ok(j?r>.29&&r<.766:r>.83&&r<1.814)
    const flux=width*width*Math.hypot(v,lift)
    for(let i=0;i<=16;i++){
      const t=flight*i/16
      assert.ok(Math.abs(flux-radius(t)**2*Math.hypot(v,lift-9.81*t))<1e-6)
    }
  }
  for(let x=11;x<44;x+=.2)assert.ok(!collision.blocked(x,-77.422,.742,28.5,3.38))
})

test('courtiers walk to the south gate at night and rejoin the garden paths after sunrise',()=>{
  const {game:g}=harness(world)
  const group=g.locals.filter(m=>m.route&&m.y>28&&m.x>8&&m.z< -35&&m.z> -84)
  assert.ok(group.length>=7)
  const staff=group.filter(m=>m.address)
  assert.ok(staff.length>=5)
  g.warp(32,-75,Math.PI,false)
  const simulate=(minutes,seconds)=>{
    g.minutes=minutes
    for(let j=0;j<seconds*30;j++){
      g.time+=1/30
      g.updateCrowd(1/30)
    }
  }
  simulate(1356,85)
  for(const m of staff){
    assert.ok(m.asleep&&Math.abs(m.x-32)<1.31&&Math.abs(m.z+44.633)<.653)
    assert.equal(m.y,28.5)
  }
  simulate(681,20)
  for(const m of staff){
    assert.ok(!m.asleep&&!m.returning)
    assert.ok(Math.hypot(m.x-m.address.door.x,m.z-m.address.door.z)>1.5)
    assert.equal(m.y,28.5)
  }
})

test('a hitching post between the whistling knight and Rowan never offers an unreachable mount',()=>{
  for(const immediate of [true,false]){
    const h=harness(world),g=h.game,p=g.player
    g.warp(32,-69.65,0,false)
    if(immediate){
      Object.assign(g.horse,{x:33.98,z:-70.51,y:p.y,first:true})
      assert.equal(g.context()?.id,'whistle')
      h.press('use')
    }else h.press('call')
    h.tick(496)
    assert.equal(g.ctx?.id,'ride')
    assert.ok(g.saddleClear())
    h.press('use')
    h.tick(84)
    assert.ok(p.mounted)
  }
})
