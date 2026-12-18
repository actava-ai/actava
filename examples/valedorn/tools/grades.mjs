import {pathToFileURL} from 'node:url'
import {testWorld} from '../tests/world.mjs'
import {atlas} from '../src/world/land.js'
export function roadGrades(land,w,m,path) {
  const data=[]
  for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[c,d]=path[j]
    const len=Math.hypot(c-a,d-b)
    for(let k=.25;k<len;k+=.5){
      const x=a+(c-a)*k/len,z=b+(d-b)*k/len
      const grade=Math.abs(land.floor(x+(c-a)/len*.5,z+(d-b)/len*.5)-land.floor(x-(c-a)/len*.5,z-(d-b)/len*.5))
      data.push({x,z,s:grade,y:land.floor(x,z)})
    }
  }
  return data
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
 const {land}=testWorld()
 for(const [i,route] of atlas.roads.entries()) {
  const data=roadGrades(land,...route)
  const {x,z,s}=data.sort((a,b)=>b.s-a.s)[0]
  const steep=data.filter(p=>p.s>.33).length*.5
  const nearWater=Math.min(...data.map(o=>o.y))
  console.log(i, 'max',s.toFixed(2),'at',x.toFixed(1),z.toFixed(1),'steep',steep+'/'+data.length*.5,'floor',nearWater.toFixed(1))
}
}
