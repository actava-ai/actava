import {Matrix4} from 'three'
import {M} from './builder.js'
import {PI,TAU,cos,sin,random,tint,lerp,hypot} from '../math.js'
import {banner} from './masonry.js'

export const oak=0xdcac74, walnut=0x886554, pitch=0x534133, gold=0xe6b266, band=0x646061
const dark=0x372c24, chalk=0xebdaba
export function cask(g,x=0,y=0,z=0,r=.341,h=.936){
  const n=g.detail?18:8
  g.lathe(x,y,z,[[0,r*.847,.4],[h*.14,r*.927,.86],[h*.49,r,1],[h*.82,r*.94,1],[h,r*.843]],M.planks,0xc79a68,n,{scale:.91,smooth:false})
  for(const [v,w] of [[.085,.933],[.26,.987],[.729,.989],[.927,.927]]){
    if(!g.detail&&v>.18&&v<.86)continue
    g.drum(x,y+h*v,z,w*r,h*.051,M.dark,band,n,w*r,{caps:false})
  }
  if(!g.detail)return
  g.drum(x,y+h+.012,z,r*.851,.033,M.timber,oak,n,r*.851,{caps:false})
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    const side=(u,v)=>[x+r*sin(a)*u,y+h*v,z+r*cos(a)*u]
    for(const [a,b,c,d] of [[.921,.154,1,.495],[1,.495,.935,.792]])g.rod(side(a,b),side(c,d),.0034,M.flat,0x422d18,3)
    if(i%3===1)for(const v of [.084,.93])g.ellipsoid(...side(.933,v),.012,.012,.012,M.iron,0x94816a,5,3)
  }
  g.drum(x+r*.41,y+h+.011,z,.03,.027,M.timber,0xb89464,7)
}

export function crate(g,x,y,z,w=.8,h=.63,d=.76,open=false,col=0xd4ae83){
  const post=.047
  if(!open||!g.detail)g.block(x,y+h*.49,z,w-.02,h*.99,d-.02,M.planks,col,{foot:.46,bottom:false,scale:1.42})
  else g.block(x,y+.011,z,w,.022,d,M.timber,col,{bottom:false})
  for(const i of [-1,1]){
    const a=x+i*(w*.5-.02),b=z+i*d*.5
    if(g.detail){
      for(const j of [-1,1]){
        g.block(a,y+h*.5,z+j*(d*.5-.009),post,h+.022,post,M.timber,col)
        if(open&&j>0)for(const yy of [.23,.52,.81])g.block(a,y+h*yy,z,.023,h*.245,d,M.timber,col)
      }
      if(open)for(const yy of [.23,.52,.81])g.block(x,y+h*yy,b,w,h*.245,.023,M.timber,col)
      for(const yy of [.053,.947])g.block(a+i*.023,y+h*yy,z,.026,post,d+.037,M.timber,oak)
    }
    for(const yy of [.057,.943])g.block(x,y+h*yy,b,w,post,.038,M.timber,oak)
    if(!open&&g.detail)g.beam([x-w*.437,y+.06,b+.017*i],[x+w*.437,y+h-.055,b+.017*i],.064,.025,M.timber,col)
  }
}
export function lantern(g,x=0,y=0,z=0,s=1){
  const n=6
  g.lathe(x,y,z,[[-.331*s,.021*s],[-.254*s,.151*s],[-.215*s,.163*s],[-.202*s,.144*s],[.154*s,.144*s],[.18*s,.19*s],[.21*s,.19*s],[.31*s,.069*s],[.333*s,.049*s]],M.dark,0x594936,n,{smooth:false})
  g.drum(x,y-.022*s,z,.149*s,.328*s,M.fire,0xffaf40,n,.149*s,{smooth:false})
  if(!g.detail)return
  g.drum(x,y+.336*s,z,s*.052,s*.058,M.gilt,gold,n)
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    g.rod([x+sin(a)*s*.151,y-.22*s,z+cos(a)*s*.151],[x+sin(a)*s*.151,y+.18*s,z+cos(a)*s*.151],.014*s,M.dark,0x44392e,5)
  }
  for(const a of [-.17,.11])g.drum(x,y+a*s,z,s*.154,.017*s,M.gilt,0xb5975a,n,.154*s,{caps:false,smooth:false})
  g.arch(x,y+.391*s,z,.043*s,.044*s,.014*s,.015*s,M.dark,band,8,0,TAU,0)
}
export function wheel(g,x,y,z,r,outer=0x695445) {
  const n=g.detail?24:10
  g.arch(x,y,z,r*.865,r*.865,r*.142,.086,M.timber,outer,n,0,TAU,.001)
  if(g.detail)g.arch(x,y,z,r*.988,r*.988,.023,.093,M.dark,band,n,0,TAU,0)
  const spokes=g.detail?12:6
  for(let i=0;i<spokes;i++){
    const u=i*TAU/spokes
    g.beam([x,y,z],[x+sin(u)*r*.88,y+cos(u)*r*.88,z],r*.082,.062,M.timber,oak,{up:[0,0,1]})
  }
  g.rod([x,y,z-.136],[x,y,z+.135],r*.183,M.timber,oak,g.detail?12:6)
  if(g.detail)for(const a of [-1,1])g.rod([x,y,z+a*.104],[x,y,z+a*.149],r*.162,M.dark,band,10)
}

export function cart(g,load=1){
  g.block(0,.748,0,1.52,.106,2.547,M.planks,oak)
  for(const s of [-1,1]){
    g.beam([s*.549,.63,1.574],[s*.48,.801,-3.61],.095,.112,M.timber,walnut)
    for(const z of [-1.21,-.39,.392,1.21])g.beam([s*.686,.687,z],[s*.834,1.49,z],.1,.095,M.timber,walnut)
    g.at(s*.945,0,.17,PI*.5,()=>wheel(g,0,.657,0,.659))
    const n=g.detail?4:2
    for(let i=0;i<n;i++){
      const f=(i+.5)/n
      g.block(s*(.645+f*.131),.8+f*.593,0,.055,.543/n,2.614,M.timber,i%2===0?oak:0xbfa180)
    }
    g.block(0,1.071,s*1.233,1.44,.54,.071,M.planks,oak)
  }
  g.rod([-1.118,.639,.17],[1.118,.639,.17],.081,M.timber,walnut,7)
  g.beam([-.49,.782,-2.996],[.49,.782,-2.996],.066,.082,M.timber,walnut)
  g.beam([.27,.632,-1.21],[.35,0,-1.39],.072,.067,M.timber,walnut)
  if(load===1) {
    crate(g,-.32,.793,-.84,.642,.74)
    crate(g,.29,.8,-.19,.73,.69)
    cask(g,-.28,.79,.67)
    cask(g,.313,.792,.738,.301,.786)
    g.at(.14,1.49,-.476,.127,()=>crate(g,0,0,0,.68,.547,.57,false,0x977155))
    g.hanging(0,1.376,1.29,1.,.698,M.rug,0xb5a589,.033)
  }else if(load===2){
    const r=random(917)
    for(let i=0;i<13;i++){
      const x=r(-.51,.51),z=r(-.885,.872)
      g.ellipsoid(x,1.376+.19*r(),z,.332,.39,.438,M.linen,r.pick([0xba8b3c,0xcb983e,0xc39854]),7,4)
      g.at(x,0,z,r(0,PI),()=>g.panel(0,1.75,0,.76,.813,M.sheaf,0xf9ba49))
    }
  }
}
export function firepit(g){
  g.drum(0,.128,0,.741,.33,M.rock,0x846854,10,.677)
  g.drum(0,.294,0,.59,.015,M.fire,0xaa3420,12)
  for(let i=0;i<13;i++){
    const a=i*TAU/13
    g.at(sin(a)*.708,0,cos(a)*.708,a,()=>g.ellipsoid(0,.146,0,.253,.193+.042*cos(i*53),.169,M.rock,0x958570,7,4))
    if(i<8){
      g.rod([sin(a*1.73)*.515,.25,cos(a*1.73)*.515],[sin(a*1.73)*-.138,.569,cos(a*1.73)*-.138],.093,M.bark,0x694534,6)
    }
  }
}
export function coals(g){
  g.lathe(0,0,0,[[-.107,.38,.5],[.18,.332],[.232,.252],[.31,.203],[.412,.153],[1.13,.139],[1.192,.261],[1.28,.247],[1.478,.449],[1.55,.454]],M.dark,0x685844,9,{smooth:false})
  g.drum(0,1.517,0,.429,.04,M.fire,0xd95222,9)
  if(!g.detail)return
  for(const [y,r] of [[.037,.38],[.34,.209],[.44,.179],[1.08,.162],[1.21,.291],[1.548,.477]])g.drum(0,y,0,r,.037,M.gilt,0xc49956,9,r,{caps:false})
  for(let i=0;i<9;i++){
    const a=i*TAU/9
    g.rod([sin(a)*.32,1.359,cos(a)*.32],[sin(a)*.449,1.722,cos(a)*.449],.051,M.dark,band,5,.023)
    g.ellipsoid(sin(a)*.26,1.58,cos(a)*.248,.137,.096,.122,M.rock,0x534032,7,4)
  }
}
function standard(g,decorated){
  const h=decorated?5.81:3.95
  g.lathe(0,0,0,[[-1.5,.269],[.46,.272,.73],[.536,.298],[.635,.201],[.73,.189]],M.lime,chalk,8,{smooth:false})
  g.drum(0,h*.5,0,.134,h,M.timber,walnut,8,.081)
  g.beam([-.2,h-.472,0],[decorated?2.076:1.197,h-.472,0],.165,.158,M.timber,oak)
  g.beam([0,h-1.48,0],[.756,h-.5,0],.112,.105,M.timber,walnut)
  for(const [v,w] of [[.79,.156],[.949,.156],[h-1.483,.115],[h-.614,.143],[h-.338,.142],[h-.1,.131]])g.drum(0,v,0,w,.087,M.dark,band,8)
  g.drum(0,h+.096,0,.139,.287,M.gilt,gold,7,.024)
  const x=decorated?1.29:.892,y=decorated?h-4.02:h-1.318
  if(decorated){
    banner(g,1.273,h-.676,0,1.423,2.594,43)
    for(const dx of [.658,1.902])g.rod([dx,h-.486,0],[dx,h-.695,0],.022,M.dark,band,5)
    g.rod([x,h-.53,-.08],[x,y+.319,-.08],.012,M.dark,band,5)
  }else g.rod([x,h-.53,0],[x,y+.365,0],.015,M.dark,band,5)
  lantern(g,x,y,0,decorated?1.23:1.08)
  if(g.detail){
    for(const dx of [-.105,.105])for(const a of [-1,1]){
      g.ellipsoid(dx,h-.464,.081*a,.035,.035,.023,M.gilt,gold,6,3)
    }
    for(let j=0;j<7;j++){
      const y=.765+j*.024
      g.drum(0,y,0,.144,.024,M.linen,0xa18354,8,.14,{caps:false})
    }
  }
}
export function chest(g,lid=false){
  const mat=M.timber,col=0xc39562
  if(lid){
    const n=8
    for(let i=0;i<=n;i++){
      const a=PI*i/n
      const edge=[0,sin(a)*.247,.333+cos(a)*.332]
      if(i<n){
        const b=PI*(i+1)/n
        g.face([[-.52,edge[1],edge[2]],[.52,edge[1],edge[2]],[.52,sin(b)*.247,.333+cos(b)*.332],[-.52,sin(b)*.247,.333+cos(b)*.332]],mat,col)
        for(const s of [-1,1]){
          g.face([[s*.52,edge[1],edge[2]],[s*.52,sin(b)*.247,.333+cos(b)*.332],[s*.52,0,.333]],mat,col)
        }
      }
    }
    for(const x of [-.49,-.336,.336,.49])g.at(x,0,.333,PI/2,()=>g.arch(0,0,0,.321,.234,.03,.06,M.dark,0x7e6955,10,0,PI,0))
    g.block(0,.008,.333,1.085,.063,.702,M.dark,band)
    return
  }
  g.block(0,.258,0,1.017,.481,.641,M.planks,col,{foot:.319})
  g.block(0,.503,0,.989,.026,.593,M.flat,0x211710)
  for(const h of [.099,.473])g.block(0,h,0,1.071,.074,.703,M.dark,band)
  for(const x of [-.487,-.336,.336,.487]){
    g.block(x,.27,0,.062,.518,.711,M.dark,band)
    for(const h of [.1,.446])g.ellipsoid(x,h,.363,.022,.023,.012,M.gilt,gold,6,4)
  }
  g.block(0,.399,.363,.204,.188,.045,M.gilt,gold)
  g.block(0,.392,.387,.024,.066,.009,M.flat,dark)
  g.drum(0,.406,.39,.02,.022,M.dark,band)
}

export function makeProps(world){
  const {land,stage,collision}=world
  const prop=(name,draw,lod=26,range=104,shadow=1)=>world.kit(name,draw,{cut:true,lod,range,shadow})
  const shapes={
    cask:prop('Coopered oak',g=>cask(g)),crate:prop('Packing case',g=>crate(g,0,0,0)),
    cart:prop('Wayfarer cart',g=>cart(g,1),42,185),hay:prop('Hay wain',g=>cart(g,2),42,164),
    lamp:prop('Street lamp',g=>standard(g,false),37,140),standard:prop('Way marker',g=>standard(g,true),71,241),
    fire:prop('Hearth',g=>firepit(g),26,137),brazier:prop('Brazier',g=>coals(g),34,131),
    lantern:prop('Horn lantern',g=>lantern(g),19,79,0),
    chest:prop('Pilgrim chest',g=>chest(g),0),cover:prop('Chest lid',g=>chest(g,true),0),
    ivy:prop('Climbing vines',g=>g.panel(0,-1.4,0,2.43,2.8,M.ivy,0x9bad60,{wind:[.12,.12,0,0]}),0,96,0),
    cloth:prop('Woven runner',g=>g.face([[-.91,0,1.31],[.91,0,1.31],[.91,0,-1.31],[-.91,0,-1.31]],M.rug,0xdcaa9a,{uv:[[0,1],[1,1],[1,0],[0,0]]}),0,77,-1),
    vase:prop('Garden pot',g=>{
      g.lathe(0,0,0,[[-.05,.19,.47],[.11,.253],[.331,.337],[.442,.282],[.481,.325],[.54,.314],[.53,.232]],M.lime,0xaa714c,g.detail?12:7)
      for(let j=0;j<4;j++)g.at(0,0,0,j*PI/4,()=>g.panel(0,.781,0,1.023,.86,j%2===0?M.herb:M.flowers,j%2===0?0x98b071:0xff8446,{wind:[0,0,.39,.39]}))
    },17,64,0)
  }
  const light=(pt,power=7,range=6)=>stage.light(...pt,0xff983c,power,range)
  const put=(name,x,z,a=0,scale=1,y=land.floor(x,z),col=0xffffff,physical=true)=>{
    const l=world.local(x,y,z,a)
    const it=l.put(shapes[name],0,0,0,0,col,scale)
    const solid=(r,h)=>physical&&l.round(0,-.29,0,r*scale,h*scale+.29,name)
    const rect=(w,h,d,off=0)=>physical&&l.rect(0,-.15,off*scale,w*scale,h*scale+.15,d*scale,0,name)
    if(name==='cask')solid(.33,.94)
    if(name==='crate')rect(.8,.64,.76)
    if(name==='chest')rect(1.07,.749,.716)
    if(name==='vase')solid(.252,.49)
    if(name==='cart'||name==='hay'){
      rect(1.933,1.56,2.571)
      rect(1.1,.79,2.22,-2.3)
    }
    if(name==='fire'||name==='brazier'){
      const b=name==='brazier'
      const surround=solid(b?.296:.65,b?1.64:.42)
      if(b)world.foreground(it,surround,y+2.141*scale)
      const here=l.pt(0,(b?1.603:.348)*scale,0)
      world.fires.push({p:here,source:it,size:(b?.632:1.13)*scale})
      light([x,here[1]+scale*.39,z],(b?16:24)*scale,b?7:9)
    }
    if(name==='standard'||name==='lamp'){
      const big=name==='standard'
      world.foreground(it,solid(.205,big?5.79:3.91))
      light(l.pt((big?1.29:.892)*scale,(big?1.79:2.632)*scale,0),big?11:8,7)
    }
    if(name==='lantern')light([x,y,z],4.2*scale,4.37)
    return it
  }
  world.furnish={shapes,put,light}
  return world.furnish
}
