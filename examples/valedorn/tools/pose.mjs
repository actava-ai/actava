import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {testWorld,harness} from '../tests/world.mjs'
import {parseModel} from '../src/actors/rig.js'
import {Company} from '../src/actors/company.js'
import {V} from '../src/math.js'
const world=testWorld()
const {game,tick,press,keys}=harness(world)
const library={}
for(const key of ['Knight','Rowan']){
 const b=gunzipSync(readFileSync(new URL('../public/models/'+key+'.mesh.gz',import.meta.url)))
 library[key]=parseModel(key,b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
}
const company=new Company(game,library)
function positions(){
 const {hero,rowan}=company,p=game.player,h=game.horse
 for(const [r,names] of [[hero,['boot.R','boot.L','hand.L','pelvis','cape.6','head']],[rowan,['frontFoot.R','frontFoot.L','rearFoot.L','rearFoot.R']]])for(const name of names){
   const pt=r.point(name)
   const local=pt.clone().applyMatrix4(company.rowan.item.world.clone().invert()).toArray()
   const onGround=pt.y-world.land.floor(pt.x,pt.z)
   console.log(name,local.map(t=>t.toFixed(2)),onGround.toFixed(3))
 }
}
tick(3)
company.update(1/60)
console.log('STAND');positions()
press('use')
company.update(1/60)
tick(60)
company.update(1/60)
console.log('SEAT');positions()
keys.push('forward');keys.push('sprint')
tick(160);company.update(1/60)
console.log('RIDE');positions()
