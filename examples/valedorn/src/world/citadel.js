import {M,Builder} from './builder.js'
import {PI,TAU,sin,cos,tint,random,hypot} from '../math.js'
import {turret,banner,pennant,crenels,lancet,coneRoof} from './masonry.js'

const slate=0x778592,teal=0x507e85,sand=0xeddfc5,cream=0xfff1db,gold=0xffc55e
export function gable(g,w,z,h,d,pitch,roof=slate,facade=M.lime,paint=cream,over=.54) {
  const a=w*.5,b=d*.5,k=h+pitch
  const r=a+over,t=b+over
  const bottom=h-pitch*over/a
  const side=hypot(pitch+pitch*over/a,r)/3.53
  for(const i of [-1,1]){
    const at=z+i*b
    const face=[[-a,h,at],[a,h,at],[0,k,at]]
    g.face(face,facade,paint,{normal:[0,0,i],uv:[[0,h/4],[w/4,h/4],[a/4,k/4]]})
    const v=[[0,k,z-t],[0,k,z+t],[i*r,bottom,z+t],[i*r,bottom,z-t]]
    g.face(v,M.tile,roof,{normal:[i*sin(Math.atan2(pitch,a)),cos(Math.atan2(pitch,a)),0],uv:[[0,side],[2*t/3.53,side],[2*t/3.53,0],[0,0]]})
    if(g.detail){
      g.face(v.map(([x,y,z])=>[x,y-.094,z]),M.planks,0x5c5248,{normal:[-.55*i,-.83,0]})
      for(const j of [-1,1])g.beam([0,k,z+j*t],[i*r,bottom,z+j*t],.21,.186,M.timber,0xa4978b)
    }
    g.block(i*r,bottom-.04,z,.174,.245,t*2+.14,M.timber,0x9a8672)
  }
  g.block(0,k,z,.25,.236,t*2+.14,M.dark,0xa69b80)
}
function rose(g,x,y,z,r){
  const n=g.detail?24:12
  for(let i=0;i<n;i++) {
    const a=i*TAU/n,b=(i+1)*TAU/n
    const edge=t=>[x+cos(t)*r,y+sin(t)*r,z]
    g.face([[x,y,z],edge(a),edge(b)],M.mosaic,0xf4daa2,{normal:[0,0,1],uv:[[.5,.4],[.5+cos(a)*.34,.4+sin(a)*.34],[.5+cos(b)*.34,.4+sin(b)*.34]]})
  }
  g.arch(x,y,z+.051,r,r,r*.13,.32,M.cut,cream,n,0,TAU,.014)
  g.arch(x,y,z+.084,r*.83,r*.83,r*.042,.29,M.lime,sand,n,0,TAU,0)
  if(!g.detail)return
  for(let k=0;k<12;k++){
    const a=TAU*k/12
    const e=(s,u)=>[x+cos(a)*r*s,y+sin(a)*r*s,z+.11+u]
    g.rod(e(.12,0),e(.86,0),r*.032,M.lime,cream,5)
    const [u,v,w]=e(.64,.03)
    g.arch(u,v,w,r*.143,r*.143,r*.03,.13,M.lime,cream,9,0,TAU,0)
  }
  g.arch(x,y,z+.13,r*.25,r*.25,r*.062,.26,M.cut,cream,14,0,TAU,0)
}
export function portal(g,w,h,base=.04,dark=false){
  const u=w*.5,s=h-u*.99
  const oak=dark?0x604c40:0x966e55
  g.block(0,s*.5+base,.097,w,s,.19,M.planks,oak,{vertical:true})
  const n=g.detail?17:9
  for(let j=0;j<n;j++){
    const a=j*PI/n,b=(j+1)*PI/n
    const p=[[0,s+base,.195],[u*cos(a),s+base+u*sin(a),.195],[u*cos(b),s+base+u*sin(b),.195]]
    g.face(p,M.planks,oak,{uv:p.map(([x,y])=>[y/2,x/2])})
  }
  g.arch(0,s+base,.22,u,u,.32,.51,M.lime,cream,n)
  if(g.detail)g.arch(0,s+base,.26,u+.34,u+.34,.091,.61,M.cut,sand,n)
  g.block(0,base+h*.48,.211,.047,h*.965,.082,M.dark,0x362c1e)
  for(const i of [-1,1]){
    g.block(i*(u+.16),s*.5+base,.18,.32,s,.52,M.cut,sand)
    if(g.detail){
      g.block(i*(u+.16),s+base,.219,.55,.24,.67,M.lime,cream)
      for(let j=0;j<3;j++){
        const y=s*(.16+j*.37)
        g.block(i*u*.66,y,.243,u*.74,.116,.067,M.dark,0x504335)
        for(let k=0;k<4;k++)g.ellipsoid((.38+.16*k)*u*i,y,.29,.034,.037,.036,M.gilt,0xbfa674,5,3)
        g.ellipsoid(i*u*.28,y,.25,.083,.112,.065,M.dark,0x645546,6,4)
      }
      g.arch(i*.149,1.08,.31,.067,.082,.024,.033,M.gilt,gold,10,0,TAU,0)
    }
  }
}
function finial(g,x,y,z,h,col=teal){
  g.drum(x,y,z,.51,.36,M.lime,cream,8)
  g.drum(x,y+h*.16,z,.34,h*.33,M.lime,sand,8,.327)
  coneRoof(g,x,y+h*.31,z,.53,h*.64,col,false,7)
}
function hall(g,w,d,h,pitch,abbey) {
  const style=abbey?M.lime:M.stone
  const primary=abbey?cream:0xfff1d8
  const roof=abbey?0x7d8fa1:0x677d8a
  g.block(0,h*.5-2,0,w,h+4,d,style,primary,{foot:.51})
  for(const b of [1.05,h*.32,h-.44]){
    if(b>7.05)g.block(0,b,0,w+.8,.43,d+.8,M.lime,cream)
    else for(const s of [-1,1])g.block(s*(w*.25+1.71),b,0,w*.5-2.74,.43,d+.8,M.lime,cream)
  }
  gable(g,w,0,h,d,pitch,roof,M.lime,cream,.7)
  for(const sign of [1,-1])g.at(0,0,d*.5*sign,sign===1?0:PI,()=>{
    g.at(0,0,.077,0,()=>portal(g,4.19,6.3,.06,true))
    if(g.detail) {
      for(let k=0;k<3;k++){
        const r=2.55+.33*k
        g.arch(0,4.27,.063,r,r,.28,1.3-.24*k,M.cut,cream,21)
        for(let j of [-1,1])g.drum(j*(r+.14),2.16,.31,.176,4.33,M.lime,sand,8)
      }
    }
    const center=h*.68
    rose(g,0,center,.11,Math.min(w*.218,3.63))
    for(const k of [-1,1]) {
      g.block(k*(w*.5-.55),h*.5,0,1.03,h,1.72,M.lime,cream)
      g.block(k*w*.46,h-.3,.4,1.56,.54,1.72,M.cut,sand)
      banner(g,w*.325*k,h*.59,.76,1.76,h*.38,k)
      if(g.detail)lancet(g,k*w*.329,h*.67,.082,1.14,4.1,2)
      g.beam([k*(w*.5+.15),h,.38],[0,h+pitch+.37,.38],.57,.92,M.cut,sand)
    }
    lancet(g,0,h+1.26,.062,2.1,pitch*.45,2)
    if(g.detail){
      for(let i=-4;i<=4;i++)g.block(i*w*.09,h-.92,.43,.3,.89,.64,M.lime,sand)
      for(const k of [-1,1])lancet(g,k*2.02,h+1.06,.05,.93,pitch*.32,1)
    }
    if(abbey){
      g.block(0,h+pitch+1.,.02,.21,3.8,.24,M.gilt,gold)
      g.block(0,h+pitch+1.69,.02,2.11,.21,.24,M.gilt,gold)
    }else pennant(g,0,h+pitch,.07,4.56,3.91)
  })
  const count=abbey?7:5,unit=d/count
  for(const s of [-1,1])g.at(w*.5*s,0,0,PI/2*s,()=>{
    for(let i=0;i<count;i++){
      const x=(i+.5)*unit-d*.5
      lancet(g,x,h*.54,.037,Math.min(2.07,unit*.64),h*.35,2)
      if(g.detail)lancet(g,x,2.67,.052,1.07,2.94,1)
      const a=x-unit*.5
      g.block(a,h*.5-.34,.17,.75,h-.43,1.11,M.lime,sand)
      if(abbey){
        g.block(a,h*.21,3.86,1.04,h*.5,1.29,M.lime,sand)
        g.beam([a,h*.78,.36],[a,h*.42,3.88],.84,.868,M.lime,cream)
        if(g.detail){
          g.block(a,h*.32,3.86,1.46,.33,1.77,M.cut,cream)
          g.block(a,h*.435,3.86,1.28,.45,1.68,M.cut,cream)
          g.beam([a,h*.63,.34],[a,h*.32,3.88],.39,.51,M.cut,cream)
        }
        finial(g,a,h*.455,3.86,3.)
      }else{
        crenels(g,x,h,.64,unit,.55,2)
      }
    }
    if(abbey){
      g.block(0,h*.156,1.62,d,h*.34,3.37,M.stone,sand)
      g.face([[-d*.5,h*.36,3.86],[d*.5,h*.36,3.86],[d*.5,h*.55,0],[-d*.5,h*.55,0]],M.tile,roof)
      if(g.detail)for(let i=0;i<count;i++)lancet(g,(i+.5)*unit-d*.5,h*.085,3.39,1.24,3.6,2)
    }
  })
}
function campanile(g,w,h,peak,abbey) {
  const r=w*.5
  const stone=abbey?M.lime:M.stone
  g.block(0,h*.5-2,0,w,h+4,w,stone,cream,{foot:.64})
  for(let i=0;i<4;i++)g.at(0,0,0,i*PI/2,()=>{
    for(let j=0;j<3;j++){
      const y=[h*.24,h*.48,h*.76][j]
      g.block(0,y,r,w+.67,.38,.76,M.lime,sand)
      if(g.detail)g.block(0,y-.37,r,w+.44,.16,.53,M.cut,cream)
    }
    for(const j of [-1,1]){
      g.block(j*(r-.27),h*.5,.02+r,.54,h,.63,M.lime,sand)
      lancet(g,j*w*.185,h*.795,r+.01,w*.218,h*.148,j>0?2:0)
      if(g.detail){
        for(let k=0;k<6;k++)g.block(j*(r-.23),2.18*k+.5,r+.24,.65,.75,.39,M.cut,cream)
        g.block(j*w*.25,h+.13,r,.58,.86,.69,M.lime,cream)
      }
    }
    if(abbey){
      rose(g,0,h*.632,r+.05,w*.264)
      lancet(g,0,h*.304,r+.012,w*.242,h*.135,2)
    }else{
      banner(g,0,h*.721,r+.93,w*.385,h*.293,i)
      lancet(g,0,h*.291,r+.018,w*.23,h*.117,2)
    }
    crenels(g,0,h,r,w,.67,4)
    finial(g,r,h+.33,r,5.16)
  })
  g.block(0,h,0,w+.96,.68,w+.96,M.lime,cream)
  g.drum(0,h+1.33,0,r,2.61,M.lime,sand,8)
  g.drum(0,h+2.41,0,r+.37,.37,M.cut,sand,8)
  coneRoof(g,0,h+2.56,0,r+.52,peak,abbey?slate:teal,true,8)
  g.drum(0,h+2.56+peak*.536,0,r*.46,.37,M.gilt,gold,8)
  if(abbey){
    g.rod([0,h+peak+2.31,0],[0,h+peak+5.21,0],.091,M.gilt,gold,7)
    g.rod([-.81,h+peak+4.29,0],[.81,h+peak+4.29,0],.079,M.gilt,gold,7)
  }else pennant(g,0,h+peak+2.86,0,6.82,6.77)
}

export function citadel(world,walls) {
  const {wall,tower}=walls
  const b=28.5
  // The palace is reached by a walled climb from the spice market.
  wall(10,-34,32,-34,b-14,15.9,2.4,1)
  wall(32,-34,57,-34,b-14,15.9,2.4,2)
  wall(57,-34,57,-56,b-14,15.9,2.4,1)
  wall(57,-56,57,-85,b-14,15.9,2.4,1)
  wall(57,-85,36,-85,b-14,15.9,2.4,1)
  wall(36,-85,11,-85,b-14,15.9,2.4,1)
  wall(10,-34,10,-54,b-14,15.9,2.4,2)
  wall(10,-54,10,-72,b-14,15.9,2.4,1)
  tower(10,-34,b-12,3.43,20,2,false,true)
  tower(57,-34,b-13,3.92,22,1,false,true)
  tower(57,-85,b-10,4,28,1,true,true)
  tower(32,-34,b-16,3.94,19.6,0,false,true)
  tower(10,-67,b-7,3.33,17,1,true,false)
  const bell=world.kit('The beacon',g=>campanile(g,9.22,38.5,21.8,false),{cut:true,lod:208})
  world.put(bell,45.71,b,-64.33)
  world.collision.rect(45.71,-64.33,9.729,9.811,0,b-3,66)
  tower(19.97,-47.64,b,3.41,25.61,2,true,true)
  tower(43.77,-47,b,3.24,23.83,2,true,true)
  tower(20.493,-65.55,b,3.337,29.9,1,true,false)
  tower(50.368,-57.843,b,2.414,19.74,1,true,false)
  tower(49,-76,b,3.77,24.87,1,true,true)
  tower(17,-56,b,2.21,18.64,1,true,false)
  // The retaining wall is layered below the battlements to meet the rock.
  const apron=world.kit('Foundation',g=>{
    g.block(0,-10,0,46.44,20,49.67,M.stone,0xb6aba0,{foot:.42,top:false,bottom:false})
    for(let i=0;i<8;i++)g.block(-21+i*6.,-8,24.84,1.7,17,2.11,M.stone,0xc4baad)
  })
  world.put(apron,33.5,28,-59.51)
  const buttress=world.kit('Palace buttresses',g=>{
    for(let i=0;i<7;i++){
      const x=13.6+i*6.81
      g.block(x,13.6,-30.37,2.41,19.6,4.6,M.stone,0xc4bfab,{foot:.52})
      g.block(x,23.33,-30.37,2.94,.38,5.13,M.lime,cream)
      g.block(x,24.76,-31.,2.14,2.49,3.69,M.stone,0xcfc3ae)
      g.drum(x,26.63,-31.,2.22,1.98,M.cut,sand,4,.3,{phase:PI/4})
      if(i<6)g.arch(x+3.4,17.05,-29.3,2.36,4.87,.64,1.01,M.lime,sand,13)
    }
  },{lod:119})
  world.put(buttress,0,0,0)
  world.collision.rect(34,-30.3,43.3,4.58,0,6,19)
  world.collision.rect(33.5,-59.51,46.51,50.,0,6.67,21.83)
  const church=world.kit('Basilica',g=>hall(g,14,27,17.7,8.76,true),{cut:true,lod:153})
  world.put(church,-48,13.5,-58)
  world.collision.rect(-48,-58,22,28,0,10.9,27)
  const west=world.kit('Saint Orra',g=>campanile(g,5.51,24.07,14.36,true),{cut:true,lod:165})
  for(const i of [-1,1]) {
    world.put(west,-48+i*7,13.5,-46)
    world.collision.rect(-48+i*7,-46,6.1,6.1,0,11,44)
  }
  tower(-48,-64,13.5,4.59,24.37,1,true,false)
  tower(-37,-66,13.5,2.45,17.05,1,false,false)
  tower(-59,-66,13.5,2.45,17.05,1,false,false)
}
