import {smooth,dist} from '../math.js'

// The lead hand, tongs, anvil, particles and sound share one clock. Even a
// skipped render frame cannot miss a blow or play a pair of contacts twice.
export const hearth={x:-19.08,z:-4.018}
export const anvil={x:hearth.x,z:hearth.z-1.56,face:1.024}
export const artisan={x:anvil.x+.046,z:anvil.z-.554}
export const blank={x:.143,y:anvil.face+.042,z:-.554}
export const blows=[.836,1.773,2.481,4.395,5.352,6.09]
export const beatLength=8.36
export function strikeAt(t){
  const u=t%beatLength
  let start=blows[blows.length-1]-beatLength,end=blows[0],index=0
  for(const beat of blows){
    if(u<=beat)break
    start=beat
    index++
    end=blows[index]??beatLength+blows[0]
  }
  const dt=end-u,elapsed=u-start
  const high=index%3===2?.714:index%3===1?.897:1
  const interval=end-start
  const length=Math.min(.83,interval-.022)
  const gather=smooth(length,.272,dt)
  // Approximate a pendulum. The head reaches its fastest speed at the
  // stock, recoils and settles before the next downswing.
  const up=gather*Math.sin(Math.min(1,dt/.307)*Math.PI*.5)
  const recoil=.147*Math.sin(Math.PI*smooth(0,.204,elapsed))
  const hover=interval>1.52?smooth(0,.274,elapsed)*smooth(.49,1.081,dt):0
  const angle=1.454*high*up+recoil+.181*hover
  const lift=up*high+.246*hover+.044*recoil
  const check=interval>1.52?smooth(.137,.576,elapsed)*smooth(.724,1.208,dt):0
  return {angle,lift,check,glint:1-smooth(.013,.197,elapsed)}
}
export function ringForge(game,dt){
  const {farrier:m,visualTime:t}=game
  if(!m)return
  // The action clock can slow in a parry while the anvil keeps ringing.
  // Clip long gaps during a respawn so past sounds do not play on re-entry.
  const previous=Math.max(m.lastBeatTime??t-dt,t-.215)
  m.lastBeatTime=t
  if(previous>=t||dist(m,game.player)>36)return
  const base=Math.floor(t/beatLength)*beatLength
  for(let i=0;i<blows.length;i++){
    const at=base+blows[i]
    if(previous<at&&at<=t){
      game.emit('smith',{x:m.x-blank.x,y:m.y+blank.y,z:m.z-blank.z},{blow:i})
      break
    }
  }
}
