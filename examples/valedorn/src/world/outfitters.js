import {Matrix4} from 'three'
import {PI,TAU,cos,sin,tint} from '../math.js'
import {M} from './builder.js'
import {stripes} from './awning.js'
import {oak,walnut,gold,band,crate} from './furnishings.js'

const steel=0xd7d9d4,bronze=0xe2a452,flax=0xfbe4ba,cord=0xb78353
const hide=[0x804732,0x623827,0xa7633e,0x6b4635,0x432822]
const rx=(g,a,fn)=>g.nested(new Matrix4().makeRotationX(a),fn)

function blade(g,style,col){
  // Forged bevels run down both edges. A narrow recessed fuller stops just
  // short of the point. The pommels rest on the same rail as the guards.
  const grip=style===2?.202:.175
  g.rod([0,.038,.077],[0,.038,.077+grip],.021,M.leather,col,8)
  const metal=style?gold:steel
  const stop=.077+grip
  g.ellipsoid(0,.038,stop+.036,.041,.037,.029,style?M.gilt:M.iron,metal,9,5)
  if(g.detail){
    for(let i=0;i<=8;i++){
      const z=.079+i*(grip-.005)/8
      g.rod([0,.038,z],[0,.038,z+.007],i%8?.023:.026,i%8?M.leather:M.gilt,i%8?tint(col,1.51):metal,7)
    }
    g.ellipsoid(0,.062,stop+.058,.017,.013,.005,M.vial,style===2?0x7b1e1c:0x1e605d,7,4)
    g.rod([0,.038,stop+.056],[0,.038,stop+.072],.018,M.gilt,metal,7,.01)
  }
  for(const s of [-1,1]){
    const x=.117*s
    const y=.063+(style-1)*.039
    g.rod([0,.037,.069],[x,.037,y],.023,M.gilt,metal,7,.013)
    if(g.detail)g.ellipsoid(x,.037,y,.021,.023,.017,M.iron,metal,7,5)
  }
  const length=.493+style*.013
  if(!g.detail){
    g.beam([0,.041,.066],[0,.009,.066-length],.023,.062,M.steel,steel)
    return
  }
  g.rod([0,.013,.064],[0,.067,.064],.038,M.gilt,metal,7,.032)
  const profile=[[0,.006],[.21,.009],[.262,.014],[.472,.013],[1,.001]]
  for(const s of [-1,1]){
    const p=(i,b,z)=>{
      const [w,a]=profile[i]
      return [w*.047*s*b,.038-z*.036+a*b,.066-z*length]
    }
    const shape=[[1,0],[.807,.143],[.648,.789],[.517,.88],[.014,1]]
    for(let i=0;i<profile.length-1;i++){
      for(let j=0;j<shape.length-1;j++){
        const a=shape[j],b=shape[j+1]
        const face=[p(i,...a),p(i+1,...a),p(i+1,...b),p(i,...b)]
        const col=i===0?0x7b8184:i===3?0xfffae9:steel
        g.face(s>0?face:face.reverse(),M.steel,col)
      }
    }
  }
}
function casque(g,x,y,z,style){
  const steelColor=style?0xbdc7d2:0x8d9193
  const n=g.detail?22:10
  const brim=style?.252:.212
  g.lathe(x,y,z,[[.0,.195,.36],[.021,.197,.77],[.069,.188],[.169,.184],[.192,.201],[.203,brim],[.216,.186],[.267,.161],[.302,.121],[.329,.062],[.354,.019]],M.iron,steelColor,n)
  g.drum(x,y+.239,z,.178,.026,M.gilt,gold,n,.181)
  if(!g.detail)return
  g.drum(x,y+.019,z,.201,.023,M.gilt,bronze,n)
  for(let j=-6;j<=6;j++){
    const a=j*.243
    if(j%2===0)g.ellipsoid(x+.191*sin(a),y+.181,z+.191*cos(a),.011,.011,.009,M.gilt,gold,6,3)
    g.at(x+sin(a)*.189,y+.119,z+cos(a)*.189,a,()=>{
      if(Math.abs(j)<5&&j)g.block(0,.021,.003,.049,.026,.009,M.flat,0x100f0e)
      if(Math.abs(j)<4&&j)g.block(0,-.052,.006,.012,.041,.007,M.dark,0x3b352d)
    })
  }
  g.beam([x,y+.036,z+.199],[x,y+.214,z+.219],.017,.031,M.gilt,gold)
  g.ellipsoid(x,y+.352,z,.032,.024,.031,M.gilt,bronze,8,4)
}
function arms(g,r,h){
  for(let j=-3;j<=3;j++){
    const x=j*.305+r(-.016,.017)
    g.at(x,h,r(-.016,.022),r(-.119,.109),()=>blade(g,(j+4)%3,r.pick(hide)))
  }
  for(const s of [-1,1]){
    casque(g,s*1.337,h,.096,s>0)
    for(const i of [0,1]){
      if(s===1)g.block(0,1.193+i*.686,-1.724,2.911,.078,.113,M.timber,oak)
      g.block(s*1.354,.987,-1.823,.124,1.972,.086,M.timber,walnut)
    }
    g.at(s*.996,1.231,-1.571,s*-.193,()=>{
      // Planked heater boss, gilt rim and two concentric lines of tacks.
      g.rod([0,0,-.058],[0,0,.019],.419,M.planks,0xcd7444,g.detail?24:11)
      g.rod([0,0,.02],[0,0,.033],.386,M.leather,s>0?0x4d2629:0x245a64,21)
      if(!g.detail)return
      g.arch(0,0,.035,.381,.381,.034,.027,M.iron,steel,22,0,TAU,0)
      g.arch(0,0,.042,.319,.319,.008,.013,M.gilt,gold,21,0,TAU,0)
      g.ellipsoid(0,0,.029,.108,.108,.106,M.iron,steel,14,7)
      for(let i=0;i<18;i++){
        const a=i*TAU/18
        g.ellipsoid(.349*sin(a),.349*cos(a),.045,.013,.013,.012,M.gilt,bronze,6,4)
      }
    })
  }
  for(let i=-2;i<=2;i++){
    const x=i*.216,z=-1.506
    g.rod([x,.032,z+.128],[x,2.212,z-.157],.024,M.timber,i%2?oak:walnut,6)
    g.rod([x,2.148,z-.152],[x,2.573,z-.206],.077,M.steel,steel,6,.003)
    if(g.detail){
      g.rod([x,1.867,z-.112],[x,2.173,z-.155],.028,M.leather,0x7e412c,7)
      for(let j=0;j<3;j++)g.drum(x,2.082+j*.031,z-.142-j*.003,.032,.019,M.gilt,gold,7)
    }
  }
}

function roll(g,x,y,z,radius,length,leather,tone){
  const mat=leather?M.leather:M.linen,end=z+length*.5
  const n=g.detail?16:7
  g.rod([x,y,z-length*.5],[x,y,end],radius,mat,tone,n)
  if(!g.detail)return
  const rim=leather?tint(tone,1.373):tint(tone,1.617)
  for(const f of [-1,1]){
    const b=z+f*length*.236
    g.rod([x,y,b-.018],[x,y,b+.021],radius+.004,leather?M.leather:M.linen,leather?0x643620:0xe6bd89,n)
    for(let j=-1;j<=1;j+=2)g.rod([x,y,b+j*.018],[x,y,b+j*.018+.004],radius+.006,M.gilt,bronze,n)
  }
  // A continuous selvedge wraps around the spindle. It tightens near the core.
  const step=leather?12:15
  const amount=leather?3:5
  const bias=(x+length)*18
  const edge=(j,d)=>{
    const angle=j*TAU/step+bias
    const r=radius*(.207+.764*j/(amount*step))+d
    return [x+r*cos(angle),y+r*sin(angle),end+.004]
  }
  for(let j=0;j<amount*step;j++){
    g.face([edge(j,0),edge(j,.004),edge(j+1,.004),edge(j+1,0)],mat,rim)
  }
  g.rod([x,y,end+.006],[x,y,end+.011],radius*.186,M.timber,0x4b2d20,8)
}
function shoe(g,x,y,z,color){
  g.arch(x,y,z,.088,.102,.026,.02,M.iron,color,g.detail?16:8,-.243,PI+.241,0)
  for(const i of [-1,1]){
    g.block(x+.099*i,y-.049,z,.026,.066,.023,M.iron,color)
    if(g.detail){
      g.block(x+.099*i,y-.077,z,.035,.016,.035,M.gilt,bronze)
      for(const a of [0,.507,1.014])g.ellipsoid(x+i*.102*cos(a),y+.111*sin(a),z+.012,.005,.005,.003,M.dark,0x382717,5,3)
    }
  }
}
function saddle(g,x,y,z,col){
  // The front arch, cantle, skirt, seat and hanging straps are separate pieces.
  g.at(x,y,z,-.296,()=>{
    for(const side of [-1,1]){
      const a=side*.261
      g.block(a*.877,.156,-.036,.062,.312,.362,M.timber,walnut)
      g.ellipsoid(a,.207,0,.078,.193,.273,M.leather,tint(col,1.134),11,6)
      g.ellipsoid(a*.946,.089,-.083,.071,.077,.132,M.leather,0x593029,11,6)
      if(g.detail){
        g.beam([a*1.233,.084,.125],[a*1.251,.314,.015],.038,.014,M.leather,0xab673c)
        g.ellipsoid(a*1.289,.292,.022,.014,.015,.016,M.gilt,gold,6,4)
        g.rod([a,.271,.213],[a*.879,.446,.194],.031,M.leather,tint(col,1.361),8)
        g.rod([a*.967,.314,.21],[a,.119,.265],.014,M.leather,0xba6b39,6)
        g.arch(a*.995,.067,.267,.051,.054,.009,.02,M.gilt,gold,13,0,TAU,0)
        g.rod([a-.048,.023,.271],[a+.048,.023,.271],.013,M.iron,steel,6)
      }
    }
    g.ellipsoid(0,.336,.014,.321,.108,.342,M.leather,0x70402a,16,9)
    g.ellipsoid(0,.432,-.23,.274,.18,.087,M.leather,col,14,7)
    g.ellipsoid(0,.479,.199,.231,.069,.072,M.leather,tint(col,1.273),13,7)
    g.drum(0,.526,.213,.055,.153,M.leather,col,9,.028)
    g.ellipsoid(0,.6,.212,.071,.028,.059,M.gilt,bronze,9,4)
    if(g.detail)for(let j=-4;j<=4;j++){
      const a=j*.309
      g.ellipsoid(.201*sin(a),.425+.123*cos(a),-.142,.011,.012,.012,M.gilt,gold,5,3)
    }
  })
}
function tackle(g,r,h){
  for(const i of [0,1,2]){
    roll(g,-1.405+i*.354,h+.151,-.031,.15,.709,true,r.pick(hide))
  }
  for(let i=0;i<2;i++)roll(g,-1.227+i*.354,h+.394,-.033,.149,.731,true,r.pick(hide))
  saddle(g,1.027,h,-.018,0x8d5239)
  for(let i=0;i<3;i++){
    for(let j=0;j<3;j++){
      const u=-.323+i*.348,z=(j-1)*.268
      g.at(u,h+.015,z,r(-.52,.515),()=>rx(g,-PI/2,()=>shoe(g,0,0,0,r.pick([0x889098,0xcccecb,0xa7a6a1]))))
    }
  }
  g.block(0,1.483,-1.836,2.976,.115,.087,M.timber,oak)
  g.block(0,2.157,-1.845,2.976,.094,.087,M.timber,walnut)
  for(let i=-3;i<=3;i++){
    const x=i*.427,c=r.pick(hide)
    const length=r(.145,.263)
    for(const y of [2.142,1.469]){
      g.arch(x,y-length,-1.731,.132,length,.022,.034,M.leather,c,16,0,TAU,0)
      g.drum(x,y+.014,-1.731,.029,.053,M.gilt,bronze,7)
      g.rod([x,y,-1.849],[x,y,-1.685],.019,M.dark,band,5)
      if(g.detail)g.arch(x,y-length*2-.044,-1.729,.05,.051,.012,.014,M.gilt,gold,9,0,TAU,0)
    }
  }
}


function dyer(g,r,h){
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.522
    g.hanging(x,2.771,-1.764,.542,r(1.656,2.655),i%2===0?M.rug:M.trim,
      r.pick([0xf4dcc6,0xd29882,0x91bbc9,0xdbc9a5,0xf4db85]),.046,i)
  }
  for(let level=0;level<3;level++){
    for(let i=0;i<(level===2?2:level===1?4:6);i++){
      const x=-1.453+(i+level*.5)*.282
      roll(g,x,h+.137+level*.243,r(-.048,.02),.136,r(.653,.721),false,r.pick(stripes))
    }
  }
  for(let i=0;i<5;i++){
    const y=h+.038+i*.073,c=i%2?flax:r.pick(stripes)
    g.at(.695+r(-.023,.023),y,-.119,r(-.091,.087),()=>{
      g.block(0,0,0,.603,.071,.574,M.linen,c)
      g.rod([-.296,0,.286],[.296,0,.286],.037,M.linen,c,7)
      if(g.detail)for(const x of [-.237,.237]){
        g.rod([x-.013,0,.287],[x+.013,0,.287],.039,M.linen,i%2?0x9f422b:gold,8)
        g.block(x,.038,.003,.026,.006,.56,M.linen,i%2?0x9f422b:gold)
      }
    })
  }
  for(let i=0;i<9;i++){
    const x=i<6?1.233+(i%2)*.219:.479+(i-6)*.183
    const y=h,t=r(.143,.283),z=i<6?Math.floor(i/2)*.254-.258:.297
    const c=r.pick(stripes),d=r(.073,.088)
    g.drum(x,y+t*.479,z,d,t*.841,M.linen,c,11)
    if(g.detail){
      for(const k of [0,t-.023])g.drum(x,y+k+.012,z,d*1.151,.025,M.timber,oak,11)
      g.drum(x,y+t,z,d*.42,.078,M.timber,walnut,8)
      for(let j=1;j<6;j++)g.drum(x,y+t*j/7,z,d+.003,.007,M.linen,tint(c,1.38),10)
    }
  }
}

// A recurved yew bow is built with the thumb side of the stave uppermost.
function bow(g,x,y,z,t,angle,c){
  g.at(x,y,z,angle,()=>{
    const curve=(s,a)=>[s*t*a,.033+t*(.203*cos(a*PI*.5)+.031*sin(2*PI*a)),0]
    const n=g.detail?12:5
    for(const s of [-1,1]){
      for(let i=0;i<n;i++){
        const a=curve(s,i/n),b=curve(s,(i+1)/n)
        g.rod(a,b,.024-.015*i/n,i===0?M.leather:M.timber,i===0?0x6b432b:c,6,.024-.015*(i+1)/n)
      }
      if(g.detail){
        g.rod(curve(s,1),curve(s,.95),.014,M.leather,0xbd8241,6,.012)
        g.rod(curve(s,.09),curve(s,.124),.024,M.gilt,gold,7)
      }
    }
    g.rod(curve(-1,1),curve(1,1),.0022,M.linen,cord,4)
  })
}
function arrow(g,x,y,z,dy,tone,dim){
  const end=y+dy
  g.rod([x,y,z],[x,end,z],.007,M.timber,oak,5)
  if(!dim)g.rod([x,y,z],[x,y-.067,z],.021,M.steel,steel,5,.001)
  for(let k=0;k<3;k++){
    g.at(x,end,z,TAU*k/3,()=>{
      const tip=[.033,-.018,0]
      g.face([[.004,-.161,0],[.033,-.068,0],tip,[.002,-.031,0]],M.linen,tone)
    })
  }
  if(g.detail)g.drum(x,end-.164,z,.009,.028,M.linen,0x9b3527,6)
}
function quiver(g,x,y,z,r,c){
  const R=.123
  g.lathe(x,y,z,[[.003,.089,.497],[.068,.107],[.337,.098],[.499,R],[.541,R-.009],[.51,.087,.38],[.384,.051,.16]],M.leather,c,12)
  for(const q of [.045,.372,.498]){
    const u=q===.498?.127:.109
    g.drum(x,y+q,z,u,.024,M.gilt,bronze,12)
  }
  const n=g.detail?11:4
  for(let i=0;i<n;i++){
    const a=i*2.39996
    const t=r(.037,.134)
    g.at(x,y+.352,z,a,()=>rzArrow(t))
  }
  function rzArrow(t){
    g.nested(new Matrix4().makeRotationZ(t),()=>arrow(g,-t*.424,0,0,r(.362,.563),r.pick([flax,0xc75e38,0xe0c793,0x497465]),true))
  }
}
function fletcher(g,r,h){
  const wood=[0xf4cc89,0xda9055,0xcc905f,0xd69653]
  for(let i=-1;i<=1;i++){
    bow(g,-.048,h-.007,i*.237,r(.771,.923),r(-.037,.047),r.pick(wood))
  }
  for(let i=0;i<3;i++){
    const x=-1.353+(i%2)*.271
    quiver(g,x,h,i===2?.139:-.193,r,r.pick(hide))
  }
  crate(g,1.293,h,0,.517,.134,.762,true,oak)
  for(let i=0;i<(g.detail?24:6);i++){
    const u=(i%8-3.5)*.048
    g.at(1.293+u,h+.104+.04*Math.floor(i/8),r(-.352,-.296),r(-.045,.045),()=>{
      rx(g,PI/2,()=>arrow(g,0,0,0,.634,i%3?flax:0xcb543e,false))
    })
  }
  for(let i=-4;i<=4;i++){
    g.at(i*.341+.104,1.458,-1.697,0,()=>{
      // Stand the bows on their tips against the rear rack.
      g.nested(new Matrix4().makeRotationZ(PI/2),()=>{
        bow(g,0,0,0,r(.812,1.12),0,r.pick(wood))
      })
    })
  }
  for(const y of [1.212,1.723]){
    g.block(0,y,-1.784,3.146,.089,.077,M.timber,walnut)
    if(g.detail)for(let i=-4;i<=4;i++)g.rod([i*.341-.079,y,-1.783],[i*.341-.079,y,-1.613],.021,M.timber,oak,6)
  }
}

export function outfit(g,r,h,style){
  const make={1:arms,2:tackle,6:dyer,9:fletcher}
  make[style]?.(g,r,h)
}


export function sampleGear(g,k){
  if(k===1||k===7){
    g.rod([.073,0,0],[-.066,0,0],.019,M.leather,0x88432a,7)
    g.rod([-.062,.056,0],[-.062,-.056,0],.011,M.gilt,gold,7)
    g.rod([-.064,0,0],[-.123,0,0],.022,M.iron,steel,7)
    g.ellipsoid(.077,0,0,.023,.023,.026,M.gilt,gold,7,4)
    const a=[-.13,0,.014],b=[-.13,.028,0],c=[-.13,-.028,0]
    const d=[-.431,.006,0],e=[-.13,0,-.014]
    for(const pts of [[b,a,d],[a,c,d],[e,b,d],[c,e,d]])g.face(pts,M.steel,steel)
  }
  if(k===2){
    g.arch(-.109,-.057,0,.103,.093,.027,.021,M.iron,steel,15,-.739,PI+.739,0)
    for(let s of [-1,1])g.rod([-.109+s*.09,-.129,0],[-.109+s*.068,-.174,0],.012,M.iron,steel,7)
  }
  if(k===9)g.nested(new Matrix4().makeRotationZ(PI*.5),()=>arrow(g,0,-.294,0,.668,flax,false))
}
