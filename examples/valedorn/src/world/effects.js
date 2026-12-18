import {bladeSpan} from '../watch.js'
import {Frost} from './frost.js'
import {signals} from './watchfires.js'
import {Tracks,winter,bootPrint} from './snowfall.js'
import {spray} from './fountain.js'
import {Embers} from './embers.js'
import {stroke} from '../game/lightning.js'
import {Rooks} from '../actors/rooks.js'
import {V,cos,sin,hypot,dist,clamp,lerp,PI,TAU,random,smooth,sat} from '../math.js'

const frac=v=>v-Math.floor(v)
const dust=[.512,.358,.231],mist=[.662,.781,.811],steam=[.29,.278,.247],sunlit=[1.638,.781,.163]
const hearth=[1.749,.64,.063],flame=[3.39,1.683,.328],spark=[8.,2.8,.376],steel=[4.213,6.287,8.]
const rimeDust=[.67,.821,.937]
const autumn=[[.449,.171,.024],[.791,.319,.027],[.596,.284,.079],[.64,.39,.122]]
const two=V(),three=V()
const axis=V(0,0,-.31),tip=V(0,0,-1.109),longTip=V(0,0,-bladeSpan)
const sampleEnd=V(),sampleAxis=V(),backEnd=V(),backAxis=V()
function curve(a,b,c,d,t,out){
  const t2=t*t,t3=t2*t
  return out.copy(a).multiplyScalar(.5*(-t3+2*t2-t))
    .addScaledVector(b,.5*(3*t3-5*t2+2)).addScaledVector(c,.5*(-3*t3+4*t2+t))
    .addScaledVector(d,.5*(t3-t2))
}
export class Effects {
  constructor(game,company){
    this.game=game
    this.company=company
    this.data=new Float32Array(16*4096)
    this.count=0
    this.active=[]
    this.blades=new Map()
    this.r=random(7492)
    this.fire=new Embers(game)
    this.frost=new Frost(game)
    this.tracks=new Tracks()
    this.flock=new Rooks(game.world,this.r)
    this.leaves=Array.from({length:82},(_,i)=>({x:this.r(-18,18),z:this.r(-18,18),h:this.r(),a:this.r(0,6),speed:this.r(.61,1.31),r:this.r(.026,.061),color:this.r.pick(autumn)}))
    this.fleck=Array.from({length:197},()=>({x:this.r(-11,11),z:this.r(-11,11),h:this.r(-6,5),a:this.r(0,6),s:this.r(.004,.016)}))
    game.env.effects=this
  }
  pack(x,y,z,kind,ux,uy,uz,seed,vx,vy,vz,t,r,g,b,alpha){
    if(alpha<=.002||this.count>=4096)return
    const a=this.data
    let k=this.count++*16
    a[k++]=x;a[k++]=y;a[k++]=z;a[k++]=kind
    a[k++]=ux;a[k++]=uy;a[k++]=uz;a[k++]=seed
    a[k++]=vx;a[k++]=vy;a[k++]=vz;a[k++]=t
    a[k++]=r;a[k++]=g;a[k++]=b;a[k]=alpha
  }
  point(kind,x,y,z,w,h,c,opacity,seed=0,t=0,light=1){
    this.pack(x,y,z,kind,w,0,0,seed,0,h,0,t,c[0]*light,c[1]*light,c[2]*light,opacity)
  }
  burst(x,y,z,style,color,count,spread,elevation,grav,life,radius,alpha=1){
    const r=this.r
    for(let i=0;i<count;i++){
      const k=r(.473,1.33),a=r(0,TAU)
      this.active.push({x,y,z,style,color,vx:sin(a)*k*spread,vy:r(.274,1.17)*elevation,vz:cos(a)*k*spread,g:grav,
        die:life*r(.57,1.35),t:0,r:radius*r(.714,1.276),alpha:alpha*r(.61,1.064),seed:r(0,5.1)})
    }
  }
  event(e){
    const {game:g}=this
    const p=g.player,land=g.world.land
    const x=e.x,z=e.z,y=e.y||land.floor(x,z)
    const r=this.r
    if(e.type==='warp'){this.active.length=0;this.blades.clear();this.tracks.clear();return}
    this.frost.event(e,this)
    if(e.type==='impact'||e.type==='tread'){
      const heavy=e.type==='impact'
      this.burst(x,y+.133,z,0,dust,heavy?51:6,heavy?5.13:1.83,heavy?1.52:1.11,0,heavy?1.08:.628,heavy?.779:.37,heavy?.58:.284)
      if(heavy)this.burst(x,y+.18,z,7,autumn[1],32,4.1,3.6,5.4,1.64,.069)
    }
    if(e.type==='signal'){
      this.burst(x,y+1.477,z,3,spark,47,1.91,4.33,4.811,.916,.019,.941)
      this.burst(x,y+1.467,z,4,sunlit,87,1.119,4.63,1.991,1.744,.049,.991)
      this.burst(x,y+1.524,z,4,flame,4,.37,1.61,.741,.262,.831,.497)
    }
    if(e.type==='smith'){
      this.burst(x,y+.017,z,3,spark,23+e.blow%3*4,2.414,1.742,9.81,.318,.009)
      this.burst(x,y+.036,z,4,spark,2,.37,.48,3.244,.091,.113,.702)
      this.burst(x,y+.046,z,0,steam,3,.183,.573,0,.61,.213,.133)
    }
    if(e.type==='petals'){
      this.burst(x,y+.714,z,7,[.709,.039,.017],11,.427,.664,2.72,.84,.026)
      this.burst(x,y+.766,z,4,sunlit,8,.213,.694,.51,.64,.019,.93)
    }
    if(e.type==='horn'||e.type==='slain'){
      this.burst(x,y+1.11,z,4,spark,93,1.26,2.46,1.39,2.34,.055,.954)
    }
    if(e.type==='hit'||e.type==='block'||e.type==='parry'){
      const atPlayer=hypot(p.x-x,p.z-z)<.3
      const u=x-(atPlayer?sin(p.yaw)*.69:0),v=z-(atPlayer?cos(p.yaw)*.69:0)
      const parry=e.type==='parry'
      const col=parry?steel:spark
      this.burst(u,y+1.183,v,3,col,parry?49:22,3.71,3.21,12.4,.341,.014)
      this.burst(u,y+1.189,v,4,col,3,.42,1.6,9,.117,.247,.839)
      this.burst(u,y+1.041,v,0,dust,3,.58,.42,0,.498,.208,.332)
    }
    if(e.type==='kingStep'){
      const a=bootPrint(g.king)
      this.tracks.record(a.x,a.z,a.yaw,false,g.visualTime,g.rain)
      this.burst(a.x,g.world.land.floor(a.x,a.z)+.041,a.z,0,rimeDust,5,.611,.972,2.169,.534,.177,.339)
    }
    if(e.type==='hoof'||e.type==='step'||e.type==='dodge'){
      const horse=e.type==='hoof'
      const k=horse?e:bootPrint(p)
      const low=land.floor(k.x,k.z)
      const slick=low<.067||land.ceiling(k.x,k.z)<low+.31&&(g.rain>.23||g.wet>.791&&land.type(k.x,k.z)>.79)
      if(winter(low,k.z)>.26){
        this.tracks.record(k.x,k.z,horse?g.horse.yaw:k.yaw,horse,g.visualTime,g.rain)
        this.burst(k.x,low+.039,k.z,0,[.781,.844,.969],horse?4:3,.44,.732,1.77,.447,horse?.2:.147,horse?.347:.223)
        this.burst(k.x,low+.071,k.z,4,[.774,.897,.991],horse?8:4,.66,.89,9.81,.264,.019,.617)
      }else if(slick){
        this.burst(k.x,low+.029,k.z,3,mist,horse?5:3,.657,horse?2.1:1.34,11.6,.172,.009,.787)
      }else{
        this.burst(k.x,low+.037,k.z,0,dust,horse?3:1,.369,.772,0,.52,horse?.194:.182,horse?.26:.126)
      }
    }
    if(e.type==='drink'||e.type==='treasure'||e.type==='bell'){
      this.burst(x,y+(e.type==='bell'?2.14:1.319),z,4,sunlit,29,.961,1.9,1.165,.976,.054,.691)
    }
  }
  weather(t,eye){
    const {game:g}=this
    const light=.18+.914*g.day
    if(g.bolt&&g.flash>.066){
      if(this.strike!==g.bolt){
        this.strike=g.bolt
        this.lines=stroke(g.bolt)
      }
      const age=g.time-g.bolt.start
      for(const {a,b,energy} of this.lines){
        const width=clamp(.00146*g.bolt.path,.37,.79)*Math.sqrt(energy)
        const opacity=energy*(1-smooth(.113,.33,age))
        this.pack(a.x,a.y,a.z,10,width,energy,0,0,b.x,b.y,b.z,age,1.78,2.82,4.04,opacity)
      }
    }
    const autumnAir=1.-winter(eye.y,eye.z)
    const air=(1.-g.storm*.89)*autumnAir
    const wrap=(x,l)=>(frac(x/l+.5)-.5)*l
    for(const o of this.leaves){
      const x=eye.x+wrap(o.x-eye.x+t*o.speed,32)+.713*cos(t+o.a)
      const z=eye.z+wrap(o.z-eye.z+t*.316,32)+sin(t*1.63+o.a)*.171
      const age=frac(o.h+t*.126*o.speed)
      const y=g.world.land.floor(x,z)+(1.-age)*10.763+.12*cos(o.a+t*3.)
      if(g.world.land.ceiling(x,z)>y)continue
      const d=hypot(x-eye.x,z-eye.z,y-eye.y)
      const op=smooth(15,9,d)*smooth(.21,2.51,d)*smooth(1.,.88,age)*smooth(0,.166,age)
      this.point(7,x,y,z,o.r,o.r*1.41,o.color,op*.975*autumnAir,o.a,age,light)
    }
    for(const o of this.fleck){
      const x=eye.x+wrap(o.x-eye.x+t*.28,21)+.17*cos(t+o.a)
      const z=eye.z+wrap(o.z-eye.z+t*.146,21)+.061*sin(t*3.+o.a)
      const y=eye.y+wrap(o.h-eye.y+t*.09,10)+.11*sin(t*2.41+o.a)
      const d=hypot(x-eye.x,z-eye.z,y-eye.y)
      const op=smooth(9.,5,d)*smooth(.34,1.4,d)*(.37+.34*sin(t*.783+o.a))*air
      const w=o.s*(g.day<.37?2.73:1.8)
      this.point(4,x,y,z,w,w,sunlit,op,o.a,0,g.day<.37?2.6:1.)
    }
    for(const [x,y,z] of g.world.smoke){
      const d=hypot(x-eye.x,z-eye.z)
      if(d>257)continue
      const density=smooth(262,147,d)*(.166+g.storm*.086)
      for(let j=0;j<12;j++){
        const age=frac((j/12+t*.093+x*2.1))
        const k=age*11.
        const dx=age*(2.01+age*3.+g.storm*7)+sin(t*.72+z+k*.81)*age
        const w=.54+age*2.04
        const weight=(1-age)*smooth(0,.068,age)
        this.point(1,x+dx,y+k,z+sin(k*.76+x)*age,w,w*1.246,steam,density*weight,z*.31+j,age,light)
      }
    }
    for(const {p:[x,y,z],size,covered,source,signal,mask} of g.world.fires){
      if(signal!=null)continue
      const exposure=(1.-(source?.fade||0))*(1.-(mask||0))**2
      if(exposure<.015||hypot(eye.x-x,eye.z-z)>91)continue
      if(!covered)for(let j=0;j<9;j++){
        const age=frac(t*.257+(j+.716)/9)
        const w=size*(.343+.845*age)
        this.point(1,x+age*age*1.51+age*.246*sin(t+j),y+age*3.873,z,w,w*1.449,steam,(1-age)*.23*exposure,j,age,.55*light)
      }
      this.point(4,x,y+.271*size,z,1.194*size,1.267*size,hearth,(.154+.021*cos(19*t+x))*exposure)
      for(let j=0;j<6;j++){
        const v=j/6,n=j*.327+x
        const u=t*(3.+1.3*v)+j*16
        const dx=sin(j*13)*.298*size,dz=cos(j*13)*.236*size
        const h=size*(.357+.142*sin(t*18+v*TAU)+.187*cos(t*7.4+n*8.3)+.141)
        this.point(2,x+dx+.07*sin(u),y+h*.67,z+dz,(.386+.029*sin(u))*size,h,flame,.83*exposure,n,frac(u/6))
        const age=frac(t*.931+v),w=(1.-age)*.025
        this.point(4,x+dx+age*.337,y+age*1.644*size,z+dz+.089*sin(j+t*4),w,w*1.8,spark,(1.-age)*exposure)
      }
    }
  }

  update(eye){
    const {game:g}=this
    this.count=0
    const t=g.visualTime
    const dt=clamp(t-(this.time??0),0,.07)
    this.time=t
    signals(this,eye,t)
    this.weather(t,eye)
    spray(this,eye,t)
    this.flock.update(t,eye)
    this.fire.update(this,t)
    this.frost.update(this,t)
    for(const bud of g.world.redwort){
      if(g.picked.has(bud.slot))continue
      const d=Math.hypot(eye.x-bud.x,eye.z-bud.z)
      if(d>19.)continue
      for(let j=0;j<4;j++){
        const phase=bud.x*37+j*3.751
        const alpha=(1.-smooth(9.,19.,d))*(.32+.49*Math.pow(.5+.5*sin(t*3.+phase),3.))
        const a=phase+t*(.77+.261*j)
        const y=bud.y+bud.h*(.831+.239*cos(2.139*t+phase))
        const w=.047+.018*cos(t*3.956+phase)
        this.point(4,bud.x+.361*cos(a),y,bud.z+.241*sin(a),w,w,sunlit,alpha,0.,0.,1.73)
      }
    }
    for(const m of [g.player,g.king,...g.enemies]){
      if(m===g.king&&!m.visible)continue
      if(m.deadTime>1||dist(m,eye)>36)continue
      const rig=m===g.player?this.company.hero:m.rig
      if(!rig)continue
      const a=m.action
      const p=a?.contact===undefined?1.:a.t/a.duration-a.contact
      const cutting=p>-.18&&p<.16
      if(cutting&&dt){
        if(!this.blades.has(m))this.blades.set(m,[])
        const history=this.blades.get(m)
        const end=rig.point('blade',V(),m===g.king?longTip:tip)
        const start=rig.point('blade',V(),axis)
        history.push({end,axis:end.clone().sub(start),when:t,action:a})
      }
      const history=this.blades.get(m)
      if(!history)continue
      while(history.length&&t-history[0].when>.129)history.shift()
      for(let i=1;i<history.length;i++){
        const f=history[i-1],q=history[i]
        if(q.action!==f.action)continue
        const previous=history[i-2]?.action===f.action?history[i-2]:f
        const after=history[i+1]?.action===f.action?history[i+1]:q
        const length=q.end.distanceTo(f.end)
        if(length>1.73)continue
        const pieces=clamp(Math.ceil(length/.123),1,8)
        const speed=smooth(1.13,7.31,length/Math.max(.001,q.when-f.when))
        const fade=u=>.176*smooth(.128,.0,t-u)*speed
        let alpha=fade(f.when)
        backEnd.copy(f.end);backAxis.copy(f.axis)
        for(let k=1;k<=pieces;k++){
          const u=k/pieces
          curve(previous.end,f.end,q.end,after.end,u,sampleEnd)
          curve(previous.axis,f.axis,q.axis,after.axis,u,sampleAxis)
          const next=fade(lerp(f.when,q.when,u))
          this.pack(backEnd.x,backEnd.y,backEnd.z,6,backAxis.x,backAxis.y,backAxis.z,alpha,
            sampleAxis.x,sampleAxis.y,sampleAxis.z,0,sampleEnd.x,sampleEnd.y,sampleEnd.z,next)
          alpha=next
          backEnd.copy(sampleEnd);backAxis.copy(sampleAxis)
        }
      }
    }
    let count=0
    for(const p of this.active){
      p.t+=dt
      if(p.t>=p.die)continue
      const age=p.t/p.die
      p.x+=p.vx*dt;p.z+=p.vz*dt
      p.vy-=p.g*dt;p.y+=p.vy*dt
      if(p.g>1&&p.y<g.world.land.floor(p.x,p.z))continue
      const alpha=p.alpha*(1-age)
      const r=p.r*(p.style===0?.24+age*1.7:1.-age*.48)
      const c=p.color
      if(p.style===3)this.pack(p.x,p.y,p.z,3,r,0,0,p.seed,p.vx*.019,p.vy*.019,p.vz*.019,age,c[0],c[1],c[2],alpha)
      else this.point(p.style,p.x,p.y,p.z,r,r,c,alpha,p.seed,age)
      this.active[count++]=p
    }
    this.active.length=count
  }
}
