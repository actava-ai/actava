// WebGPU timestamp queries are optional. Pool the short readbacks so profiling
// never blocks presentation, even on drivers that defer several frames.
const limit=48, bytes=limit*8
export class FrameTimings {
  constructor(device){
    this.available=device.features.has('timestamp-query')
    this.frames=[]
    this.enabled=false
    this.last=null
    this.device=device
    this.pending=0
    if(!this.available)return
    this.queries=device.createQuerySet({type:'timestamp',count:limit,label:'Timings'})
    this.scratch=device.createBuffer({size:bytes,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC,label:'Resolved intervals'})
    this.pool=Array.from({length:5},()=>device.createBuffer({size:bytes,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ,label:'GPU timer readback'}))
  }
  begin(frame){
    this.frame=frame
    this.active=this.enabled&&this.available&&this.pool.length>0
    if(this.active)this.labels=[]
  }
  interval(label){
    if(!this.active)return undefined
    const i=this.labels.length*2
    if(i>=limit)return undefined
    this.labels.push(label)
    return {querySet:this.queries,beginningOfPassWriteIndex:i,endOfPassWriteIndex:i+1}
  }
  resolve(encoder){
    if(!this.active)return
    this.slot=this.pool.pop()
    const n=this.labels.length*2
    encoder.resolveQuerySet(this.queries,0,n,this.scratch,0)
    encoder.copyBufferToBuffer(this.scratch,0,this.slot,0,n*8)
  }
  read(){
    if(!this.active)return
    const {labels,slot,frame}=this
    this.pending++
    slot.mapAsync(GPUMapMode.READ,0,labels.length*16).then(()=>{
      try{
        const ticks=new BigUint64Array(slot.getMappedRange(0,labels.length*16))
        const span=Number(ticks[ticks.length-1]-ticks[0])/1e6
        if(span<0||!Number.isFinite(span))return
        const ms={span,frame}
        let total=0
        for(let i=0;i<labels.length;i++){
          const k=labels[i],elapsed=Number(ticks[i*2+1]-ticks[i*2])/1e6
          if(elapsed<0||elapsed>5000)return
          total+=elapsed
          ms[k]=(ms[k]||0)+elapsed
        }
        ms.total=total
        this.last=ms
        this.frames.push(ms)
        if(this.frames.length>1560)this.frames.shift()
      }finally{
        slot.unmap();this.pool.push(slot);this.pending--
      }
    },()=>{this.pending--;this.enabled=false})
  }
}
