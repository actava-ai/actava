import {M} from './builder.js'
import {PI,TAU,tint,cos,sin,hypot,random} from '../math.js'
import {gable,portal} from './citadel.js'
import {lancet,coneRoof} from './masonry.js'

const daub=[0xe9c995,0xdda371,0xffe8bd,0xb6b8a0,0xe4ac79,0xf3c284,0xf6ebd5,0xc8c7b2,0xc99d98]
const roofs=[0xde7756,0xfc9a74,0xaac1d8,0x9ba4ab,0xd7634c,0xc4b496,0xb07250,0xef956a]
const timber=[0x866d5a,0xa28671,0x674f45,0xaa785e,0x6b594f]
const shutter=[0x537375,0x718671,0xa3654d,0x957961,0x658183,0xaa8773]
const old=0xcdb99c,bronze=0xc18f46,iron=0x484948
function casement(g,x,y,z,w,h,shade,style,open){
  const [u,v,a]=g.position(x,y,z)
  const r=random(Math.round(132901*u+53713*v+35742*a+style.seed*1391))
  // Red governs occupancy, green the room plan and blue the drapery.
  const col=(r.int(0,255)<<16)|(r.int(0,255)<<8)|r.int(0,231)
  const timber=style.wood
  g.panel(x,y,z+.067,w+.24,h+.23,M.flat,0x211b19,{ao:.5})
  g.panel(x,y,z+.079,w,h,M.casement,col)
  g.block(x,y-h*.5-.076,z+.14,w+.44,.16,.37,M.timber,style.wood)
  if(!g.detail)return
  g.block(x,y+h*.5+.094,z+.093,w+.46,.185,.284,M.timber,timber)
  for(const s of [-1,1]){
    g.block(x+s*(w*.5+.056),y,z+.134,.114,h+.178,.16,M.timber,timber,{vertical:true})
    if(!open)continue
    const ox=x+s*(w*.784+.134)
    g.block(ox,y,z+.11,w*.502,h*.944,.096,M.planks,shade,{vertical:true,scale:1.34})
    for(const t of [-1,1]){
      g.block(ox,y+h*.31*t,z+.19,w*.489,.081,.064,M.timber,shade)
      g.block(ox-s*w*.16,y+h*.31*t,z+.23,w*.27,.052,.045,M.dark,iron)
    }
  }
  for(let k=0;k<2;k++)g.block(x+w*(k?-.17:.17),y,z+.125,.042,h,.06,M.timber,style.wood,{vertical:true})
  g.block(x,y+.09*h,z+.132,w,.05,.084,M.timber,style.wood)
  if(r.chance(.27)&&open){
    const cy=y-h*.5-.066
    g.block(x,cy,z+.34,w+.17,.26,.33,M.planks,0xb38f68)
    for(let j=0;j<5;j++){
      const dx=x+(j-2)*w*.19
      g.panel(dx,cy+.139,z+.55,.62,.592,M.herb,r.pick([0x899c77,0x9da66d,0xc7d693]),{wind:[.41,.41,0,0]})
      g.panel(dx,cy+.3,z+.47,.42,.44,M.flowers,0xffe6df,{uv:[[0,0],[1,0],[1,1],[0,1]]})
    }
  }
}
function timberFace(g,r,style,width,layers,front,side) {
  const {wood,shutters}=style
  const size=width/2
  const boards=Math.round(width/(front?2.5:3.3))
  const foot=3.12
  const step=width/boards
  g.block(0,foot-.056,0,width+.17,.29,.43,M.timber,wood)
  if(front){
    const side=style.off
    const off=step*.43*side
    g.at(off,0,.05,0,()=>portal(g,1.51,2.46,.097,r.chance(.56)))
    g.block(off,.111,.51,2.36,.23,.98,M.cut,old,{foot:.67})
    g.block(off,.046,.911,2.57,.11,.68,M.cut,old)
    casement(g,off-2.39*side,1.73,0,.79,1.04,shutters,style,false)
    if(width>=8.19)casement(g,off+2.03*side,1.73,0,.73,1.04,shutters,style,false)
    if(g.detail){
      g.block(off,2.83,.47,2.91,.12,1.05,M.planks,wood)
      for(const i of [-1,1])g.beam([off+i*1.21,2.24,0],[off+i*1.21,2.83,.91],.115,.12,M.timber,wood)
    }
  }else for(let k=0;k<boards;k++){
    casement(g,(k+.5)*step-size,1.66,0,.96,1.13,shutters,style,r.chance(.43))
  }
  for(const s of [-1,1]){
    g.block(s*(size-.115),1.65,0,.25,3.36,.29,M.timber,wood,{vertical:true,foot:.62})
    if(g.detail)for(let k=0;k<5;k++)
      g.block(s*(size-.119),.362+k*.52,.085,.42-(k%2)*.09,.503,.32,M.lime,old)
  }
  if(g.detail)for(let k=0;k<=boards*2;k++) {
    const x=k*step/2-size
    g.block(x,foot-.084,.25,.142,.22,.67,M.timber,wood)
    if(k%2===0)g.beam([x,foot-.86,.06],[x,foot,.456],.161,.161,M.timber,wood)
  }
  const z=.261
  for(let l=1;l<layers;l++){
    const base=foot+(l-1)*2.83
    const top=base+2.83
    g.block(0,base+.12,z,width+.56,.242,.23,M.timber,wood)
    g.block(0,top-.08,z,width+.56,.224,.22,M.timber,wood)
    if(g.detail)g.block(0,base+.763,z,width+.55,.113,.17,M.timber,wood)
    for(let k=0;k<=boards;k++){
      const x=k*step-size
      g.block(x,base+1.414,z,.17,2.83,.234,M.timber,wood,{vertical:true})
      if(k===boards)break
      if((k+l)%3===0&&!front&&r.chance(.59)){
        for(const j of [-1,1])g.beam([x+.13,j<0?base+.81:top-.135,z],[x+step-.13,j>0?base+.81:top-.135,z],.144,.161,M.timber,wood)
      }else{
        casement(g,x+step*.5,base+1.596,z,.966,1.387,shutters,style,step>2.23)
      }
      if(g.detail) {
        g.beam([x,base+.125,z],[x+step*.5,base+.761,z],.124,.155,M.timber,wood)
        g.beam([x+step*.5,base+.761,z],[x+step,base+.125,z],.124,.155,M.timber,wood)
      }
    }
  }
}
function dormer(g,x,y,z,wood,roof){
  g.at(x,y,z,0,()=>{
    g.block(0,.59,-.67,1.52,1.26,1.44,M.plaster,0xd8ba92)
    gable(g,1.52,-.66,1.18,1.43,.79,roof,M.planks,wood,.19)
    g.panel(0,.62,.076,.73,.83,M.casement,0x538abd)
    if(!g.detail)return
    g.block(0,.62,.09,.067,.89,.082,M.timber,wood)
    g.block(0,.156,.12,1.068,.149,.19,M.timber,wood)
    for(const i of [-1,1])g.block(.592*i,.56,.084,.123,1.18,.148,M.timber,wood)
  })
}
function balcony(g,w,y,z,wood) {
  const r=w/2
  g.block(0,y,z+.61,w,.19,1.22,M.planks,wood)
  g.block(0,y+1.13,z+1.13,w+.22,.137,.168,M.timber,wood)
  for(const i of [-1,1]){
    g.block(i*r,y+1.13,z+.595,.129,.137,1.23,M.timber,wood)
    g.beam([i*(r-.08),y-.94,z],[i*(r-.08),y,z+1.01],.17,.19,M.timber,wood)
  }
  for(let j=0;j<17;j++)g.block(-r+j*w/16,y+.57,z+1.13,.085+(j%4===0?.04:0),1.19,.112,M.timber,wood,{vertical:true})
}
function create(g,plan) {
  const {w,d,layers,rise,wood,paint,roof,shutters,seed}=plan
  const r=random(seed)
  const top=3.12+(layers-1)*2.83
  const extra=layers>1?.52:0
  g.block(0,-.28,0,w,6.86,d,M.stone,plan.brick,{bottom:false,foot:.47})
  if(layers>1)g.block(0,3.08+(top-3.08)/2,0,w+extra,top-3.08,d+extra,M.plaster,paint,{foot:.84})
  const b=d*.5+extra*.5
  gable(g,w+extra,0,top,d+extra,rise,roof,M.plaster,paint,.53)
  for(let i=0;i<4;i++){
    const side=i%2===1,width=side?d:w
    g.at(0,0,0,i*PI/2,()=>{
      g.at(0,0,(side?w:d)/2,0,()=>timberFace(g,r,plan,width,layers,i===0,side))
      if(!side){
        g.block(0,top,b,w+1,.23,.27,M.timber,wood)
        for(const k of [-1,1]) {
          g.beam([0,top+rise,b],[k*(w*.5+.47),top-.228,b],.27,.26,M.timber,wood)
          if(g.detail)g.block(k*w*.197,top+rise*.31,b,.149,rise*.61,.184,M.timber,wood,{vertical:true})
        }
        g.block(0,top+rise*.764,b,.17,rise*.407,.21,M.timber,wood,{vertical:true})
        if(rise>2.3)casement(g,0,top+1.1,b,.947,1.16,shutters,plan,true)
        if(i===0&&layers>1&&g.detail&&seed%3===2)balcony(g,w*.74,3.23,b,wood)
      }else if(rise>2.36) {
        const count=d>8.5?2:1
        for(let j=0;j<count;j++)dormer(g,(j-(count-1)*.5)*d*.39,top+.22,w*.5-.21,wood,roof)
        if(g.detail)for(let j=0;j<8;j++)g.block((j/7-.5)*d,top-.29,w*.5+.45,.148,.148,.75,M.timber,wood)
      }
    })
  }
  const cx=w*.25,cz=-d*.23,cy=top+rise+.76
  g.block(cx,cy-rise*.44,cz,.79,rise+.55,.83,M.stone,old,{bottom:false})
  g.block(cx,cy+.21,cz,1.,.28,1.,M.lime,old)
  for(const i of [-1,1])g.drum(cx+i*.209,cy+.55,cz,.183,.57,M.cut,0xc5926d,7,.149)
  if(g.detail) {
    g.block(0,.283,0,w+.16,.419,d+.16,M.stone,0xccbdae,{foot:.56})
    if(plan.ivy)for(let j=0;j<6;j++) {
      const y=top+.41-j*.956
      const x=-w*.408+.27*cos(j*1.872)
      g.panel(x,y,d/2+(y>2.6?.695:.433),1.95+sin(j*14)*.71,2.56,M.ivy,0xb0ba7c,{wind:[.27,.27,0,0]})
    }
  }
}
export function makeHomes(world){
  const plans=[]
  for(let i=0;i<17;i++){
    const r=random(178201+i*31641)
    const layers=i<3?1:i<10?2:3
    const plan={
      w:r(6.66,8.14),d:r(7.45,9.6),layers,rise:r(2.67,4.95),seed:i*161+29,
      paint:r.pick(daub),roof:r.pick(roofs),shutters:r.pick(shutter),brick:r.pick([0xd3c6b4,0xfcdeb3,0xe2dcd3]),
      wood:r.pick(timber),off:r.pick([-1,1]),ivy:r.chance(.43)
    }
    const batch=world.kit('Burgher '+i,g=>create(g,plan),{cut:true,lod:48})
    plans.push({...plan,batch})
  }
  world.houses=[]
  const rng=random(227)
  function home(x,z,angle,w=8,d=8,scale=1,i=rng.int(3,16),y=null,reserved=false){
    const p=plans[i],a=angle*PI/180
    const off=w/Math.round(p.w/2.5)*.43*p.off
    const face=d*.5+.71
    const px=x+cos(a)*off+sin(a)*face,pz=z-sin(a)*off+cos(a)*face
    // Cut the sill into sloping streets, with the cellar downhill.
    const level=y??world.land.floor(px,pz)
    const shade=rng.pick([0xfbf9f6,0xe9e2d9,0xf7e7d4,0xfff8f1,0xfdfdfb])
    const lit=rng.chance(.53),barrels=rng.chance(.58)
    if(reserved)return
    const s=w/p.w,t=d/p.d
    world.put(p.batch,x,level,z,a,shade,s,scale,t)
    const local=world.local(x,level,z,a)
    local.rect(0,-3,0,w+.22,(p.layers*2.84+p.rise)*scale+3,d+.22)
    const eaves=(3.12+(p.layers-1)*2.83)*scale
    world.stage.occlusion.box(x,level-2*scale,z,w,eaves+2*scale,d,a)
    world.stage.occlusion.box(x,level+eaves-.3,z,w*.51,p.rise*scale*.433+.3,d,a)
    const top=(3.12+(p.layers-1)*2.83+p.rise+1.61)*scale
    if(lit)world.smoke.push(local.pt(w*.25,top,-d*.23))
    world.houses.push({x,z,a,w,d,h:top,y:level,plan:p,door:{x:px,z:pz,yaw:a}})
    if(barrels)world.props.push({kind:'cask',p:local.pt((p.off<0?.38:-.38)*w,.0,d*.5+.54),a})
    return local
  }
  return home
}
export function lowerCity(world,home){
  // Individual irregular plots leave a continuous lane through each gate.
  const r=random(3799)
  const row=(x,z,ang,count,span,d,levels=2,y=null,reserved=false)=>{
    for(let i=0;i<count;i++){
      const w=span/count
      const q=(i-(count-1)*.5)*w
      const t=ang*PI/180
      home(x+q*cos(t),z-q*sin(t),ang,w-r(.58,1.34),d+r(-.52,.23),r(.92,1.22),r.int(levels===1?0:levels===2?3:10,levels===1?2:16),y,reserved)
    }
  }
  // South gate and the radial lanes of the market.
  row(-18.4,25.02,180,2,14.5,5.71)
  row(18.14,27.4,180,2,14.7,4.48)
  row(-44,25.07,180,3,23.2,5.84)
  row(43,26.86,180,2,13.21,4.48)
  row(19.52,6.1,-90,3,25.71,8.92,3)
  row(-25.03,.3,90,3,29.02,6.09)
  row(-8.64,20.47,180,1,6.31,6.29)
  row(8.53,20.37,180,1,7.14,6.22)
  row(-2.1,-19,0,1,8.28,8.92,3,null,true) // inn plot
  row(-18.56,-13.94,0,1,7.33,6.11)
  row(10.12,-20.31,0,1,8.12,6.81)
  row(24.61,-19.66,0,2,17.5,7.4,3)
  row(44.94,-20.31,0,2,18.74,7.1)
  row(59.34,-21.5,0,1,8.41,7.68)
  // East ward
  row(40.67,16.22,180,2,17.58,6.14)
  row(36.49,1.58,-90,2,15.33,7.5)
  row(48.61,1.56,90,2,14.78,6.64)
  row(62.69,4.6,-90,2,16.22,6.77)
  row(63.11,-51.87,90,6,50.94,5.64)
  // West ward
  row(-39.09,.52,90,4,30.8,7.7)
  row(-53.61,-2.96,-90,3,22.8,7.91)
  row(-49.8,12.65,180,1,9.54,5.77)
  row(-66.85,-2.07,90,2,16.3,4.19)
  row(-63.38,18.81,90,1,7.35,6.46)
  row(-21.55,-32.1,90,1,9.74,7.87)
  row(-21.33,-57.87,90,4,35.17,8.09)
  row(-21.67,-85.31,90,1,8.15,7.3)
  row(-51.56,-84.68,0,3,28.14,8.25)
  row(-34.55,-86.7,0,1,8.55,7.59)
  row(-67.74,-54.63,90,5,40.13,4.31)
  row(.986,-91.209,0,1,8.,5.239)
  row(28.2,-91.61,0,5,41,4.015)
}
