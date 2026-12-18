import {Matrix4} from 'three'
import {PI,TAU,cos,sin,random,hypot} from '../math.js'
import {M} from './builder.js'
import {awning,guildBoard} from './awning.js'
import {merchandise} from './wares.js'
import {banner,pennant} from './masonry.js'
import {oak,walnut,gold,band,lantern} from './furnishings.js'
import {hearth,artisan} from '../game/smith.js'
import {merchants,bell} from '../game/adventure.js'

const soot=0x3d3631
const chalk=0xe5daca
function stall(g,k,style){
  const w=3.61,h=2.717+(k%3)*.14
  awning(g,w,h,style)
  merchandise(g,style,w-.292,h)
  if(g.detail){
    lantern(g,1.514,h-.574,.687,.711)
    g.rod([1.514,h+.08,.609],[1.514,h-.302,.686],.011,M.dark,soot,5)
  }
}

// The bell and tongue are independent pieces on a common oak headstock.
function frame(g){
  g.lathe(0,0,0,[[-.16,2.142,.45],[.119,2.142],[.127,1.979],[.307,1.979],[.317,1.744],[.452,1.744]],M.lime,0xccb8a0,8,{phase:PI/8,smooth:false})
  for(const i of [-1,1]){
    const x=i*1.31
    g.block(x,.651,0,.614,.742,1.537,M.stone,chalk)
    g.block(x,1.061,0,.727,.148,1.686,M.lime,chalk)
    g.block(x,2.822,0,.376,3.91,.42,M.timber,0xa9815e,{vertical:true})
    for(const k of [-1,1]){
      g.beam([x,1.133,k*.687],[x,2.352,0],.162,.196,M.timber,walnut)
      g.beam([x,3.175,k*.073],[i*.556,4.327,k*.073],.197,.214,M.timber,0xc7965c)
    }
    for(const y of [1.23,1.413,2.482,3.296,4.106,4.363]){
      g.block(x,y,0,.414,.089,.453,M.dark,0x766149)
      if(g.detail)for(const k of [-1,1])g.ellipsoid(x,y,k*.23,.056,.052,.024,M.gilt,gold,8,4)
    }
    g.block(x,4.57,0,.313,.221,2.394,M.timber,oak)
    g.block(i*1.072,5.017,0,.162,1.067,.181,M.timber,oak)
  }
  g.block(0,4.413,0,3.45,.286,.358,M.timber,oak)
  for(const k of [-1,1]){
    g.beam([k*2.14,4.49,0],[0,5.96,0],.143,2.827,M.tile,0x847865)
    for(const z of [-1.39,1.39])g.beam([k*2.14,4.491,z],[0,5.973,z],.173,.124,M.timber,0xe7b772)
    g.block(0,4.64,k*1.166,3.84,.192,.139,M.timber,walnut)
    for(let j=-2;j<=2;j++){
      g.block(j*.47,4.907,k*1.166,.071,.548-.084*Math.abs(j),.16,M.timber,oak)
    }
    g.panel(0,5.016,k*1.268,.897,.93,M.sign)
    lantern(g,1.308,3.047,k*.756,.921)
    g.rod([1.308,3.33,k*.756],[1.308,4.586,k*.756],.012,M.dark,band,6)
  }
  g.block(0,5.983,0,.245,.184,3.145,M.dark,0x877466)
  pennant(g,0,5.911,0,2.61,1.86)
  g.rod([-.919,3.5,.112],[-.914,1.123,.685],.026,M.linen,oak,9)
  g.rod([-1.455,3.77,0],[1.455,3.77,0],.084,M.dark,band)
}
function bronzeBell(g){
  g.block(0,-.017,0,2.03,.276,.379,M.timber,0xbb8651)
  for(const x of [-.937,-.37,.37,.937])g.block(x,-.015,0,.095,.33,.414,M.dark,band)
  const outline=[[-.129,.114],[-.279,.135],[-.319,.344],[-.432,.441],[-.511,.458],[-.534,.485],[-.595,.47],[-.787,.492],[-1.071,.543],[-1.234,.614],[-1.358,.707],[-1.459,.844],[-1.51,.852],[-1.537,.759],[-1.417,.642],[-1.306,.514],[-.947,.413],[-.607,.353],[-.505,0]]
  // Trace the outer casting upwards so its normals point outward.
  g.lathe(0,0,0,outline.reverse(),M.gilt,0xba8742,g.detail?32:13,{caps:false})
  for(const [y,r] of [[-.472,.455],[-.569,.487],[-.658,.485],[-1.172,.596],[-1.221,.627],[-1.366,.728],[-1.485,.861]]){
    g.drum(0,y,0,r,.024,M.gilt,0xffc67b,g.detail?32:13,r,{caps:false})
  }
  if(g.detail)for(let i=0;i<18;i++){
    const a=i*TAU/18
    g.at(sin(a)*.525,-.954,cos(a)*.525,a,()=>{
      g.ellipsoid(0,0,0,.047,.099,.021,M.gilt,0xe4b676,7,4)
      g.ellipsoid(0,.166,-.032,.019,.038,.014,M.gilt,gold,6,3)
    })
  }
}
export function clapper(g) {
  g.lathe(0,0,0,[[-1.85,.037],[-1.763,.069],[-1.681,.039],[-1.604,.127],[-1.544,.139],[-1.473,.11],[-1.433,.051],[-.718,.042],[-.626,.074],[-.52,.039]],M.gilt,0xd79838,16)
  for(const y of [-1.693,-1.369,-.804])g.drum(0,y,0,.064,.034,M.gilt,0xfcd388,12)
}
function garland(g,span,offset=0,sag=.931){
  const r=random(902)
  const count=Math.floor(span/.804)
  const p=t=>[t*span,offset*t-4.*sag*t*(1-t),.166*sin(t*PI*2)]
  const colors=[0xaa262a,0x25626c,0xd7a251,0xf4ddbe,0x85202b,0x184950]
  for(let j=0;j<count;j++){
    g.rod(p(j/count),p((j+1)/count),.012,M.linen,0x765c4c,4)
    const a=p((j+.11)/count),b=p((j+.88)/count),c=p((j+.476)/count)
    c[1]-=r(.494,.831)
    c[0]+=.123;c[2]+=r(.016,.155)
    g.face([b,a,c],M.linen,colors[j%6],{wind:[.073,.073,.954]})
    if(g.detail&&j%2===0){
      const mid=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3+.017]
      const [x,y,z]=mid
      g.face([[x,y-.099,z],[x+.087,y,z],[x,y+.111,z],[x-.087,y,z]],M.linen,gold,{wind:.33})
    }
  }
}
export function rope(world,x,y,z,a,b,c,sag){
  const span=hypot(a-x,c-z)
  const kit=world.kit('Pennon cord '+[span.toFixed(1),(b-y).toFixed(1),sag],g=>garland(g,span,b-y,sag),{range:134,lod:39,shadow:0})
  return world.put(kit,x,y,z,Math.atan2(z-c,a-x))
}
function forge(g){
  g.block(0,.434,0,1.645,.896,1.24,M.stone,0x82766c,{foot:.44})
  g.block(0,.923,0,1.764,.122,1.369,M.lime,0x938276)
  for(const k of [-1,1])g.block(k*.737,1.492,-.21,.234,1.026,.925,M.stone,0x987455)
  g.block(0,1.476,-.537,1.248,1.134,.217,M.stone,soot)
  g.arch(0,1.587,.242,.605,.369,.233,.395,M.lime,0xb99e7d,11)
  g.block(0,2.221,-.143,1.76,.284,1.233,M.stone,0xbb9578)
  g.block(0,3.257,-.329,.732,2.067,.84,M.stone,0xaf8d71)
  g.block(0,4.239,-.329,.865,.173,.951,M.lime,0xb99d83)
  g.block(0,1.022,.044,1.047,.073,.817,M.fire,0xff4812)
  const r=random(73)
  for(let i=0;i<33;i++){
    const glow=r.chance(.43)
    g.ellipsoid(r(-.571,.555),1.083,r(-.384,.437),.121,.081,.141,glow?M.fire:M.rock,glow?0xfe681f:0x422920,7,3)
  }
  // Weathered stump and pointed anvil.
  g.drum(0,.316,1.56,.32,.644,M.bark,0xbe9974,11,.284)
  g.block(0,.695,1.56,.494,.11,.296,M.dark,0x908579)
  g.block(0,.806,1.56,.214,.197,.193,M.dark,band)
  g.block(0,.948,1.56,.68,.152,.251,M.dark,band)
  g.rod([.301,.949,1.56],[.637,1.016,1.56],.104,M.iron,0xb0aca2,9,.006)
  g.block(0,1.016,1.56,.681,.016,.254,M.steel,0xb4b1a2)
  g.drum(0,.533,1.56,.289,.063,M.iron,band,11,.296)
  g.drum(0,.146,1.56,.318,.047,M.iron,band,11)
  if(g.detail){
    for(const s of [-1,1]){
      g.beam([-.277*s,.892,1.56],[0,.796,1.56],.061,.188,M.dark,band)
      for(const k of [-1,1]){
        g.drum(s*.184,.75,1.56+.113*k,.027,.041,M.iron,0x977f5b,6)
      }
    }
    for(let i=0;i<7;i++){
      const a=i*TAU/7
      g.ellipsoid(.296*sin(a),.532,1.56+.296*cos(a),.023,.024,.023,M.iron,0xb48561,5,4)
    }
    // Firebricks show through the embers below a turned iron hood.
    for(let i=-2;i<=2;i++)g.block(i*.241,1.009,.491,.218,.103,.182,M.lime,0x8e5136)
    for(let i=-4;i<=4;i++)g.rod([i*.137,1.086,.614],[i*.137,1.142,.626],.014,M.iron,band,5)
    g.rod([-.624,1.152,.628],[.624,1.152,.628],.019,M.iron,band,6)
    for(const side of [-1,1]){
      g.rod([side*.756,1.046,.358],[side*.756,1.602,.358],.016,M.iron,band,6)
      g.arch(side*.748,1.41,.401,.045,.048,.011,.026,M.dark,band,11,0,TAU,0)
      g.beam([side*.761,1.302,.418],[side*.761,1.432,.418],.027,.029,M.timber,walnut)
      g.rod([side*.761,1.333,.418],[side*.768,1.034,.448],.012,M.iron,band,6)
    }
    for(const y of [2.137,2.346])g.block(0,y,.47,1.799,.037,.082,M.dark,band)
    for(let j=0;j<10;j++)g.ellipsoid((j-4.5)*.174,2.345,.511,.013,.014,.017,M.iron,0xc18649,7,3)
  }
}


export function market(world) {
  const {land,furnish:{put,light},collision}=world
  const y=land.floor(bell.x,bell.z)
  const b=world.local(bell.x,y,bell.z,.116)
  const kit=(name,draw,lod=36,range=172)=>world.kit(name,draw,{cut:true,lod,range,shadow:1})
  b.put(kit('Belfry',frame,55,270),0,0,0)
  b.round(0,-.3,0,1.852,5.5,'bell')
  for(const z of [-.756,.756])light(b.pt(1.307,3.067,z),7.6,5.63)
  const bronze=b.put(kit('Bronze casting',bronzeBell),0,3.77,0)
  const tongue=b.put(kit('Clapper',clapper,0),0,3.77,0)
  world.belfry={bronze,tongue,rest:bronze.world.clone()}
  const plots=[
    ...merchants.map((v,i)=>[v.x,v.z,(i===0?-1:1)*PI/2,i]),
    [6.962,1.182,-PI/2-.039,3],[6.81,-4.172,-PI/2+.026,5],[-15.345,1.259,PI/2+.026,4],
    [-8.871,-6.86,.053,6],[8.952,12.416,PI-.027,4],[-13.689,12.914,PI+.3,5],
    [23.265,-9.027,PI+.007,3],[18.066,-9.056,PI-.006,6],[-47.341,-15.142,PI,4]
  ]
  const r=random(42418)
  const arts=[0,1,2,3,5,4,6,7,8,9,10,11]
  for(const [slot,[x,z,a,i]] of plots.entries()){
    const style=arts[slot]
    const h=land.floor(x,z)
    const l=world.local(x,h,z,a)
    l.put(kit('Market '+style,g=>stall(g,i,style),28,158),0,0,0)
    const board=l.put(kit('Trade shield '+style,g=>guildBoard(g,style),20,85),-1.306,2.818+(i%3)*.14,.779)
    l.rect(0,-.194,-.789,3.681,3.49,2.655,0,'stall')
    const vendor=l.pt(-.088,0,-.919)
    world.stalls.push({x:vendor[0],z:vendor[2],yaw:a+PI,index:i,style,board,rest:board.world.clone()})
    light(l.pt(1.514,2.143+(i%3)*.14,.687),7.85,5.27)
    if(style===8)light(l.pt(.047,1.619,-.126),2.173,2.481)
    if(i%3===0)l.put(world.furnish.shapes.cloth,0,.017,.424,.012,0xf4d6a5,1.054)
    for(const side of [-1,1]){
      const kind=r.pick(['vase','cask','crate'])
      const [u,v,w]=l.pt(side*r(1.7,1.965),0,r(.6,.824))
      if(!collision.blocked(u,w,.296))put(kind,u,w,a+r(-.157,.157),r(.65,.956))
    }
  }
  const f=world.local(hearth.x,7,hearth.z,PI)
  collision.circle(artisan.x,artisan.z,.34,7,1.84,'farrier')
  f.put(kit('Charcoal forge',forge,31,109),0,0,0)
  f.rect(0,0,0,1.742,2.49,1.39);f.round(0,0,1.56,.425,1.023)
  world.fires.push({p:f.pt(0,1.139,.09),size:.58})
  world.smoke.push(f.pt(0,4.374,-.33))
  light(f.pt(0,1.357,.574),19,6)
  for(const row of [
    [-11.379,13.54,17.7,5.981,13.223,15.33,1.005],
    [-5.517,11.391,17.314,-4.246,12.727,-14.461,1.867],
    [-21.5,13.3,10.74,14.57,14.863,3.593,2.74],
    [-20.32,12.39,-7.55,15.162,14.482,-2.36,2.28],
    [11.657,13.881,-15.72,15.617,14.238,-5.371,.96],
    [25.171,13.117,-15.511,33.046,14.418,-5.211,.757],
    [-36.22,13.78,4.33,-26.99,13.141,6.174,1.053],
    [5.7,13.84,22.164,-6.85,14.71,24.019,1.29]
  ])rope(world,...row)
  for(const [x,z,a] of [[-4.3,26,.27],[4.1,25.8,PI-.24],[4.26,12,PI],[-12.5,-6.4,0],[-12.61,8.4,PI],[12.62,-6.82,PI],[12.9,13.74,PI],[-4.21,-11.,0],
    [-28.61,14.76,PI],[-34.14,-16.6,.22],[33.1,-15.09,PI*1.5],[58.49,-14.51,PI*1.5],[44.382,11.174,PI],[53.096,10.9,.14],[-8.,-30.857,PI],[-15.4,-49.,0],[-8.91,-66.556,PI],[-56.4,-25.14,.17],[-68.,-17.413,PI],[-38.38,-16.619,PI],[-56.12,17.78,0],[-34.6,2.35,.15],[-26.1,-26.5,0]]) {
    if(!collision.blocked(x,z,.24))put('lamp',x,z,a,r(.85,1.14))
  }
  for(const [x,z,a,item] of [[-18.7,10.3,-.74,'hay'],[11.69,-1.72,-.18,'cart'],[-9.9,13.87,-1.25,'cart'],[-6.58,28.231,.1,'hay'],[53.943,-4.82,1.82,'cart'],[-47.,-29.56,.18,'cart'],[-54.726,4.942,.371,'hay']]){
    put(item,x,z,a,r(.817,.978))
  }
  for(const [x,z] of [[-10.745,-2.57],[-6.31,1.73],[4.93,-6.41],[-7.479,31.601],[7.479,31.601]])put('brazier',x,z,0,.802)
  put('cloth',-8.47,2.984,.07,1.159,7.017)
  put('cloth',-16.67,-1.1,.63,1.22,7.014)
}

export function trades(world){
  const r=random(7728),{furnish:{put,shapes},collision,land}=world
  const sign=style=>world.kit('Guild sign '+style,g=>{
    g.block(0,.12,.465,.084,.091,1.12,M.timber,walnut)
    g.beam([0,-.318,0],[0,.1,.482],.064,.064,M.timber,oak)
    g.at(0,.109,.659,PI*.5,()=>{
      if(style%3===1){
        for(const s of [-1,1]){
          g.rod([s*.248,.012,0],[s*.248,-.218,0],.011,M.dark,band,5)
          g.panel(0,-.537,s*.043,.663,.641,M.sign,0xecd7a6)
        }
        g.block(0,-.537,0,.736,.701,.081,M.timber,oak)
      }else guildBoard(g,style)
    })
  },{cut:true,range:72,lod:23,shadow:0})
  for(const {kind,p:[x,y,z],a} of world.props){
    if(collision.blocked(x,z,.296))continue
    const s=r(.716,1.04)
    put(r.chance(.3)?'vase':kind,x,z,a,s)
    if(!r.chance(.56))continue
    const u=x+sin(a)*.707,w=z+cos(a)*.707
    if(collision.blocked(u,w,.314))continue
    const tilt=r(-.31,.313)
    // Leave room for a laden horse between the boxes and the wall.
    if(!collision.blocked(u+sin(a)*1.674,w+cos(a)*1.674,.781))put('crate',u,w,a+tilt,s*.757)
  }
  for(const {x,z,a,w,d,y,h,plan} of world.houses){
    const l=world.local(x,y,z,a)
    const side=plan.off
    if(r.chance(.33))l.put(sign(Math.abs(Math.round(713*x+257*z))%12),w*.323*side,2.99,d*.5+.275,0,0xfce2ac,r(.95,1.27))
    if(r.chance(.56)){
      const [u,v,t]=l.pt(w*.323*side,2.137,d*.5+.256)
      put('lantern',u,t,a,.68,v)
    }
    if(r.chance(.64)){
      const [u,v,t]=l.pt(w*.367*side,0,d*.5+.574)
      if(!collision.blocked(u,t,.276))put('vase',u,t,a,r(.756,1.21))
    }
  }
}
const rotation=new Matrix4()
export function animateTown(world,game){
  const {bronze,tongue,rest}=world.belfry
  for(const {board,rest,style} of world.stalls){
    const swing=.036+game.storm*.146
    const t=game.visualTime*3.86+style*.674
    board.world.copy(rest).multiply(rotation.makeRotationX(swing*(.674*sin(t)+.17*sin(t*1.794))))
  }
  const time=game.visualTime-(game.ringTime??-100)
  const arc=time>10?0:sin(4.39*time)*Math.exp(-.316*time)
  bronze.world.copy(rest).multiply(rotation.makeRotationX(arc*1.05))
  tongue.world.copy(rest).multiply(rotation.makeRotationX(arc*.56))
  tongue.visible=game.step===4
}
