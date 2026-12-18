import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parseModel,Rig} from '../src/actors/rig.js'
import {Stage} from '../src/renderer/mesh.js'
import {animatePerson,animateHorse} from '../src/actors/motion.js'
import {V} from '../src/math.js'
import {actor} from '../src/game/motor.js'

export function model(name){
  const b=gunzipSync(readFileSync(new URL('../public/models/'+name+'.mesh.gz',import.meta.url)))
  return parseModel(name,b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
}
export function actors(ground={floor:()=>0}){
  const stage=new Stage()
  const hero=new Rig(stage,model('Knight'))
  const horseRig=new Rig(stage,model('Rowan'))
  const p=actor(ground,'hero',0,0,0),h=actor(ground,'mount',0,0,0)
  const pose=(m=p,time=1)=>{
    const seat=animateHorse(horseRig,h,time)
    animatePerson(hero,m.mounted?{...m,x:seat.x,y:seat.y,z:seat.z}:m,time)
    const at=(key,x=0,y=0,z=0)=>hero.point(key,V(),V(x,y,z))
    const saddle=(x,y,z)=>horseRig.point('barrel',V(),V(x,y-horseRig.base.barrel.y,z))
    return {seat,at,saddle,tip:at('blade',0,0,-1.109),grip:at('blade')}
  }
  return {stage,hero,horseRig,p,h,pose}
}
