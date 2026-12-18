// Only a completed visit spreads actual news. These fragments are overheard
// while a pair is still browsing. They never place an order or spend money.
import {dist,V} from '../math.js'
import {residents} from '../voice/people.js'

const greetings=[
  ['Any redwort by the road?', 'Look for two sprigs together.'],
  ['Is that edge keen?', 'Keen enough to part a hair.'],
  ['Will this harness last?', 'Longer than either of us.'],
  ['Which tree gave you those?', 'The crooked one by the gate.'],
  ['What’s in the pot today?', 'Sweet roots. Give it a stir.'],
  ['Is that honey I smell?', 'Still warm. Mind your fingers.'],
  ['Who paid for the cloaks?', 'The watch, last spring.'],
  ['How long in the smoke?', 'Two nights over the fire.'],
  ['Any word from the tower?', 'Just a box of missing tapers.'],
  ['Straight as an arrow, then?', 'Straighter than most men.'],
  ['Did you fire that one?', 'Twice, to keep the blue.'],
  ['What’s on the coals?', 'Trout with onion and sorrel.']
]
const rain=[
  ['This rain will ruin the grain.', 'Under the awning. Quickly.'],
  ['The road’s running like a stream.', 'Give your boots a rest.'],
  ['Have you a dry corner?', 'Mind the puddle by the post.']
]
const eye=V(),face=V()
export function overhear(g,seller,m,u){
  if(g.time<g.nextExchange||g.time<g.spokenAt[seller.uid]||u<.12||u>.26||
     g.dialog||g.inCombat||g.rest||g.player.dead||g.vision||g.player.mounted||
     dist(g.player,seller)>6.9||dist(g.player,m)>6.9)return
  const p=g.player,t=g.time
  if(g.world.collision.cast(eye.set(p.x,p.y+1.54,p.z),face.set(seller.x,seller.y+1.54,seller.z),.028,false,false,'stall')<.97)return
  const lines=g.rain>.34?rain[seller.trade%rain.length]:greetings[seller.trade]
  if(!lines)return
  g.marketWords={t,seller,m,lines}
  g.spokenAt[seller.uid]=t+110
  g.nextExchange=t+22
}
export function nearbyWords(g){
  const e=g.marketWords
  if(!e||g.time-e.t>=4.4||g.inCombat||g.player.mounted||g.dialog||dist(g.player,e.seller)>8.4)return
  const first=g.time-e.t<2.15
  const m=first?e.m:e.seller
  if(m.asleep||m.alarm||m.skipAside>0)return
  return {speaker:residents[m.uid].name,line:e.lines[first?0:1]}
}
