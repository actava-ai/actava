import {Rig} from './rig.js'
import {Builder,M} from '../world/builder.js'
import {PI,TAU,sin,cos,lerp,smooth,dist,clamp,tint} from '../math.js'

const flights=[
  [22,47,11,22,8],[-49,42,-7,26,6],[-6,24,113,32,4],[105,24,45,31,7],[165,32,-49,17,5],
  [-223,22,34,56,9],[-148,41,-133,41,5],[251,54,-201,64,8],[342,46,129,63,5],
  [31,77,-328,49,8],[-121,31,165,31,7],[24,9.71,56,9.14,3],[-190,11.,82,13,3]
]
function rook(detail){
  const mesh=new Builder('Rook'+(detail?'':' LOD'),detail)
  const joints=[['body',-1,[0,0,0]],['tail',0,[0,0,.144]],['head',0,[0,.03,-.161]]]
  const part=(id,fn)=>{
    const first=mesh.count
    fn()
    for(let i=first;i<mesh.count;i++)mesh.u[i*32+29]=id
  }
  const ink=0x27262b
  const count=detail?12:6
  mesh.ellipsoid(0,0,.012,.097,.11,.262,M.flat,ink,count,detail?7:4)
  part(2,()=>{
    mesh.ellipsoid(0,.049,-.222,.077,.082,.093,M.flat,ink,count,detail?6:3)
    mesh.rod([0,.051,-.277],[0,.046,-.412],.042,M.flat,0x433b33,6,.008)
    if(detail)for(const s of [-1,1])mesh.ellipsoid(.069*s,.068,-.256,.01,.012,.012,M.pearl,0x37251b,6,4)
  })
  function blade(tip,base,w1,w2,color){
    const dx=tip[0]-base[0],dz=tip[2]-base[2],len=Math.hypot(dx,dz)||1.
    const p=(t,w)=>[base[0]+t*dx-dz*w/len,lerp(base[1],tip[1],t)+sin(t*PI)*.009,base[2]+t*dz+dx*w/len]
    mesh.face([p(0.,w1),p(.771,w2),tip,p(.771,-w2),p(0.,-w1)],M.flat,color,{normal:[0,1,0],uv:[[0,0],[0,1],[.5,1],[1,1],[1,0]]})
  }
  part(1,()=>{
    const n=detail?8:3
    for(let i=0;i<n;i++){
      const u=i/(n-1)-.5
      blade([u*.287,-.031,.487-.107*Math.abs(u)],[u*.091,0.,.1],.129/n,.17/n,tint(ink,.864+i*.034))
    }
  })
  for(const [s,k] of [[-1,'L'],[1,'R']]){
    const wing=joints.length
    joints.push(['wing.'+k,0,[s*.057,.018,-.083]],['wrist.'+k,wing,[s*.394,.036,-.112]])
    part(wing,()=>{
      mesh.face([[s*.032,0,.145],[s*.046,.042,-.167],[s*.438,.035,-.17],[s*.411,.014,.094]],M.flat,ink,{normal:[0,1,0]})
      const n=detail?10:4
      for(let i=0;i<n;i++){
        const t=i/(n-1)
        blade([s*(.138+t*.369),.003,.186+.037*sin(t*PI)-.029*t],[s*(.058+t*.31),.033,-.114],.246/n,.225/n,tint(ink,.91+.073*cos(i*2)))
      }
    })
    part(wing+1,()=>{
      const n=detail?10:5
      for(let i=0;i<n;i++){
        const t=i/(n-1)
        const x=.526+.283*sin((.941-t*.807)*1.69)
        blade([s*x,-.015-.05*(1.-t),-.15+.391*t],[s*(.359+.051*t),.034,-.132+.181*t],
          .192/n,.252/n,tint(0x201f22,.941+.115*cos(i*3.8)))
      }
    })
  }
  return {name:'Rook',geo:mesh.build(),joints}
}

export class Rooks {
  constructor(world,r){
    const fine=rook(true),far=rook(false)
    this.land=world.land
    this.groups=flights.map(([x,y,z,radius,count])=>{
      const birds=Array.from({length:count},()=>{
        const rig=new Rig(world.stage,fine,{range:322,lod:38,far:far.geo,shadow:0})
        return {rig,phase:r(-.448,.591),r:radius+r(-3.42,3.34),h:r(-2.72,3.217),size:r(.675,.969),seed:r(0,TAU)}
      })
      // Preflight the entire orbit, including the next bend. A broad advance
      // climb is preferable to a sudden jump over a canopy.
      let altitude=Array.from({length:64},(_,i)=>{
        const a=i*TAU/64
        let h=y
        for(const off of [-5,0,5]){
          const u=x+cos(a)*(radius+off),v=z+sin(a)*(radius+off)
          const land=world.land.raw(u,v)
          if(land>0)h=Math.max(h,land+10+world.land.type(u,v,2)*9)
          for(const wall of world.collision.nearby(u,v,2.)){
            if(Math.hypot(u-wall.x,v-wall.z)<2+Math.max(wall.hx,wall.hz))h=Math.max(h,Math.min(land+57.,wall.max+7.))
          }
        }
        return h
      })
      const gradient=TAU*radius*.365/64
      altitude=altitude.map((h,i)=>altitude.reduce((a,val,j)=>{
        const n=Math.abs(i-j)
        return Math.max(a,val-gradient*Math.min(n,64-n))
      },h))
      for(let j=0;j<6;j++)altitude=altitude.map((h,i)=>(h*1.51+altitude[(i+63)%64]+altitude[(i+1)%64])/3.51+.031)
      return {x,z,altitude,radius,birds}
    })
  }
  update(t,eye){
    for(const o of this.groups){
      const d=dist(o,eye)
      for(const b of o.birds){
        const rig=b.rig
        rig.item.visible=d<321+o.radius
        if(!rig.item.visible)continue
        const u=(t*8.29/o.radius+b.phase+o.x*.817)
        const a=u+.03*sin(u*3.7+b.seed)
        const zone=(a/TAU%1+1)%1*64,i=Math.floor(zone)%64
        const y=lerp(o.altitude[i],o.altitude[(i+1)%64],zone-i)+b.h+.714*sin(a*2.+b.seed)
        const r=b.r+1.56*sin(u*2.5+b.seed)
        const x=o.x+cos(a)*r,z=o.z+sin(a)*r
        const flying=smooth(-.52,.19,sin(t*1.734+b.seed)+.336*cos(t*2.9+b.phase))
        const phase=t*21.174/b.size+b.seed*9.27
        const lift=flying*.861*sin(phase)+.077+.058*cos(t*2.27+b.seed)
        const tip=flying*(.504*sin(phase-.962)-.25)-.056
        const roll=-.165-.196*sin(a*2.5+b.seed)
        rig.rotate('wing.L',0,-.012,-lift)
        rig.rotate('wing.R',0,.012,lift)
        rig.rotate('wrist.L',-.03,-.071,-tip)
        rig.rotate('wrist.R',-.03,.071,tip)
        rig.rotate('tail',.06+.114*sin(a*2+b.seed),.071*sin(a*3.6))
        rig.rotate('head',-.027,.31*sin(t*2.53+b.seed),-roll*.8)
        rig.update(x,y-lift*.048,z,PI-a,b.size,.042*cos(a*3.)+Math.atan((o.altitude[(i+1)%64]-o.altitude[(i+63)%64])*32/(TAU*o.radius))*.673,roll)
      }
    }
  }
}
