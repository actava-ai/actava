import {V} from '../math.js'

// Keep window irradiation separate from the lantern budget. A cell holds
// offsets to the handful of casements that shine on that patch of street.
// Grid, reference lists and rectangle frames share one static buffer.
const size=2.4, radius=3.81
const bin=x=>Math.floor(x/size)
export function windowGrid(stage){
  const records=[],cells=new Map()
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
  for(const {geo,items} of stage.batches){
    const panes=geo.userData.windows
    if(!panes)continue
    for(const item of items){
      const {world:m}=item
      const toWorld=u=>V(...u).applyMatrix4(m)
      for(const pane of panes){
        const center=toWorld(pane.p),{x,y,z}=center
        const side=toWorld(pane.right).sub(center),top=toWorld(pane.top).sub(center)
        const norm=V().crossVectors(side,top).normalize()
        const at=records.length/4
        records.push(x,y,z,side.length(),norm.x,norm.z,top.length(),pane.tint[2],
          m.elements[12],m.elements[14],pane.tint[0],pane.tint[1])
        for(let iz=bin(z-radius);iz<=bin(z+radius);iz++)
          for(let iy=bin(y-radius);iy<=bin(y+radius);iy++)
            for(let ix=bin(x-radius);ix<=bin(x+radius);ix++){
              const dx=(ix+.5)*size-x,dz=(iz+.5)*size-z,dy=(iy+.5)*size-y
              if(norm.x*dx+norm.z*dz<-.5-size*.708)continue
              const edge=f=>Math.max(0,Math.abs(f)-size*.5)
              if(edge(dx)**2+edge(dy)**2+edge(dz)**2>radius*radius)continue
              const key=ix+iz*1024+iy*1048576
              let cell=cells.get(key)
              if(!cell){
                const pos=[ix,iy,iz]
                cell={pos,refs:[]}
                for(let i=0;i<3;i++){
                  low[i]=Math.min(low[i],pos[i])
                  high[i]=Math.max(high[i],pos[i])
                }
                cells.set(key,cell)
              }
              cell.refs.push(at)
            }
      }
    }
  }
  if(!cells.size)return new Float32Array(12)
  const dims=low.map((v,i)=>high[i]-v+1)
  const volume=dims.reduce((a,b)=>a*b)
  const buffer=new Float32Array(8+4*Math.ceil(volume/4)+records.length)
  buffer.set([...low,1/size,...dims,radius])
  const start=buffer.length/4-records.length/4
  const extra=[]
  for(const {pos,refs} of cells.values()){
    const [x,y,z]=pos.map((v,i)=>v-low[i])
    const first=buffer.length/4+extra.length/4
    buffer[8+x+dims[0]*(z+dims[2]*y)]=first
    extra.push(refs.length,...refs.map(k=>start+k))
    while(extra.length%4)extra.push(0)
  }
  buffer.set(records,start*4)
  const field=new Float32Array(buffer.length+extra.length)
  field.set(buffer)
  field.set(extra,buffer.length)
  return field
}
