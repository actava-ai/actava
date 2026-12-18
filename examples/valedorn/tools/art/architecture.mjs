// Export the actual opaque triangles and the fabric roofs. Props which move
// or are smaller than the bake resolution are handled by the frame renderer.
import {openSync,writeSync,closeSync,mkdirSync,writeFileSync} from 'node:fs'
import {testWorld} from '../../tests/world.mjs'
import {M} from '../../src/renderer/mesh.js'
const {stage}=testWorld()
mkdirSync('output/art',{recursive:true})
const lamps=stage.lights.flatMap(l=>[l.position.x,l.position.z,l.position.y,l.range])
writeFileSync('output/art/lamps.bin',new Float32Array(lamps))
const file=openSync('output/art/facades.bin','w')
const slab=new Float32Array(10*50000)
let n=0,total=0
function flush(){
  writeSync(file,slab.subarray(0,n))
  total+=n/10
  n=0
}
for(const b of stage.batches){
  const geo=b.geo
  if(b.terrain||b.dynamic||b.range<21||/Pennon|Distant|Copper beech|Fir |Granite|limestone|Climbing|Brazier|lamp|lantern|[Cc]art|Hay wain|post|Split rail|Dry wall|Fallen maple|barge|skiff|sails|Chest|Coopered|Packing|Clapper|Woven|ropes|Canvas sails/.test(geo.name))continue
  const idx=geo.index.array,pos=geo.attributes.position.data.array
  const u=new Uint8Array(pos.buffer,pos.byteOffset)
  const points=new Float32Array(geo.attributes.position.count*3)
  for(const item of b.items){
    if(item.skin||item.visible===false)continue
    const t=item.world.elements
    for(let j=0,k=0;j<pos.length;j+=8){
      const x=pos[j],y=pos[j+1],z=pos[j+2]
      points[k++]=x*t[0]+y*t[4]+z*t[8]+t[12]
      points[k++]=x*t[2]+y*t[6]+z*t[10]+t[14]
      points[k++]=x*t[1]+y*t[5]+z*t[9]+t[13]
    }
    for(let j=0;j<idx.length;j+=3){
      const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3
      const mat=u[idx[j]*32+28]
      const fabric=mat===M.canvas||mat===M.valance||mat===M.flag&&/Market|Camp tent|Tavern/.test(geo.name)
      if(mat>=M.pine&&!fabric&&mat!==M.ashlar&&mat!==M.limestone&&mat!==M.wool&&mat!==M.marble&&mat!==M.ivory||mat===M.cut||mat===M.fire)continue
      const x=points[b]-points[a],y=points[b+1]-points[a+1],z=points[b+2]-points[a+2]
      const dx=points[c]-points[a],dy=points[c+1]-points[a+1],dz=points[c+2]-points[a+2]
      const area=(y*dz-z*dy)**2+(z*dx-x*dz)**2+(x*dy-y*dx)**2
      // Fine folds in the canopy are far smaller than the shelves under it.
      // The fabric must stay continuous in both sky and rain queries.
      if(area<(fabric?.000001:.00037))continue
      for(const k of [a,b,c]){
        slab[n++]=points[k];slab[n++]=points[k+1];slab[n++]=points[k+2]
      }
      slab[n++]=mat===M.plaster?.74:mat===M.timber||mat===M.planks?.213:mat===M.tile?.128:fabric?.317:.434
      if(n===slab.length)flush()
    }
  }
}
flush()
closeSync(file)
console.log(total,'static triangles for rain and indirect lighting')
