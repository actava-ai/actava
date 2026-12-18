import {resource} from '../resource.js'
import {king,dialRadius,vigil} from '../watch.js'
import {atlas} from '../world/land.js'
import {PI,TAU,cos,sin,dist,clamp,damp,smooth,random} from '../math.js'
import {merchants,caches,captain} from '../game/adventure.js'
import {camps} from '../game/combat.js'
import {glyph} from './ornament.js'

const ink='#201a12',brass='#ccab66',light='#ffe8ac', ivory='#fdf1d0'
const chartExtent=1152
const on=(node,name,fn,opts)=>node.addEventListener(name,fn,opts)
function circle(c,x,y,r,fill,stroke,w=1){
  c.beginPath();c.arc(x,y,r,0,TAU)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function diamond(c,x,y,r,fill,stroke=ink,w=1.28){
  c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.8,y);c.lineTo(x,y+r);c.lineTo(x-r*.8,y);c.closePath()
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function legend(c,x,y,text,size=13,fill=ivory,anchor='center'){
  c.save()
  c.textAlign=anchor;c.textBaseline='middle'
  c.font='500 '+size+'px Georgia, serif'
  c.strokeStyle='#1d160ee3';c.lineWidth=size*.239
  c.lineJoin='round';c.strokeText(text,x,y)
  c.fillStyle=fill;c.fillText(text,x,y)
  c.restore()
}

export function embellish(world,paper){
  const map=document.createElement('canvas')
  const w=map.width=map.height=2304
  const c=map.getContext('2d')
  c.drawImage(paper,0,0,w,w)
  c.translate(w*.5,w*.5);c.scale(w/chartExtent,w/chartExtent)
  for(const [x,a,b,width] of atlas.bridges){
    c.fillStyle='#f3d290';c.strokeStyle='#634329';c.lineWidth=1.8
    c.fillRect(x-width*.5,a-2,width,b-a+4);c.strokeRect(x-width*.5,a-2,width,b-a+4)
    for(const z of [a,b])for(const k of [-1,1])circle(c,x+width*.5*k,z,1.66,'#835732','#dcb373',.63)
  }
  for(const [x,z,d,width] of atlas.landings){
    c.fillStyle='#96683b';c.strokeStyle='#643f26';c.lineWidth=.92
    c.fillRect(x-width/2,z-d,width,d);c.strokeRect(x-width/2,z-d,width,d)
  }
  // The collision survey supplies exact footprints for towers and outworks.
  const r=random(147)
  for(const b of world.collision.all){
    if(b.tag==='tree'||b.tag==='rock'||b.min>world.land.floor(b.x,b.z)+2||b.max-b.min<3.7)continue
    const fort=b.z< -369&&b.x> -48&&['wall','parapet','arch','rail','tower','tomb'].includes(b.tag)
    if((Math.abs(b.x)>88||b.z>39||b.z<-109)&&!fort&&b.tag!=='mill'&&b.tag!=='antique')continue
    if(b.hx>19&&b.hz>18)continue
    c.save();c.translate(b.x,b.z);c.rotate(-b.yaw)
    if(b.round)circle(c,0,0,b.hx,'#795436','#3e3225',.712)
    else{
      c.fillStyle='#85603e';c.fillRect(-b.hx,-b.hz,2*b.hx,2*b.hz)
      c.fillStyle='#d3a76c';c.fillRect(-b.hx,-b.hz,b.hx*2,.81)
    }
    c.restore()
  }
  // Trace the bridge and the coronation mosaic on the parchment as
  // landmarks in the summit court, even when the duel hides the trail.
  const [zc,xa,xb,sw]=atlas.highBridge
  c.fillStyle='#efcf92'
  c.fillRect(xa,zc-sw*.5,xb-xa,sw)
  c.strokeStyle='#573c25';c.lineWidth=.73
  c.strokeRect(xa,zc-sw*.5,xb-xa,sw)
  for(const q of vigil)circle(c,q.x,q.z,1.137,'#994027','#563d1d',.45)
  circle(c,king.x,king.z,dialRadius,'#bd965e','#81562b',.71)
  circle(c,king.x,king.z,dialRadius-.89,'#e2c48f','#f3d897',.31)
  c.save()
  c.translate(king.x,king.z)
  for(let i=0;i<8;i++){
    c.rotate(PI*.25)
    c.beginPath();c.moveTo(0,i%2?-6:-9.6);c.lineTo(1.,0);c.lineTo(-1.,0)
    c.fillStyle='#936738';c.fill()
  }
  circle(c,0,0,3.81,'#e9c88e','#66421f',.48)
  circle(c,0,0,1.31,'#966232')
  c.restore()
  for(const {x,z,a,w,d} of world.houses){
    c.save();c.translate(x,z);c.rotate(-a)
    c.fillStyle=r.pick(['#885032','#a45f3c','#864e30','#9a5531'])
    c.strokeStyle='#442e19';c.lineWidth=.76
    c.fillRect(-w/2,-d/2,w,d);c.strokeRect(-w/2,-d/2,w,d)
    c.fillStyle='#d3a460';c.fillRect(-w/2,-d/2,w*.43,d)
    c.restore()
  }
  for(const s of world.stalls){
    c.save();c.translate(s.x,s.z);c.rotate(-s.yaw)
    c.fillStyle='#783724';c.fillRect(-2,-1.45,4,3.11)
    c.restore()
  }
  for(const {x,z} of camps)circle(c,x,z,8,'#81432c69','#844c34',.85)
  return map
}
export async function getChart(){
  const data=await resource('./land/chart.jpg')
  if(!data.ok)throw Error('Missing the valley map')
  return createImageBitmap(await data.blob())
}

export class Charts {
  constructor(game,mini,paper){
    this.game=game;this.mini=mini
    mini.width=mini.height=440
    this.pen=mini.getContext('2d',{alpha:true})
    this.map=embellish(game.world,paper)
    this.radius=97
    this.path=[];this.guide=game.objective;this.routeAt=-20
    this.center={x:0,z:0};this.zoom=1
    this.targets=[]
    this.refresh=-1
    this.focus=null
    this.hot=null
    this.indices=[]
    this.stops=atlas.places.map(([name,x,z,type,range],index)=>({name,x,z,type,index,range}))
  }
  updateTrail(){
    const g=this.game,p=g.player,to=g.objective
    if(!to||(g.hunt===2||g.oath===4)&&!g.waypoint){this.path=[];this.guide=null;return}
    if(this.guide===to&&this.routeAt>g.time-.43)return
    if(this.last&&this.guide===to&&dist(p,this.last)<3.1&&this.path.length)return
    this.routeAt=g.time
    this.last={x:p.x,z:p.z}
    this.guide=to
    const route=g.path.find(p,to)
    if(route.length>1&&dist(route.at(-1),to)<4.8)route.push(to)
    this.path=route
  }
  paint(c,x,z,w,h,scale,theta=0){
    c.save()
    c.translate(w*.5,h*.5);c.scale(scale,scale);c.rotate(theta);c.translate(-x,-z)
    c.drawImage(this.map,-576,-576,chartExtent,chartExtent)
    c.restore()
    const u=cos(theta)*scale,v=sin(theta)*scale
    return pt=>[w*.5+(pt.x-x)*u-(pt.z-z)*v,h*.5+(pt.z-z)*u+(pt.x-x)*v]
  }
  trail(c,at,mini=true){
    if(!this.path.length)return
    c.save();c.beginPath()
    c.moveTo(...at(this.game.player))
    const p=this.path
    for(let i=1;i<p.length;i++)c.lineTo(...at(p[i]))
    c.lineCap='round'
    c.setLineDash(mini?[.72,4.69]:[1.45,4.8])
    c.strokeStyle='#4d361ace';c.lineWidth=mini?3.16:4.;c.stroke()
    c.lineWidth=mini?1.81:2.3
    c.strokeStyle=this.game.waypoint?'#b9ebff':'#fff3a3';c.stroke()
    c.restore()
  }
  marks(c,at,mini){
    const g=this.game,p=g.player
    const m=mini?12.74:18
    if(!mini||this.radius<84){
      for(const a of merchants)glyph(c,'vendor',...at(a),m,light)
      for(let i=0;i<caches.length;i++){
        const [x,z]=caches[i]
        if(!g.loot.has(i)&&Math.hypot(p.x-x,p.z-z)<38)glyph(c,'chest',...at({x,z}),m,'#ffe6ae')
      }
    }
    if(!p.mounted&&(!mini||dist(p,g.horse)>this.radius*.069)){
      const [x,y]=at(g.horse)
      circle(c,x,y,m*.64,'#322a20bb',brass,.72)
      glyph(c,'horse',x,y,m*1.08,ivory)
    }
    if(g.oath===4&&g.king.visible)glyph(c,'crown',...at(g.king),1.39*m,'#ff6642','#271711',2.27)
    if(g.hunt===2)glyph(c,'drake',...at(g.drake),1.44*m,'#f04c2b','#271711',2.27)
    for(const e of g.enemies){
      if(e.dead||dist(p,e)>48)continue
      circle(c,...at(e),mini?3.24:4.3,'#d34025','#39110a',1.43)
    }
  }
  objective(c,x,y,r=12,pin=false){
    const color=pin?'#9ce7f9':'#ffcc52'
    diamond(c,x,y,r,'#281c13',ink,2)
    diamond(c,x,y,r-.8,null,color,1.46)
    diamond(c,x,y,r*.562,color,null)
    diamond(c,x,y,r*.271,'#fff4c1',null)
  }
  compass(yaw,dt){
    const {game:g,pen:c}=this,p=g.player
    this.updateTrail()
    const r=Math.max(Math.abs(p.x)-61,Math.abs(p.z+33)-45)
    const goal=g.inCombat?25:43+smooth(11,38,r)*(p.mounted?74:55)
    this.radius=damp(this.radius,goal,4,dt)
    if(this.refresh>0&&g.time-this.refresh<.032&&Math.abs(this.prevYaw-yaw)<.009)return
    this.refresh=g.time
    this.prevYaw=yaw
    const size=220,rad=86,m=110,k=rad/this.radius
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,size,size)
    const rim=c.createLinearGradient(38,17,186,194)
    for(const [t,col] of [[0,'#fae2a2'],[.19,'#977042'],[.36,'#462b1e'],[.49,'#b18a51'],[.75,'#634322'],[1,'#ecd195']])rim.addColorStop(t,col)
    circle(c,m,m,93,'#130f0b',ink,1.5)
    circle(c,m,m,91.63,'#281c13',rim,2.3)
    circle(c,m,m,87.52,'#7c4d2f',rim,1.15)
    c.save()
    circle(c,m,m,rad,'#8d6c41')
    c.clip()
    const at=this.paint(c,p.x,p.z,size,size,k,yaw)
    this.trail(c,at)
    this.marks(c,at,true)
    const shade=c.createRadialGradient(m-6,m-9,18,m,m,rad)
    shade.addColorStop(0,'#f6d39904');shade.addColorStop(.69,'#4c271825');shade.addColorStop(1,'#0d0b09cc')
    c.fillStyle=shade;c.fillRect(0,0,size,size)
    c.restore()
    c.save();c.translate(m,m)
    for(let j=0;j<60;j++){
      const card=j%15===0,major=j%5===0
      c.rotate(TAU/60);c.fillStyle=major?'#ffdf98':'#b9985e'
      c.fillRect(-.38,-90.17,card?1.38:.8,card?5.71:major?3.3:1.66)
      if(card)diamond(c,0,-92,3.9,rim,'#372419',.83)
    }
    c.rotate(yaw)
    const nx=m+sin(yaw)*98,nz=m-cos(yaw)*98
    c.fillStyle='#e7bc6a'
    c.beginPath();c.moveTo(-4,-86);c.lineTo(0,-78);c.lineTo(4,-86);c.fill()
    c.restore()
    legend(c,nx,nz,'N',13,'#ffedb5')
    if(this.guide){
      const [x,y]=at(this.guide)
      const dx=x-m,dz=y-m,d=Math.hypot(dx,dz),s=Math.min(1,78/(d||1))
      if(d>10)this.objective(c,m+dx*s,m+dz*s,10.57,!!g.waypoint)
    }
    c.save();c.translate(m,m);c.rotate(yaw-p.yaw)
    glyph(c,'arrow',0,0,22,ivory,'#21170f',2.26)
    c.restore()
  }
  open(canvas,notify){
    this.canvas=canvas;this.hot=null
    this.notify=notify
    this.center={x:0,z:0}
    this.zoom=1
    this.drag=null
    this.updateTrail()
    on(canvas,'pointerdown',e=>{
      this.drag={x:e.clientX,y:e.clientY,center:{...this.center}}
      canvas.setPointerCapture(e.pointerId)
    })
    on(canvas,'pointermove',e=>{
      const rect=canvas.getBoundingClientRect()
      const x=e.clientX-rect.left,y=e.clientY-rect.top
      if(this.drag){
        const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y
        this.center.x=clamp(this.drag.center.x-dx/this.scale,-440,440)
        this.center.z=clamp(this.drag.center.z-dy/this.scale,-440,440)
        if(Math.hypot(dx,dy)>4)this.drag.moved=true
      }
      this.hot=this.hitTest(x,y)
      canvas.style.cursor=this.drag?'grabbing':this.hot?'pointer':'crosshair'
      this.full()
    })
    on(canvas,'pointerup',e=>{
      if(this.drag&&!this.drag.moved&&e.button===0){
        const rect=canvas.getBoundingClientRect()
        const x=e.clientX-rect.left,y=e.clientY-rect.top
        const point=this.hitTest(x,y)||this.mapPoint(x,y)
        this.setWaypoint(point)
      }
      this.drag=null
      this.full()
    })
    on(canvas,'pointercancel',()=>{this.drag=null})
    on(canvas,'contextmenu',e=>{e.preventDefault();this.setWaypoint(null)})
    on(canvas,'wheel',e=>{
      e.preventDefault()
      const rect=canvas.getBoundingClientRect()
      this.magnify(e.deltaY<0?1.29:.775,e.clientX-rect.left,e.clientY-rect.top)
    },{passive:false})
    this.full()
  }
  hitTest(x,y){
    for(const [pt,u,v,left,right] of this.targets)if(Math.hypot(x-u,y-v)<12||x>left&&x<right&&Math.abs(y-v)<9)return pt
    return null
  }
  mapPoint(x,y){
    return {x:this.center.x+(x-this.w/2)/this.scale,z:this.center.z+(y-this.h/2)/this.scale}
  }
  magnify(factor,x=this.w/2,y=this.h/2){
    const p=this.mapPoint(x,y)
    const before=this.zoom
    this.zoom=clamp(this.zoom*factor,1,9)
    this.center.x=clamp(p.x-(x-this.w/2)/this.scale*before/this.zoom,-448,448)
    this.center.z=clamp(p.z-(y-this.h/2)/this.scale*before/this.zoom,-448,448)
    if(this.zoom===1)this.center={x:0,z:0}
    this.full()
  }
  setWaypoint(to){
    const g=this.game
    let pt=to
    if(to){
      if(Math.abs(to.x)>444||Math.abs(to.z)>444){this.notify('Beyond the valley');return}
      const q=g.path.nearest(to,15)
      if(!q){this.notify('The terrain there is impassable');return}
      pt={...q,name:to.name||'Custom marker'}
    }
    g.waypoint=pt
    this.updateTrail()
    if(pt&&(!this.path.length||dist(this.path.at(-1),pt)>6)){
      g.waypoint=null
      this.updateTrail()
      this.notify('No route from here')
    }else this.notify(pt?pt.name+'  ·  '+Math.round(dist(g.player,pt))+' m':'Waypoint cleared')
    this.full()
  }
  full(){
    const g=this.game,p=g.player,canvas=this.canvas
    if(!canvas?.isConnected)return
    const w=this.w=canvas.clientWidth,h=this.h=canvas.clientHeight
    const ratio=Math.min(2,window.devicePixelRatio||1)
    const c=canvas.getContext('2d')
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
      canvas.width=w*ratio;canvas.height=h*ratio
    }
    c.setTransform(ratio,0,0,ratio,0,0)
    c.fillStyle='#231d12';c.fillRect(0,0,w,h)
    c.save()
    c.globalAlpha=.43
    c.drawImage(this.map,0,0,w,h)
    c.restore()
    this.scale=Math.min(w,h)/926*this.zoom
    const at=this.paint(c,this.center.x,this.center.z,w,h,this.scale)
    const sky=c.createRadialGradient(w*.5,h*.44,0,w*.5,h*.44,Math.max(w,h)*.72)
    sky.addColorStop(0,'#ffce680f');sky.addColorStop(.68,'#4b250a49');sky.addColorStop(1,'#170b04ef')
    c.fillStyle=sky;c.fillRect(0,0,w,h)
    const [left,top]=at({x:-443,z:-443}),extent=886*this.scale
    c.save()
    c.fillStyle='#170f09a8';c.beginPath();c.rect(0,0,w,h);c.rect(left,top,extent,extent);c.fill('evenodd')
    c.setLineDash([5,3]);c.lineWidth=1.2;c.strokeStyle='#c5a461';c.strokeRect(left,top,extent,extent);c.restore()
    this.trail(c,at,false)
    const compact=this.zoom<2.2,s=clamp(h*.0224,12,15)
    const occupied=[]
    const obstacles=this.stops.filter(t=>!compact||![1,3,4].includes(t.index)).map(t=>at(t))
    if(g.quest.at)obstacles.push(at(g.quest.at))
    obstacles.push(at(p))
    this.targets.length=0
    for(const t of this.stops){
      const [x,y]=at(t)
      if(x<-32||y<-19||x>w+32||y>h+16)continue
      const known=g.discoveries.has(t.index),hot=t===this.hot
      if(compact&&[1,3,4].includes(t.index)&&!hot)continue
      const name=t.name.replace(/^The /,'')
      const adjust=([2,8,16,5,7,11,19,12].includes(t.index))?-1:1
      c.font='500 '+s+'px Georgia, serif'
      const textWidth=c.measureText(name).width+3
      const available=(align)=>{
        if(align>0&&x+18+textWidth>w-4||align<0&&x-18-textWidth<4)return false
        const x0=x+align*(15+textWidth/2)
        if(obstacles.some(([u,v])=>(u!==x||v!==y)&&Math.abs(y-v)<s*.72+11&&Math.abs(x0-u)<textWidth*.5+12.5))return false
        return !occupied.some(([u,v,l])=>Math.abs(y-v)<s*1.4&&Math.abs(x0-u)<(textWidth+l)*.5+14)
      }
      const a=available(adjust)?adjust:available(-adjust)?-adjust:0
      circle(c,x,y,hot?13.7:10.2,known?'#382519':'#251b10ca',hot?ivory:known?'#e5bd6d':'#ac915d',1.48)
      glyph(c,t.type,x,y,hot?17.9:14.7,hot?ivory:known?'#ffe399':'#c6b68f',null)
      let lo=x-12,hi=x+12
      if(a){
        legend(c,x+15*a,y+.7,name,s,hot?ivory:known?'#fff1c9':'#e0d6bf',a>0?'left':'right')
        occupied.push([x+a*(15+textWidth/2),y,textWidth])
        if(a>0)hi+=textWidth
        else lo-=textWidth
      }
      this.targets.push([t,x,y,lo,hi])
      if(!a&&hot)legend(c,clamp(x,textWidth/2+3,w-textWidth/2-3),y-23,name,s,ivory)
    }
    if(this.zoom>2)this.marks(c,at,false)
    if(g.quest.at&&g.hunt!==2&&g.oath!==4)this.objective(c,...at(g.quest.at),12)
    if(g.waypoint)this.objective(c,...at(g.waypoint),12,true)
    c.save();c.translate(...at(p));c.rotate(-p.yaw)
    glyph(c,'arrow',0,0,23,'#fff7dc','#19120e',2.6)
    c.restore()
    const x=w-53,y=61
    circle(c,x,y,26,'#27180ea0',brass,1)
    circle(c,x,y,20,null,'#aa884d',.7)
    c.save();c.translate(x,y)
    for(let i=0;i<8;i++){
      c.rotate(PI/4)
      const a=i%2?26:14
      c.fillStyle=i===7?light:brass
      c.beginPath();c.moveTo(0,-a);c.lineTo(3,0);c.lineTo(-3,0);c.fill()
      c.fillStyle='#785331';c.beginPath();c.moveTo(0,-a);c.lineTo(3,0);c.lineTo(0,0);c.fill()
    }
    c.restore();legend(c,x,y-34,'N',14,ivory)
    const width=this.scale*(this.zoom<2.24?100:this.zoom<4.4?50:20)
    c.fillStyle=ink;c.fillRect(26,h-29,width+4,5);c.fillStyle=light;c.fillRect(28,h-28,width,2)
    legend(c,25+width/2,h-43,Math.round(width/this.scale)+' m',12)
  }
}
