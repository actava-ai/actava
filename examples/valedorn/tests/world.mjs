import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {model} from './actors.mjs'
import {statuary} from '../src/court.js'
import {Stage} from '../src/renderer/mesh.js'
import {Land,atlas} from '../src/world/land.js'
import {makeWorld} from '../src/world/world.js'
import {Adventure} from '../src/game/adventure.js'
import {Actions} from '../src/game/input.js'
export function testWorld(){
  const read=n=>readFileSync(new URL('../public/land/'+n,import.meta.url))
  const data=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
  const land=new Land(data(read('vale.bin')),data(read('range.bin')),data(gunzipSync(read('biome.gz'))),data(gunzipSync(read('ambient.gz'))))
  return makeWorld(new Stage(),land,Object.fromEntries(statuary.map(key=>[key,model(key)])))
}
export const harness=world=>{
  const game=new Adventure(world,{save:false})
  const keys=new Actions()
  const tick=(frames=1,yaw=game.yaw)=>{
    for(let i=0;i<frames;i++){
      game.tick(keys,1/60,yaw)
      keys.end()
    }
  }
  const press=key=>{keys.tap(key);tick()}
  return {game,keys,tick,press}
}
