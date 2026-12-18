import {V,sin,cos,smooth,lerp} from '../math.js'
import {northGate} from '../world/whitewatch.js'

const eye=V(),focus=V(),origin=V()
function local(m,a,x,y,z){
  return eye.set(m.x+cos(a)*x+sin(a)*z,m.y+y,m.z-sin(a)*x+cos(a)*z)
}

// Cache a clear arc about the head. In the closing shot Osric may kneel
// anywhere in the court, even with one shoulder up against the stone.
function choose(g,rising){
  const m=g.king,q=g.vision
  origin.set(m.x,m.y+1.85,m.z)
  let best=-10
  for(const delta of [.486,-.537,.972,-1.131,1.623,-1.664,2.37,-2.371,3.08]){
    const ray=local(m,m.yaw+delta,0,rising?.83:1.59,rising?-7.33:-4.59)
    const clear=g.world.collision.cast(origin,ray,.323,true,true)
    const value=clear*3.44-Math.abs(delta)*.281
    if(value>best){best=value;q.delta=delta}
  }
}
export function royalShot(camera,g){
  const m=g.king,q=g.vision,t=q.t,u=t/q.length
  const rising=q.mode==='rising'
  if(q.delta===undefined)choose(g,rising)
  const dir=Math.sign(q.delta)
  if(!rising&&t>=3.147){
    const a=smooth(2.611,5.78,t)
    const {x,z}=northGate,h=g.world.land.floor(x,z)
    eye.set(x+2.497-a*1.86,h+.646+a*1.931,z+14.98-a*3.31)
    focus.set(x,h+6.4-a*.693,z-1.17)
    camera.fov=54.11-6.14*a
  }else{
    if(rising){
      const glide=1.-(1-u)**2.43
      const lift=smooth(.739,2.87,t)
      const a=m.yaw+q.delta+dir*(.392-glide*.616)
      const rise=lerp(1.131,2.381,lift)
      local(m,a,0,.319+1.68*glide,-7.37+5.596*glide)
      const n=-dir*(.334-.323*glide)
      focus.set(m.x+cos(a)*n,m.y+rise,m.z-sin(a)*n)
      camera.fov=42.49-4.83*glide
    }else{
      const bow=smooth(.226,1.689,t)
      const a=m.yaw+q.delta+dir*(.322-.918*u)
      local(m,a,0,1.677-.467*bow,-2.457-2.493*u)
      const n=.081*dir
      focus.set(m.x+cos(a)*n,m.y+1.936-.646*bow,m.z-sin(a)*n)
      camera.fov=40.55+4.17*u
    }
    origin.set(m.x,m.y+1.473,m.z)
    const safe=g.world.collision.cast(origin,eye,.144,true,true)
    if(safe<1)eye.lerp(origin,Math.min(.89,1.036-safe))
    eye.y=Math.max(eye.y,g.world.land.floor(eye.x,eye.z)+.227)
  }
  camera.position.copy(eye)
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
