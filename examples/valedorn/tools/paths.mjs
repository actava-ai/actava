import {testWorld,harness} from '../tests/world.mjs'
import {atlas} from '../src/world/land.js'
import {captain,bell,relic,merchants} from '../src/game/adventure.js'
import {dist} from '../src/math.js'
const world=testWorld()
const {game}=harness(world)
console.log('Trees',world.trees.length,'houses',world.houses.length,'obstacles',world.collision.all.length)
for(const [from,to] of [[game.player,captain],[captain,relic],[relic,bell],...[...merchants,...atlas.places.slice(2).map(([name,x,z])=>({name,x,z}))].map(to=>[captain,to])]){
 const t=performance.now()
 const path=game.path.find(from,to)
 const time=(performance.now()-t).toFixed(1)
 console.log(to.name,'nodes',path.length,'metres',Math.round(path.slice(1).reduce((n,p,i)=>n+dist(p,path[i]),0)),time+'ms',path.length?'':'FAILED')
 if([captain,bell,relic].includes(to))console.log(path.map(p=>[p.x,p.z].join(',')).join(' → '))
}
