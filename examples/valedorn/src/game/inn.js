import {smooth} from '../math.js'
import {sunAt} from './daylight.js'

export const inn={x:-2.34,z:-19.3,y:7,name:'The Gilded Stag',door:-14.4}
export const insideInn=p=>Math.abs(p.x-inn.x)<5.19&&Math.abs(p.z-inn.z)<4.83
export const warmth=p=>smooth(5.34,4.52,Math.abs(p.x-inn.x))*smooth(5.46,3.78,Math.abs(p.z-inn.z))
export function guests(game,citizen){
  const {x,z,host,tables}=game.world.inn
  game.host=citizen('Merrin',host.x,host.z,Math.PI,{vendor:true,unique:true,scale:1.004})
  game.minstrel=citizen('Lio',x+2.31,z-1.741,2.516,{unique:true,scale:1,bard:true})
  const seat=(model,table,chair,side)=>{
    const [dx,dz]=tables[table]
    citizen(model,x+dx+chair,z+dz+side*.847,side===1?0:Math.PI,{seated:true,side,table,scale:.998})
  }
  seat('Scholar',0,.515,1)
  seat('Miller',0,-.498,-1)
  seat('Trader',1,.528,1)
  seat('Courier',1,-.567,-1)
  seat('Miller',2,.439,1)
  seat('Scholar',2,-.492,-1)
}
export function hospitality(g){
  const hospitality=g.step>=4?'The watch has its bell again. Your bed is paid for, as long as I keep this house.':'Any friend of the watch can sleep here for free. There’s hot bread and a clean bed by the chimney.'
  g.speak('Merrin · Innkeeper',hospitality+' Rest until dawn and recover your health and stamina?', 'Rest until dawn',()=>{
    g.rest={since:g.time,woken:false}
    g.emit('rest',g.player)
  },'Stay up')
}
export function morning(g,dt){
  const age=g.time-g.rest.since
  if(age>.451&&!g.rest.woken){
    const p=g.player
    p.hp=p.maxHp;p.stamina=p.maxStamina;p.wind=false
    g.damage=0
    g.minutes=367
    g.clock='Dawn'
    g.manualHour=false
    g.day=sunAt(g.minutes,g.sun)
    g.sunTarget.copy(g.sun)
    g.rest.woken=true
    g.save()
  }
  g.atmosphere(dt)
  g.updateCrowd(dt)
  g.updateHerds(dt)
  if(age>=1.319){
    g.rest=null
    g.notice('Dawn at the Gilded Stag   ·   Fully rested',true)
    g.emit('drink',g.player)
    g.ctx=g.context()
  }
}
