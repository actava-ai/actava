import {Matrix4} from 'three'
import {M} from '../renderer/mesh.js'
import {V,clamp,smooth} from '../math.js'

// The embroidered surface stays at Blender resolution. A much smaller
// pattern carries the weight, with edge, bias and bending constraints.
const columns=15, rows=14, count=columns*rows, width=columns*3
const last=(count-1)*3
const triplets=()=>new Float64Array(count*3)
const origin=V(),uAxis=V(),vAxis=V(),normal=V(),left=V(),right=V()
const basis=new Matrix4(),inv=new Matrix4(),change=new Matrix4()

function frame(x,k,t){
  const i=k%width,j=k-i
  uAxis.fromArray(x,i===width-3?k:k+3).sub(left.fromArray(x,i===0?k:k-3)).normalize()
  vAxis.fromArray(x,j===width*(rows-1)?k:k+width).sub(left.fromArray(x,j===0?k:k-width))
  normal.crossVectors(uAxis,vAxis).normalize()
  vAxis.crossVectors(normal,uAxis)
  return t.makeBasis(uAxis,vAxis,normal).setPosition(origin.fromArray(x,k))
}

function pattern(geo,material){
  const attr=geo.attributes.position.data.array
  const tags=new Uint8Array(attr.buffer,attr.byteOffset)
  const rest=triplets(),skin=triplets(),weight=new Float64Array(count)
  // Smooth out the fine pleats across the weft, leaving them on the
  // render mesh. Read both the pattern and the binding from the mesh.
  for(let i=0;i<attr.length;i+=8){
    if(tags[4*i+28]!==material)continue
    const u=attr[i+4]*(columns-1),v=attr[i+5]*(rows-1)
    const row=Math.round(v)
    if(Math.abs(v-row)>.01)continue
    for(let x=Math.max(0,Math.floor(u-1));x<=Math.min(columns-1,u+1.5);x++){
      const k=(row*columns+x)*3
      const w=Math.exp(-1.88*(x-u)**2)
      if(Math.abs(x-u)<.01){
        skin[k]=16*tags[4*i+29]
        skin[k+1]=16*tags[4*i+30]
        skin[k+2]=tags[4*i+31]/255
      }
      weight[k/3]+=w
      for(let a=0;a<3;a++)rest[k+a]+=w*attr[i+a]
    }
  }
  const inverse=[]
  for(let k=0;k<=last;k+=3){
    if(!weight[k/3]||!skin[k])throw new Error('Unbound mantle vertex')
    for(let a=0;a<3;a++)rest[k+a]/=weight[k/3]
  }
  for(let k=0;k<=last;k+=3)inverse.push(frame(rest,k,new Matrix4()).invert())
  return {rest,skin,inverse}
}

function weave(rest,inextensible=false){
  const edges=[]
  const seam=(a,b,compliance)=>{
    const d=Math.hypot(rest[b]-rest[a],rest[b+1]-rest[a+1],rest[b+2]-rest[a+2])
    edges.push(a,b,d,compliance)
  }
  for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){
    const k=3*(i*columns+j)
    if(i)seam(k,k-width,.0000015)
    if(j)seam(k,k-3,.0000031)
    if(inextensible)continue
    if(i&&j){
      seam(k,k-width-3,.000031)
      seam(k-3,k-width,.000031)
    }
    if(j>1)seam(k,k-6,.000193)
    if(i>1)seam(k,k-width*2,.000255)
  }
  return new Float64Array(edges)
}

// A straight strip cannot become longer than its cut length, even during
// a sudden reversal. Long-range attachments distribute the pull of the clasp.
function lengths(rest){
  const distances=new Float64Array(count*3)
  for(let k=width;k<=last;k+=3){
    const i=k-width
    distances[k]=distances[i]+Math.hypot(rest[k]-rest[i],rest[k+1]-rest[i+1],rest[k+2]-rest[i+2])
  }
  return distances
}
function tether(x,strip){
  for(let k=width;k<=last;k+=3){
    const i=k%width
    const a=x[k]-x[i],b=x[k+1]-x[i+1],c=x[k+2]-x[i+2]
    const d=a*a+b*b+c*c,limit=strip[k]*1.003
    if(d<limit*limit)continue
    const s=1-limit/Math.sqrt(d)
    x[k]-=a*s;x[k+1]-=b*s;x[k+2]-=c*s
  }
}

function relax(x,edges,mass,compliance,reverse){
  const end=reverse?-4:edges.length
  for(let k=reverse?edges.length-4:0;k!==end;k+=reverse?-4:4){
    const i=edges[k],j=edges[k+1]
    const a=x[i]-x[j],b=x[i+1]-x[j+1],c=x[i+2]-x[j+2]
    const d=Math.sqrt(a*a+b*b+c*c+1e-15)
    const correction=(1-edges[k+2]/d)/(mass[i]+mass[j]+compliance*edges[k+3])
    const s=mass[i]*correction,t=mass[j]*correction
    x[i]-=a*s;x[i+1]-=b*s;x[i+2]-=c*s
    x[j]+=a*t;x[j+1]+=b*t;x[j+2]+=c*t
  }
}

function slide(x,k,volumes,guide){
  let a=x[k],b=x[k+1],c=x[k+2]
  for(let j=0;j<volumes.length;j+=8){
    const dx=volumes[j+3],dy=volumes[j+4],dz=volumes[j+5]
    let u=a-volumes[j],v=b-volumes[j+1],w=c-volumes[j+2]
    const d=Math.min(1,Math.max(0,(u*dx+v*dy+w*dz)*volumes[j+6]))
    u-=d*dx;v-=d*dy;w-=d*dz
    const r=volumes[j+7],s=u*u+v*v+w*w
    if(s>=r*r)continue
    // On a fast turn a capsule may have swept through the sample.
    // Bias the contact toward the side the pattern is attached to.
    const ax=guide[k]-volumes[j],ay=guide[k+1]-volumes[j+1],az=guide[k+2]-volumes[j+2]
    const along=Math.min(1,Math.max(0,(ax*dx+ay*dy+az*dz)*volumes[j+6]))
    const qx=ax-along*dx,qy=ay-along*dy,qz=az-along*dz
    const scale=.62*r/Math.sqrt(qx*qx+qy*qy+qz*qz+1e-9)
    const hx=u+scale*qx,hy=v+scale*qy,hz=w+scale*qz
    const amount=Math.min(.032,r-Math.sqrt(s))/Math.sqrt(hx*hx+hy*hy+hz*hz+1e-12)
    a+=hx*amount;b+=hy*amount;c+=hz*amount
  }
  x[k]=a;x[k+1]=b;x[k+2]=c
}

export class Mantle {
  constructor(rig,material=M.crest,scale=1){
    this.rig=rig;this.scale=scale
    Object.assign(this,pattern(rig.model.geo,material))
    // Constraints and collisions run in metres in world space. Keep the
    // undeformed surface in the body frame for binding to the original UVs.
    const cut=this.rest.map(x=>x*scale)
    this.constraints=weave(cut)
    this.edges=weave(cut,true)
    this.strips=lengths(cut)
    this.x=triplets()
    this.old=triplets()
    this.v=triplets()
    this.pose=triplets()
    this.before=triplets()
    this.local=triplets()
    this.mass=triplets()
    this.height=triplets()
    this.volumes=new Float64Array(8*8)
    this.intermediate=new Float64Array(8*8)
    this.previous=new Float64Array(8*8)
    for(let k=0;k<=last;k+=3){
      this.height[k]=Math.floor(k/width)/(rows-1)
      this.mass[k]=smooth(0,.204,this.height[k])
    }
    this.start=rig.stage.rig(count)
    rig.stage[material===M.raven?'shroud':'drape']=[rig.item.skin,this.start,columns,rows]
  }

  // The seven authored trail joints give the cloth a pose to relax toward.
  // They handle large changes in silhouette such as clearing the saddle.
  target(){
    const {rig,skin,rest,pose}=this
    const matrix=rig.skeleton.boneMatrices
    for(let k=0;k<=last;k+=3){
      left.fromArray(rest,k);right.copy(left)
      left.applyMatrix4(basis.fromArray(matrix,skin[k]))
      right.applyMatrix4(basis.fromArray(matrix,skin[k+1]))
      left.lerp(right,skin[k+2]).applyMatrix4(rig.item.world).toArray(pose,k)
    }
  }
  capsule(slot,r){
    const k=slot*8
    left.toArray(this.volumes,k)
    right.sub(left).toArray(this.volumes,k+3)
    this.volumes[k+6]=1/Math.max(.00001,right.lengthSq())
    this.volumes[k+7]=r*this.scale
  }
  colliders(ride){
    const rig=this.rig
    rig.point('neck',left);rig.point('spine',right)
    this.capsule(0,.189)
    rig.point('pelvis',left);rig.point('spine',right)
    this.capsule(1,.209)
    rig.point('thigh.L',left);rig.point('calf.L',right)
    this.capsule(2,.146)
    rig.point('thigh.R',left);rig.point('calf.R',right)
    this.capsule(3,.146)
    rig.point('scabbard',left)
    rig.point('scabbard',right,origin.set(-.308,-.716,.703))
    this.capsule(4,.066)
    for(let i=0;i<3;i++){
      const z=i===0?.297:i===1?.524:.842
      const y=i===0?.827:i===1?.815:.466
      const extent=i<2?.272:.081
      left.set(-extent,y,z).applyMatrix4(rig.item.world)
      right.set(extent,y,z).applyMatrix4(rig.item.world)
      this.capsule(5+i,(i<2?.236:.401)*ride)
    }
  }


  simulate(dt,t,g,m){
    const {x,old,v,pose,before,height,mass,volumes}=this
    const ride=m.shift?smooth(.35,.81,m.shift.v):Number(m.mounted)
    const moving=m.moving||0
    const n=Math.max(1,Math.ceil(dt*104)),step=dt/n,rate=1/step
    const wet=g.wet||0,storm=g.storm||0
    const gust=(1+.39*Math.sin(t*2.694)+.272*Math.sin(t*1.163))*(1.76+storm*4.61)
    const flow=gust*(1.-.34*wet)
    const land=g.world?.land
    const loose=m.dead&&!m.unbound?.31:m.shift?.63:1
    this.previous.set(volumes)
    this.colliders(ride)
    // Transform the excess displacement into the new body frame when a
    // sharp input or a transition moves the guide faster than the solver.
    for(let i=width;i<=last;i+=3){
      const a=pose[i]-before[i]-v[i]*dt
      const b=pose[i+1]-before[i+1]-v[i+1]*dt
      const c=pose[i+2]-before[i+2]-v[i+2]*dt
      const limit=(1.76+3.74*height[i])*dt
      const d2=a*a+b*b+c*c
      if(d2>limit*limit){
        const w=1-limit/Math.sqrt(d2)
        v[i]+=a*w/dt;v[i+1]+=b*w/dt;v[i+2]+=c*w/dt
      }
    }
    for(let s=1;s<=n;s++){
      old.set(x)
      const p=s/n
      const contact=this.intermediate
      for(let i=0;i<volumes.length;i+=8){
        for(let j=i;j<i+8;j++)contact[j]=this.previous[j]*(1-p)+volumes[j]*p
        const a=contact[i+3],b=contact[i+4],c=contact[i+5]
        contact[i+6]=1/Math.max(.00001,a*a+b*b+c*c)
      }
      for(let row=0;row<rows;row++){
        const start=row*width,f=height[start]
        const a=t*3.681-5.76*f,roll=Math.sin(a+.336)
        const resistance=1./(1.+step*(6.41+4.68*wet+2.4*ride+9.*(1-f)))
        const k=(32+ride*44+moving*19+316*(1-f)**3)/loose
        const limit=loose*(.035+f*(.183+.144*moving+.033*storm))
        const windX=flow*(.71+.596*roll)
        const windY=flow*(.229+ride*.221)*Math.sin(1.74*a)-9.81*(.937+.22*wet)
        const windZ=flow*(.507+.411*Math.cos(a))
        for(let i=start;i<start+width;i+=3){
          const dx=pose[i]-before[i],dy=pose[i+1]-before[i+1],dz=pose[i+2]-before[i+2]
          const qx=before[i]+p*dx,qy=before[i+1]+p*dy,qz=before[i+2]+p*dz
          if(!row){x[i]=qx;x[i+1]=qy;x[i+2]=qz;continue}
          const edge=(i-start)*2/(width-3)-1
          const pressure=1.+.451*edge*roll
          // Drag is relative to the travelling garment. Inertia and wind
          // still act in world space, so cloth trails a quick stop or turn.
          const take=(1-resistance)/dt
          x[i]+=step*(v[i]*resistance+dx*take+step*(k*(qx-x[i])+windX))
          x[i+1]+=step*(v[i+1]*resistance+dy*take+step*(k*(qy-x[i+1])+windY*pressure))
          x[i+2]+=step*(v[i+2]*resistance+dz*take+step*(k*(qz-x[i+2])+windZ*pressure))
          const u=x[i]-qx,w=x[i+1]-qy,b=x[i+2]-qz,d2=u*u+w*w+b*b
          if(d2>limit*limit){
            const correction=limit/Math.sqrt(d2)
            x[i]=qx+correction*u;x[i+1]=qy+correction*w;x[i+2]=qz+correction*b
          }
        }
      }
      for(let pass=0;pass<7;pass++){
        if((pass&1)===0)tether(x,this.strips)
        relax(x,this.constraints,mass,rate*rate,!!((pass+s)&1))
        if(pass===2||pass===4){
          for(let i=width*2;i<=last;i+=3){
            slide(x,i,contact,pose)
            if(land&&x[i+1]<m.y+.86)x[i+1]=Math.max(x[i+1],land.floor(x[i],x[i+2])+.041)
          }
        }
      }
      // A final inextensible weave pass takes up stretch without
      // flattening longer folds or retensioning diagonal springs.
      for(let j=0;j<2;j++){
        relax(x,this.edges,mass,rate*rate,false)
        relax(x,this.edges,mass,rate*rate,true)
      }
      // Reconstruct velocities after projection. Bound kinetic energy on
      // discontinuities such as a stagger interrupted by a finishing blow.
      for(let i=0;i<=last;i+=3){
        const a=x[i]-old[i],b=x[i+1]-old[i+1],c=x[i+2]-old[i+2]
        const gain=Math.min(rate,22/Math.sqrt(a*a+b*b+c*c+1e-15))
        v[i]=a*gain;v[i+1]=b*gain;v[i+2]=c*gain
      }
    }
  }

  write(){
    const {rig,x,inverse,local,start}=this
    inv.copy(rig.item.world).invert()
    for(let k=0;k<=last;k+=3)origin.fromArray(x,k).applyMatrix4(inv).toArray(local,k)
    // Each transform carries fine relief and embroidery from the undeformed
    // pattern into the tangent frame of one simulated point. The previous
    // palette is retained for temporal reconstruction and motion vectors.
    for(let i=0;i<count;i++){
      frame(local,i*3,change).multiply(inverse[i]).toArray(rig.stage.bones,(start+i)*16)
    }
  }

  update(game,man){
    const t=game.visualTime,dt=t-this.time
    this.target()
    const a=this.pose,b=this.before
    const movement=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
    if(dt===0&&movement<1e-15&&a[last]===b[last]&&a[last+1]===b[last+1]&&a[last+2]===b[last+2])return
    if(!(dt>0&&dt<.117&&movement<1.916)){
      this.x.set(a);this.v.fill(0)
      this.colliders(Number(man.mounted))
    }else this.simulate(dt,t,game,man)
    this.time=t
    this.before.set(a)
    this.write()
  }
}
