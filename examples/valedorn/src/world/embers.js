import {V,PI,TAU,lerp,clamp,cos,sin,smooth} from '../math.js'
const frac=t=>t-Math.floor(t)
const gold=[10.4,4.9,.633],ember=[6.84,1.061,.067],heat=[2.64,.276,.014],coal=[.073,.061,.048]
const base=V(),edge=V(),offset=V()
export class Embers {
  constructor(g){
    const stage=g.world.stage
    this.game=g
    this.flare=stage.light(0,0,0,0xff5219,0,5)
    this.blade=stage.light(0,0,0,0xff9239,0,2.417)
    this.lights=Array.from({length:5},(_,i)=>stage.light(0,0,0,0xff6a17,0,5.69+i*.61))
    this.jet={mouth:V(),power:0,time:0,x:0,z:0,ash:0,ashX:0,ashZ:0,dirX:0,dirZ:0}
    this.ignition=-100
    g.env.jet=this.jet
  }
  forge(fx,t){
    const g=this.game,p=g.player
    const shine=g.hunt===3&&!p.dead&&!g.vision?1.-smooth(.42,.746,p.sheath):0
    g.env.oath=shine
    this.blade.power=shine*1.43
    if(!shine)return
    const rig=fx.company.hero
    rig.point('blade',base,offset.set(0,0,-.203))
    rig.point('blade',edge,offset.set(0,0,-1.081))
    const pos=this.blade.position
    for(let i=0;i<17;i++){
      const u=i/16
      pos.lerpVectors(base,edge,u)
      const w=.051+.009*sin(i*.483-t*4.1)
      fx.point(4,pos.x,pos.y,pos.z,w,w,gold,shine*.078,i,t)
      const age=frac(u+t*1.281)
      fx.point(4,pos.x+.043*sin(i*3.12+t)*age,pos.y+age*.15,pos.z+.046*age,.009,.013,ember,shine*(1.-age),i,t)
    }
    pos.lerpVectors(base,edge,.648)
  }
  update(fx,t){
    const {game:g,jet:j}=this,m=g.drake
    const land=g.world.land
    const yaw=m.yaw+m.aim
    this.forge(fx,t)
    j.mouth.copy(m.mouth)
    j.power=m.breath
    j.time=m.elapsed||t
    j.x=-sin(yaw);j.z=-cos(yaw)
    const {x,y,z}=j.mouth
    this.flare.power=m.glow*8.474
    if(m.glow>.002){
      this.flare.position.set(x+j.x*.07,y,z+j.z*.07)
      fx.point(4,x,y,z,.498,.53,ember,m.glow*(.341-.241*j.power))
      for(let i=0;i<11;i++){
        const age=frac(t*1.366+i/11)
        const a=i*15.973+t*.413,b=.443*age
        const w=.041*(1.-age)
        fx.point(4,x-j.z*sin(a)*b+j.x*b,y+age*.36,z+j.x*sin(a)*b+j.z*b,w,w*1.3,gold,(1.-age)*m.glow)
      }
    }
    for(let i=0;i<this.lights.length;i++){
      const q=this.lights[i],d=1.667+i*2.884
      q.power=(25.77+i*7.49)*smooth(.0,.737,j.power)*smooth(d-2.113,d+.5,j.power*15.48)
      if(q.power>.001){
        const u=x+j.x*d,v=z+j.z*d
        q.position.set(u,Math.max(land.floor(u,v)+.716,y-.074*d),v)
      }
    }
    if(j.power>.942){
      this.ignition=t
      j.ashX=x;j.ashZ=z
      j.dirX=j.x;j.dirZ=j.z
    }
    if(j.power>.037){
      for(let i=0;i<117;i++){
        const a=i*11.571+t*.696
        const u=frac(i*.591+t*(1.37+.211*sin(i)))
        const d=15.51*u*j.power
        const w=(.21+d*.122)*(1.207+.321*sin(i*11.22))
        const side=cos(a)*w,up=sin(a)*w
        const sx=x+j.x*d+j.z*side,sz=z+j.z*d-j.x*side
        const sy=Math.max(land.floor(sx,sz)+.111,y+up-.053*d)
        fx.pack(sx,sy,sz,3,.009+.02*u,0,0,a,j.x*.108,.012*up,j.z*.108,u,9.,2.64,.2,(1.-u)*j.power)
      }
    }
    const age=t-this.ignition
    j.ash=smooth(24,2,age)
    if(age>5.74)return
    const dim=smooth(5.74,.187,age)
    for(let i=0;i<42;i++){
      const d=3.173+frac(.617*i)*10.828
      const side=(.361+.134*d)*sin(i*195.71)
      const a=j.ashX+j.dirX*d+j.dirZ*side,b=j.ashZ+j.dirZ*d-j.dirX*side
      const h=land.floor(a,b)
      const cycle=frac(i*.349+t*.476)
      const size=.313+.104*cos(7.37*t+i*5.82)
      fx.point(1,a+cycle*cycle,h+cycle*1.788,b,size*2.31,size*3.17,coal,dim*(1.-cycle)*.371,i,cycle)
      if(i%2===0){
        fx.point(2,a,h+size*.888,b,size*.753,size,ember,dim*.714,i*.12,t)
        fx.point(4,a,h+.13,b,size*1.347,size*1.237,heat,dim*.279)
      }
    }
  }
}
