// Drive a fresh campaign through the same action and movement systems as the keyboard.
import {clamp,dist,facing,wrap} from '../src/math.js'
import {closest} from '../src/game/combat.js'

export function traveller({game,keys,tick,press}){
  const p=game.player
  function to(x,z,{sprint=true,range=1.26,stop=true,interrupt=false}={}){
    const goal={x,z}
    let path=game.path.find(p,goal)
    if(!path.length)throw new Error('No trail from '+JSON.stringify([p.x,p.z])+' to '+[x,z])
    path=path.slice(1)
    path.push(goal)
    let i=0,stalled=0
    let prev=dist(p,path[i])
    keys.push('forward')
    for(let n=0;n<8000;n++){
      if(p.dead)throw new Error('Fell on the road')
      if(interrupt&&game.inCombat)break
      const left=dist(p,goal)
      if(left<range)break
      if(sprint&&left>12&&p.stamina>19)keys.push('sprint')
      else keys.up('sprint')
      if(left<4)keys.push('walk')
      const near=dist(p,path[i])
      if(i+1<path.length&&(near<(p.mounted?1.252:.652)||left<3.8)){
        i++
        prev=dist(p,path[i])
        stalled=0
      }
      const yaw=facing(p,path[i])
      tick(1,yaw)
      const d=dist(p,path[i])
      if(d>prev-.001)stalled++
      else stalled=Math.max(0,stalled-1)
      if(stalled>=119||n===7999)throw new Error('Stuck at '+[p.x,p.z]+' going to '+[path[i].x,path[i].z]+' toward '+[x,z]+' mounted '+p.mounted)
      prev=d
    }
    keys.up('walk');keys.up('sprint');keys.up('forward')
    if(stop)tick(23,game.yaw)
  }
  function fight(){
    keys.clear()
    let n=0,hits=0
    for(;n<60*60;n++){
      if(!game.remaining||p.dead)break
      const target=closest(game,34)
      if(!target)break
      const aim=facing(p,target)
      const distance=dist(p,target)
      if(distance>1.944)keys.push('forward')
      else keys.up('forward')
      if(p.hp<52)keys.tap('tonic')
      const incoming=game.enemies.find(e=>!e.dead&&dist(e,p)<2.49&&e.action?.type==='cleave'&&
        Math.abs(wrap(facing(p,e)-p.yaw))<1.554&&e.action.contact*e.action.duration-e.action.t<.215&&!e.action.connected)
      if(incoming)keys.push('guard')
      else keys.up('guard')
      const canSwing=!p.action||p.action.type!=='stagger'&&p.action.t>p.action.duration*.712
      if(canSwing&&distance<2.314&&p.stamina>=12&&!incoming){
        hits++
        keys.tap(target.shield>.42&&p.stamina>25?'heavy':'attack')
      }
      tick(1,aim)
    }
    keys.clear();tick(33)
    return {n,hits,hp:p.hp,foes:game.remaining}
  }
  return {to,fight}
}
