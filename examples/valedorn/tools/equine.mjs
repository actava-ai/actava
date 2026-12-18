/** Motion audit. Plant the hooves on a level bridge and two angled banks.
 * Sample slip in the central part of stance and clearance in swing. */
import {actors} from '../tests/actors.mjs'
import {groundMount,locomotion} from '../src/game/motor.js'
import {animateHorse} from '../src/actors/motion.js'
import {V} from '../src/math.js'
const values=v=>[v.reduce((a,b)=>a+b,0)/v.length,...[0,.5,.95,1].map(k=>v.sort((a,b)=>a-b)[Math.round((v.length-1)*k)])].map(x=>Math.round(x*1e3)*.001)
const hoofs=['frontFoot.L','frontFoot.R','rearFoot.L','rearFoot.R']
const speeds=[0,1.35,2.36,3.2,4.7,6.1,7.15,9.36,11.59,14.58]
const grades=[[0,0],[-.181,.07],[.229,-.036]]
const round=x=>Math.round(x*1000)/1000
const {horseRig:rig,h}=actors()
for(const [grade,bank] of grades){
  const land={floor:(x,z)=>x*bank+z*grade}
  const report=[]
  for(const v of speeds){
    const hz=192,dt=1/hz,slip=[],clearance=[],errors=[],f=Array.from({length:hoofs.length},()=>[])
    Object.assign(h,{phase:0,x:0,z:0,y:0,speed:v,moving:Math.min(1,v/2.83),pitch:0,roll:0,first:true})
    for(let i=0;i<hz*3;i++){
      h.z-=v*dt
      locomotion(h,v*dt,dt)
      groundMount(land,h,dt)
      animateHorse(rig,h,i*dt)
      for(let j=0;j<4;j++){
        const pt=rig.point(hoofs[j],V(),V(0,-.098,-.016)),height=pt.y-land.floor(pt.x,pt.z)
        f[j].push({y:height,z:pt.z,grounded:v===0||h.shoes[hoofs[j]].support})
      }
    }
    for(const track of f){
      for(let i=2;i<track.length-2;i++){
        const pt=track[i]
        clearance.push(pt.y)
        if(!pt.grounded||!track[i-1].grounded||!track[i+1].grounded)continue
        errors.push(Math.abs(pt.y))
        slip.push(Math.abs(track[i+1].z-track[i-1].z)*hz*.5)
      }
    }
    const d=values(clearance),s=values(slip)
    report.push({v,support:round(slip.length/clearance.length),floor:d[1],lift:d[4],residualAvg:values(errors)[0],slip:s[2],slip95:s[3]})
  }
  if(process.argv.includes('json'))console.log(JSON.stringify({grade,bank,report}))
  else {console.log('grade',grade,'bank',bank);console.table(report)}
}
