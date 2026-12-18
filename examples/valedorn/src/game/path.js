import {hypot,clamp,dist} from '../math.js'
import {walkable} from './motor.js'
// A shared lazy 1m navigation raster. Nodes are evaluated against the exact
// bridge deck, grade and prop colliders only when a route needs them.
const size=897, half=448
const moves=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]
const cell=(x,z)=>(x+half)+(z+half)*size
const point=id=>({x:id%size-half,z:Math.floor(id/size)-half})
export class RoutePlanner {
  constructor(world){
    this.world=world
    const n=size*size
    this.cost=new Uint8Array(n)
    this.barriers=new Set()
    this.seen=new Uint32Array(n);this.closed=new Uint32Array(n)
    this.score=new Float32Array(n);this.chain=new Int32Array(n)
    this.id=0;this.queue=[]
  }
  terrain(x,z){
    if(Math.abs(x)>443||Math.abs(z)>443)return 255
    const k=cell(x,z)
    if(this.cost[k])return this.cost[k]
    const {land,collision}=this.world
    const y=land.floor(x,z)
    if(!walkable(land,x,z)||collision.blocked(x,z,.603,y,2.5))return this.cost[k]=255
    const road=land.bridge(x,z)||land.type(x,z,0)>.51||land.type(x,z,1)>.64
    return this.cost[k]=road?10:Math.min(52,Math.ceil(14+land.slope(x,z)*13+land.type(x,z,2)*6))
  }
  nearest(pos,max=8) {
    const a=Math.round(pos.x),b=Math.round(pos.z)
    let best=null,cost=Infinity
    for(let r=0;r<max&&r-.5<=cost;r++)for(let x=a-r;x<=a+r;x++)for(let z=b-r;z<=b+r;z++){
      if(Math.max(Math.abs(x-a),Math.abs(z-b))!==r)continue
      const distance=hypot(x-pos.x,z-pos.z)
      if(distance>=cost||this.terrain(x,z)===255)continue
      for(let k=0;k<4;k++){
        const X=x+moves[k][0],Z=z+moves[k][1]
        if(this.terrain(X,Z)<255&&this.clear({x:X,z:Z},{x,z},.52)){
          best={x,z};cost=distance;break
        }
      }
    }
    return best
  }
  push(id,value){
    const q=this.queue
    let j=q.length
    while(j>0){
      const i=(j-1)>>1
      if(q[i].value<=value)break
      q[j]=q[i];j=i
    }
    q[j]={id,value}
  }
  next(){
    const q=this.queue,top=q[0]
    const last=q.pop()
    if(q.length){
      let i=0
      while(true){
        let child=i*2+1
        if(child>=q.length)break
        if(child+1<q.length&&q[child+1].value<q[child].value)child++
        if(q[child].value>=last.value)break
        q[i]=q[child];i=child
      }
      q[i]=last
    }
    return top.id
  }
  clear(a,b,r=.54){
    const {land,collision}=this.world
    const n=Math.ceil(dist(a,b)*1.89)
    for(let i=1;i<=n;i++){
      const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
      if(!walkable(land,x,z)||collision.blocked(x,z,r,land.floor(x,z),2.4))return false
    }
    return true
  }
  find(from,to,limit=136000){
    // Validate the actual links used for travel, including single grid steps.
    // Each rejected link is removed in both directions for all future routes.
    // This keeps the raster lazy on large cross-valley searches.
    for(let pass=0;pass<12;pass++){
      const path=this.search(from,to,limit)
      let ok=true
      for(let k=1;k<path.length;k++){
        const a=path[k-1],b=path[k]
        if(dist(a,b)>1.415||this.clear(a,b,.52))continue
        const ai=cell(a.x,a.z),bi=cell(b.x,b.z)
        this.barriers.add(ai*size*size+bi);this.barriers.add(bi*size*size+ai)
        ok=false
      }
      if(ok)return path
    }
    return []
  }
  search(from,to,limit=136000){
    const a=this.nearest(from),b=this.nearest(to)
    if(!a||!b)return []
    const start=cell(a.x,a.z),goal=cell(b.x,b.z)
    const {seen,closed,score,chain}=this,t=++this.id
    this.queue.length=0
    seen[start]=t;score[start]=0
    this.push(start,0)
    while(this.queue.length&&limit-->0){
      const id=this.next()
      if(closed[id]===t)continue
      closed[id]=t
      const {x,z}=point(id)
      if(id===goal){
        const path=[]
        for(let k=id;k!==start;k=chain[k])path.push(point(k))
        path.push(a)
        return this.simplify(path.reverse())
      }
      for(const [dx,dz] of moves) {
        const X=x+dx,Z=z+dz,n=cell(X,Z)
        if(closed[n]===t||this.barriers.size&&this.barriers.has(id*size*size+n))continue
        const cost=this.terrain(X,Z)
        if(cost===255||dx*dz!==0&&(this.terrain(X,z)===255||this.terrain(x,Z)===255))continue
        const g=score[id]+cost*(dx*dz?1.41421:1)
        if(seen[n]===t&&score[n]<=g)continue
        seen[n]=t;score[n]=g;chain[n]=id
        this.push(n,g+11.5*hypot(X-b.x,Z-b.z))
      }
    }
    return []
  }
  simplify(path){
    const result=[]
    let i=0
    while(i<path.length-1){
      result.push(path[i])
      let k=Math.min(path.length-1,i+12)
      while(k>i+1&&!this.clear(path[i],path[k],.59))k--
      i=k
    }
    result.push(path[path.length-1])
    return result
  }
}
