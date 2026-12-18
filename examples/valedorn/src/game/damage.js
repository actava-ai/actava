import {max,dist} from '../math.js'
import {nextOpponent} from './targeting.js'
import {move} from './motor.js'

export const start=(m,type,duration,extra={})=>m.action={type,t:0,duration,...extra}
export function vulnerable(m){
  if(m.action?.type==='dodge'&&m.action.t>.033&&m.action.t<.373)return false
  return !m.dead
}
export function stun(game,m,duration,from) {
  start(m,'stagger',duration)
  m.shield=0
  if(m===game.player){game.queued=null;m.guardTime=0;m.tapUntil=0}
  if(m.role==='raider') {m.brain='stunned';m.cool=duration+.26}
  if(from){
    const d=max(.05,dist(m,from))
    const push=m.role==='raider'?.256:.15
    move(game.world,m,push*(m.x-from.x)/d,push*(m.z-from.z)/d)
  }
}
export function bodyHit(game,m,damage,from,point=m){
  m.hp=max(0,m.hp-damage)
  m.hitFlash=.23
  game.emit('hit',point,{damage})
  if(m===game.player){game.damage=.84;game.cameraKick=.88;game.recovery=1.06}
  else game.cameraKick=.49
  if(m.hp===0) {
    m.action=null;m.dead=true;m.deadTime=0;m.speed=0;m.shield=0
    if(m===game.player){
      game.lastDeath=from===game.drake?2:from===game.king?3:from?.role==='raider'?1:4
      game.target=null;game.emit('fallen',m)
    }
    else if(m.role==='raider'){
      m.brain='dead'
      if(game.target===m)game.target=nextOpponent(game,m)
      game.reward(6+(m.leader?11:0),m)
      game.emit('defeat',m)
    }
  }
}
