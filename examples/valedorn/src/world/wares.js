// The counters are built in stall space. +Z is the customer's side and the
// correct height is shared by the traders' hand targets and the stock.
import {Matrix4} from 'three'
import {PI,TAU,cos,sin,random,tint} from '../math.js'
import {M,unit} from './builder.js'
import {oak,walnut,gold,band,crate,cask} from './furnishings.js'
import {stripes} from './awning.js'
import {outfit} from './outfitters.js'

const flax=0xefd9b0,cord=0xcdaa71,bronze=0xcf9450,steel=0xcad1d6
export const counterHeight=.97
const h=counterHeight
const rx=(g,a,fn)=>g.nested(new Matrix4().makeRotationX(a),fn)
const rz=(g,a,fn)=>g.nested(new Matrix4().makeRotationZ(a),fn)
const glaze=[0x6eacb2,0xc5683c,0xf5d59b,0xfdc689,0x86a992,0x65b3d4]
const shades=[0x1e6562,0x234e50,0xb94521,0x783119,0xd7852d,0x892533,0x486582,0x17394c]

// Unlike a straight lathe, smooth across neighbouring profile segments, and
// map the UVs to the actual profile. A slight bend breaks the axis of symmetry.
function turned(g,x,y,z,shape,radius,height,mat,color,n,opts={}){
  const {bend=0,lobes=0,extent=0,phase=0,lid=false,flatten=1,blush=0}=opts
  const end=shape.length-1
  for(let j=0;j<=end;j++){
    const [y0,r0,occ=1]=shape[j]
    const [yb,rb]=shape[Math.max(0,j-1)],[yt,rt]=shape[Math.min(end,j+1)]
    const up=(rb-rt)*radius,side=(yt-yb)*height
    for(let i=0;i<=n;i++){
      const u=i/n,a=u*TAU+phase,sa=sin(a),ca=cos(a)
      const leafy=1.+extent*cos(lobes*a+y0*.61)
      const x0=r0*sa*leafy,z0=r0*ca*leafy
      const p=[x+x0*radius+y0*y0*bend,y+y0*height,z+z0*radius*flatten]
      const spin=a+(r0>.01?extent*lobes*sin(lobes*a+y0*.61):0)
      const normal=unit([side*sin(spin),up,side*cos(spin)/flatten])
      const c=blush?tint(color,1.-blush*(.5+.5*sin(a-1.163))):color
      const uv=lid?[.5+x0*.483,.5+z0*.483]:[u,y0]
      const k=g.vertex(p,normal,uv,mat,c,occ)
      if(i&&j)g.quad(k-n-2,k-n-1,k,k-1)
    }
  }
}
function shelf(g,level,w=2.987){
  g.block(0,level,-1.642,w,.073,.424,M.timber,oak)
  for(const b of [-1,1]){
    const x=(w*.5-.121)*b
    g.block(x,level*.5,-1.846,.095,level,.106,M.timber,walnut)
    if(g.detail)g.beam([x,level-.281,-1.824],[x,level-.041,-1.468],.052,.054,M.timber,walnut)
  }
  return level+.037
}
function bar(g,y,z,top){
  g.rod([-1.716,y,z],[1.716,y,z],.034,M.timber,walnut,8)
  for(const x of [-1.657,1.657]){
    g.beam([x,y,z],[x*1.046,top+.48,z],.046,.057,M.timber,walnut)
    g.rod([x-.052,y,z],[x+.052,y,z],.041,M.linen,cord,7)
  }
}
function twine(g,x,y,z,rad,width=.02){
  g.drum(x,y,z,rad,width,M.linen,cord,9,rad,{caps:false})
  if(g.detail){
    g.drum(x,y+width*.3,z,rad+.001,width*.197,M.timber,walnut,9,rad+.001,{caps:false})
    g.ellipsoid(x,y,z+rad,.008,.008,.006,M.linen,flax,5,3)
  }
}

const flask=[[0,.04,.371],[.012,.81,.59],[.057,.974,.72],[.143,1],[.487,.973],[.592,.93],[.642,.874],[.719,.444],[.769,.338],[.931,.326],[.946,.449],[.992,.446],[1,.283,.66]]
const bulb=[[0,.04,.371],[.014,.61,.566],[.071,.827,.721],[.211,1],[.374,.983],[.477,.803],[.562,.393],[.67,.275],[.948,.26],[.959,.376],[1,.352],[1,.23]]
export function bottle(g,x,y,z,s,tone,wide=false){
  const r=.078*s*(wide?1.347:1.)
  const height=.274*s
  if(!g.detail){
    g.drum(x,y+height*.477,z,r,height*.934,M.vial,tone,6,r*.58)
    return
  }
  turned(g,x,y,z,wide?bulb:flask,r,height,M.vial,tone,11)
  g.drum(x,y+height*1.049,z,r*.241,height*.14,M.timber,oak,7,r*.279)
  const ink=wide?0xead2a0:0xe1bd88
  const belt=(a,b,c,col,mat)=>g.drum(x,y+height*a,z,r*b,height*c,mat,col,11,r*b,{caps:false})
  if(wide){
    belt(.332,1.002,.081,0xe8b458,M.gilt)
    for(const v of [.159,.406])belt(v,v<.3?.988:.958,.038,0xcf8b3e,M.gilt)
  }else{
    belt(.341,1.027,.234,ink,M.linen)
    for(const v of [.252,.429])belt(v,1.038,.013,0x8a4e28,M.leather)
    g.ellipsoid(x,y+height*.342,z+r*1.031,.021*s,.021*s,.005*s,M.wax,0x9a2325,8,4)
    g.ellipsoid(x,y+height*.342,z+r*1.093,.011*s,.012*s,.0026*s,M.gilt,bronze,7,3)
  }
  twine(g,x,y+height*.863,z,r*(wide?.308:.376),height*.117)
}
const jar=[[0,0,.39],[.012,.662,.615],[.032,.721,.74],[.071,.687,.81],[.218,.85],[.414,1],[.562,.99],[.676,.877],[.8,.5],[.876,.377],[.948,.394],[.979,.48],[1,.452],[1,.358,.775],[.966,.332,.666],[.789,.286,.12],[.63,0,.067]]
const bowl=[[0,0,.381],[.012,.415,.53],[.15,.457,.721],[.223,.572],[.596,.827],[.912,.969],[.959,1],[1,.982],[1,.928],[.84,.871],[.49,.676,.82],[.277,.446,.638],[.212,0,.571]]
function pitcher(g,x,y,z,r,t,c,ears=0,profile=jar){
  if(!g.detail){
    g.drum(x,y+t*.445,z,r,t*.89,M.vial,c,7,r*.693)
    return
  }
  turned(g,x,y,z,profile,r,t,M.slip,c,16)
  if(!ears)return
  const lip=t*.927
  for(let i=0;i<ears;i++){
    const sign=i?-1:1
    const p=a=>[x+sign*r*(.747+.476*cos(a)),y+lip-t*.221*(1-sin(a)),z]
    for(let j=0;j<9;j++){
      const a=j*.283-1.29,b=(j+1)*.283-1.29
      g.rod(p(a-.046),p(b+.046),r*.092,M.vial,tint(c,.842),7)
    }
    g.rod(p(1.257),[x+sign*.347*r,y+lip,z],r*.087,M.vial,tint(c,.839),7,r*.119)
  }
}

function counter(g,w,k,r){
  const plank=r.pick([0xe4b36e,0xad7a42,0xe4c195,0xcf9a73])
  g.block(0,.919,0,w,.092,.916,M.planks,plank)
  g.block(0,.444,0,w-.19,.833,.768,M.planks,oak,{foot:.39,top:false,bottom:false})
  for(let i of [-1,1]){
    const u=i*(w*.5-.127)
    g.block(u,.471,.403,.137,.916,.112,M.timber,plank)
    if(!g.detail)continue
    g.block(0,.219*i+.486,.392,w-.23,.078,.055,M.timber,walnut)
    for(let j=0;j<4;j++)g.ellipsoid(u,.212*j+.149,.457,.014,.014,.012,M.iron,band,6,3)
  }
  // The runner continues over the rounded lip. Folds gather near the rail.
  const widths=[1.84,2.48,1.473,2.991,1.557,2.42,2.783,1.65,1.631,1.994,2.87,1.177]
  const cloth=stripes[k],offset=r(-1,1)*(w*.449-widths[k]*.5)
  const width=widths[k],height=r(.459,.757)
  g.face([[offset-width*.5,.969,.46],[offset+width*.5,.969,.46],[offset+width*.5,.969,-.457],[offset-width*.5,.969,-.457]],M.canvas,cloth)
  const n=g.detail?38:9,m=g.detail?6:2,fringe=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const u=i/n,t=j/m,a=u*width
    const b=cos(a*18+k)+.306*cos(a*27+4.13)+.152*cos(a*41)
    const x=offset+(u-.5)*width+t*.013*sin(7*u+k)
    const y=.969-t*(height+.037*cos(7*u+3*k)+.017*b)
    const z=.464+.012*Math.sqrt(t)+(.051+.033*b)*t
    const p=[x,y,z]
    const norm=unit([t*.68*sin(a*18+k),j===0?.8:-.077,1])
    const id=g.vertex(p,norm,[u,t],M.valance,tint(cloth,1.124),.861+.1*b,.037*t*t)
    if(i&&j)g.quad(id-n-2,id-1,id,id-n-1)
    if(g.detail&&j===m&&i%2===0)fringe.push(p)
  }
  // Append the fringe only after finishing the contiguous strip of cloth.
  for(const p of fringe){
    const [x,y,z]=p
    g.rod(p,[x,y-.052,z+.001],.004,M.linen,flax,4,.008)
  }
}


// A market apple has a recessed stem. Pears taper towards an off-centre neck.
const pip=[[.087,.04,.43],[.005,.461,.63],[.174,.817,.7],[.469,.994,.89],[.682,.979],[.84,.881],[.983,.548],[.941,.251,.84],[.861,0,.432]]
const pear=[[.03,0,.461],[0,.486,.64],[.119,.841,.78],[.34,1],[.57,.783],[.78,.483],[.96,.359],[1,.114],[.964,0,.517]]
const beet=[[.016,0,.34],[.119,.406,.693],[.422,.946,.871],[.646,1],[.886,.737],[.982,.34],[1,.17],[.955,0,.63]]
const reds=[0xe42b16,0xbb1e11,0xe03d19,0xf0751f,0xcf201e]
const greens=[0xa5ba42,0xe5c452,0xbcca43,0xc0c448,0x99b73d]
const plums=[0x78567d,0x624877,0x583367,0x585687,0x7f365c]
const purple=[0x992835,0x843046,0x671e37,0x964244,0x752330]
function leaf(g,x,y,z,length,w,tone){
  const a=[x,y,z],b=[x+length*.47,y+.009,z-w],c=[x+length,y-.011,z-.007]
  const d=[b[0],b[1]+.009,z+w*.87],e=[b[0],b[1]+.016,z]
  for(const path of [[a,d,e],[a,e,b],[b,e,c],[e,d,c]])g.face(path,M.rind,tone,{ao:[.76,1,.82],normal:[0,.971,.234]})
}
function fruit(g,x,y,z,size,mode,r,trim=true){
  const type=[pip,pear,beet][mode],tall=mode===1
  const color=r.pick([reds,greens,purple][mode])
  const amount=size*(tall?2.974:2.019)
  const bend=r(-.147,.297)*size
  g.at(x,y,z,r(0,TAU),()=>rz(g,r(-.519,.519),()=>{
    turned(g,0,0,0,type,size,amount,M.orchard,color,trim?10:7,
      {lobes:5,extent:.031,bend,blush:.244})
    if(!trim)return
    if(mode===2){
      for(let j=0;j<3;j++){
        const end=amount+r(.045,.149)
        g.at(0,amount,0,TAU*j/3,()=>{
          g.rod([bend,-.012,0],[bend+.042,end-amount,0],.005,M.rind,color,4,.002)
          leaf(g,bend+.034,end-amount,0,.106,.037,r.pick([0x768239,0x3d7439,0x768043]))
        })
      }
    }else{
      const u=.014+bend
      g.rod([bend,amount*(tall?.936:.831),0],[u,amount+.021,-.001],.003,M.timber,0x806043,4,.004)
      if(r.chance(.274))leaf(g,u,amount+.018,0,.064,.017,r.pick([0x648632,0x49772e,0x647734]))
    }
  }))
}
function cluster(g,x,y,z,r,detail=true){
  const color=r.pick(plums),s=r(.876,1.089)
  if(!detail){
    g.ellipsoid(x,y+.071,z,.087,.078,.117,M.orchard,color,6,4)
    return
  }
  const a=r(-.961,.958)
  g.at(x,y,z,a,()=>rx(g,.264,()=>{
    for(let j=0;j<4;j++){
      const n=7-j*1.56
      for(let i=0;i<n;i++){
        const angle=i*TAU/Math.ceil(n)+j*1.321
        const radius=s*(.068-j*.015),u=radius*sin(angle),v=radius*cos(angle)
        const size=s*r(.028,.036)
        g.ellipsoid(u,.082+v,-.079+j*.048,size,size*.971,size*1.216,M.orchard,tint(color,r(.79,1.212)),7,5,.43)
      }
    }
    g.rod([0,.096,-.068],[.058,.172,-.141],.004,M.timber,0x806339,4)
    if(r.chance(.661))leaf(g,.032,.165,-.131,.104,.044,0x668b3d)
  }))
}
function tray(g,x,y,z,mode,r,show=true){
  const col=r.pick([0xc78358,0xf2c590,0xe2a777,0xd1ae87])
  const detail=g.detail&&show
  const height=.147
  crate(g,x,y,z,.908,height,.758,true,col)
  const c=[reds,greens,purple,plums][mode]
  if(!g.detail){
    for(let i=0;i<6;i++)g.ellipsoid(x+(i%3-1)*.264,y+.161,z+(Math.floor(i/3)-.5)*.266,.149,.118,.187,M.orchard,r.pick(c),6,3)
    return
  }
  g.block(x,y+.036,z,.837,.068,.709,M.timber,walnut,{bottom:false})
  if(mode===3){
    for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++){
      cluster(g,x+i*.161+r(-.021,.021),y+.089+.023*(1.-Math.abs(i)*.5),z+j*.202+r(-.027,.033),r,detail)
    }
    if(detail)for(let i=0;i<6;i++)cluster(g,x+(i%3)*.174-.181,y+.212,z+(i<3?.105:-.097)+r(-.033,.035),r)
    return
  }
  for(let layer=0;layer<2;layer++){
    const n=6-layer,m=5-layer
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const u=x+(i-(n-1)*.5)*.138+r(-.011,.011)
      const v=z+(j-(m-1)*.5)*.137+r(-.012,.011)
      const rad=r(.058,.072)*(mode===1?.912:1)
      const level=y+.067+layer*(mode===1?.123:.103)+r(-.006,.009)
      if(layer&&i*j%2===0&&r.chance(.13))continue
      if(detail)fruit(g,u,level,v,rad,mode,r,layer===1||j===4||i%5===0)
      else g.ellipsoid(u,level+.061,v,rad,rad*(mode===1?1.368:.993),rad,M.orchard,r.pick(c),6,3)
    }
  }
}
function rootBraid(g,x,y,z,r){
  const gold=r.chance(.469)
  const n=r.int(4,8)
  const end=y-n*.064
  g.rod([x,end,z],[x,y,z],.012,M.linen,cord,5)
  const colors=gold?[0xe0a439,0xf5c165,0xd87e23]:[0xf6e7d3,0xe1cfaa,0xffd9bf]
  for(let i=0;i<n;i++){
    const c=r.pick(colors),t=end+.064*i,u=x+.044*cos(i*2.394),v=z+.04*sin(i*2.394)
    if(!g.detail)g.ellipsoid(u,t,v,.058,.058,.058,M.orchard,c,6,3)
    else{
      turned(g,u,t-.051,v,gold?beet:pip,.059,.103,M.orchard,c,14,{lobes:7,extent:gold?.019:.099})
      g.rod([u,t+.036,v],[x,t+.112,z],.012,M.rind,cord,5,.006)
      for(let j=-1;j<2;j++){
        g.rod([u+j*.006,t-.043,v],[u+j*.012,t-.072,v+.016],.002,M.timber,cord,3)
      }
    }
  }
  twine(g,x,y-.061,z,.025,.069)
}
function carrots(g,x,y,z,r){
  crate(g,x,y,z,.91,.131,.756,true,0xdfba87)
  for(let j=0;j<3;j++)for(let i=0;i<9;i++){
    const u=(i-4)*.089+r(-.013,.014)
    const col=r.pick([0xea6d12,0xf98a28,0xed6520,0xd95115,0xf8ac44])
    g.at(x+u,y+.069+j*.086,z+(j%2?r(.144,.192):r(-.194,-.126)),j%2?PI+r(-.273,.23):r(-.243,.256),()=>{
      const root=r(.339,.473),a=[0,0,0],b=[r(-.021,.011),-.057,root]
      g.rod(a,b,.046,M.rind,col,g.detail?9:5,.009)
      if(!g.detail)return
      g.ellipsoid(0,0,0,.054,.053,.042,M.orchard,col,8,4)
      for(let l=-2;l<=2;l++){
        const t=l*.022+r(-.031,.034),v=r(.076,.186)
        const q=[t,v,-r(.139,.201)]
        g.rod(a,q,.004,M.rind,0x71872b,4,.003)
        g.face([q,[q[0]+.017,v-.048,q[2]+.055],[.002,.024,-.033],[q[0]-.018,v-.077,q[2]+.061]],M.rind,l%2?0x69873b:0x346328,{normal:[0,.912,.411]})
      }
    })
  }
}
function greengrocer(g,r,vegetables){
  tray(g,-1.049,h,-.018,vegetables?2:0,r)
  if(vegetables){
    carrots(g,.009,h,-.01,r)
    for(const x of [-1.459,-1.137,-.823,.954,1.19,1.437])rootBraid(g,x,2.597,-.568,r)
  }else tray(g,0,h,-.018,1,r)
  tray(g,1.045,h,-.018,vegetables?1:3,r)
  for(let i of [-1,1]){
    const x=i*1.032
    crate(g,x,0,-1.542,.908,.935,.785)
    tray(g,x,.942,-1.532,vegetables?2:i>0?0:1,r,false)
  }
  if(vegetables)return
  fruit(g,-.525,h,.373,.055,0,r)
  fruit(g,.521,h,.369,.052,1,r)
}


// Standing bundles and upside-down drying herbs share the same stems.
function bundle(g,x,y,z,r,inverted=false,grain=false){
  const t=inverted?-1:1
  g.rod([x,y,z],[x,y+t*.312,z],.044,M.rind,grain?0xf3c268:0x8b863e,7,.071)
  const warm=[0xe0b264,0xfbc570,0xd99a3f],young=[0x467444,0x7e9e42,0x427142,0x7a8930]
  for(let i=0;i<(g.detail?24:6);i++){
    const v=r(.348,.581),p=i*TAU*.618,u=sin(p)*r(.069,.173),w=cos(p)*r(.072,.164)
    const leafTone=r.pick(grain?warm:young)
    const a=[x,y+t*.083,z],b=[x+u*.776,y+t*v*.765,z+w*.776],tip=[x+u,y+t*v,z+w]
    if(g.detail)g.rod(a,b,.0043,M.rind,leafTone,4,.003)
    if(grain){
      g.rod(b,tip,.018,M.rind,leafTone,5,.005)
      if(g.detail&&i%2===0)g.rod(b,[x+u*1.053,y+t*(v+.062),z+w*1.053],.002,M.rind,cord,3)
    }else{
      const [m,n,l]=b,q=.031
      const points=[a,[m+q*cos(p),n,l-q*sin(p)],tip,[m-q*cos(p),n,l+q*sin(p)]]
      g.face(points,M.rind,leafTone,{normal:unit([u,.27,w]),ao:[.66,.944,.816,.914]})
      if(g.detail&&i%4===0)g.rod(b,tip,.015,M.rind,r.pick([0xbc6261,0x764567,0xbdb16f]),6,.01)
    }
  }
  twine(g,x,y+t*.124,z,.06,.053)
}
function apothecary(g,r){
  for(let j=0;j<2;j++){
    const y=shelf(g,1.081+j*.52)
    for(let i=-5;i<6;i++){
      const x=i*.262
      if(i%4===1){
        pitcher(g,x,y,-1.607,.108,r(.249,.398),r.pick(glaze))
      }else bottle(g,x,y,-1.612,r(.683,1.278),r.pick(shades),r.chance(.424))
    }
  }
  // Tall potions in back and a few corked samples at the front.
  for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
    const x=-.961+i*.226+r(-.019,.019)
    bottle(g,x,h,-.259+j*.254+r(-.023,.026),r(.832,1.26)-.161*j,r.pick(shades),r.chance(.417))
  }
  const green=0x83adb4
  for(const [x,z,tone,dy,c] of [[-.209,.147,0xdbc894,.116,0xb12829],[.32,.241,green,.104,0x6b8041],[.685,-.078,0xedb88a,.176,0xe9a723]]){
    const R=.196
    pitcher(g,x,h,z,R,dy,tone,0,bowl)
    g.ellipsoid(x,h+.81*dy,z,.167,.089,.167,M.rind,tint(c,.796),16,7)
    if(g.detail)for(let i=0;i<144;i++){
      const t=i*2.3994,u=Math.sqrt((i+.5)/144)
      const v=Math.sqrt(1-u*u)
      const rad=r(.015,.021)
      const x0=x+.164*u*cos(t),z0=z+.159*u*sin(t)
      g.ellipsoid(x0,h+dy*.809+.096*v+r(-.005,.006),z0,rad,rad*.933,rad*.925,M.orchard,tint(c,r(.74,1.284)),6,4)
      if(c===0xb12829&&i%3===0)g.rod([x0,h+dy*.84+.11*v,z0],[x0+.018,h+dy*.84+.141*v,z0+.023],.002,M.timber,walnut,3)
    }
  }
  pitcher(g,1.481,h,-.282,.132,.268,0x79a7ab)
  bundle(g,1.481,h+.182,-.281,r)
  g.lathe(1.212,h,0,[[0,.172],[.037,.181],[.071,.135],[.149,.162],[.277,.219],[.294,.203],[.276,.179],[.123,.076],[.119,.01]],M.lime,0xe8d9bf,17)
  for(const y of [.063,.221,.25])g.drum(1.212,h+y,0,y===.063?.158:y===.221?.198:.209,.009,M.gilt,bronze,17)
  g.rod([1.156,h+.136,.013],[1.38,h+.479,-.12],.049,M.lime,0xe6dbc9,9,.037)
  g.ellipsoid(1.384,h+.48,-.12,.057,.058,.054,M.lime,0xf0debd,8,5)
  for(const x of [-1.478,-1.179,-.911,.787,1.182,1.419])bundle(g,x,2.591,-.566,r,true)
}
const crust=[[0,0,.37],[.009,.621,.59],[.109,.883,.78],[.281,.989,.921],[.423,.981],[.642,.863],[.796,.657],[.944,.413],[1,.001]]
function loaf(g,x,y,z,r,t,small=false){
  const flatten=r(.572,.812)
  const c=r.pick([0xfff4e3,0xffdbca,0xead5c9,0xd5c3a8,0xfffcea])
  g.at(x,y,z,r(-.317,.338),()=>{
    if(g.detail){
      turned(g,0,0,0,crust,t,t*(small?.589:.758),M.rye,c,small?11:17,
        {extent:.022,lobes:3,flatten,lid:true})
    }else g.ellipsoid(0,t*.293,0,t,t*.328,t*flatten,M.rye,c,7,4)
  })
}
function cheese(g,x,y,z,r,radius,level=1){
  const t=radius*.699
  for(let i=0;i<level;i++)g.at(x,y+t*i,z,r(-.5,.5),()=>{
    const c=r.pick([0xfaad48,0xffd28a,0xf29a31,0xfacd70,0xfcd682])
    const profile=[[0,.896,.611],[.105,.982,.83],[.291,1],[.811,1],[.941,.954],[1,.831],[.969,.01]]
    if(!g.detail)g.drum(0,t*.5,0,radius,t,M.rind,c,9)
    else{
      turned(g,0,0,0,profile,radius,t,M.rind,c,19,{extent:.012,lobes:4})
      g.drum(0,t*.492,0,radius*1.017,.028,M.linen,0x994226,18,radius*1.018,{caps:false})
      g.ellipsoid(0,t*.497,radius*1.012,.036,.038,.009,M.wax,0xa2362c,9,4)
      g.ellipsoid(0,t*.498,radius*1.048,.016,.016,.004,M.gilt,gold,7,4)
    }
  })
}
function baker(g,r){
  for(const y0 of [1.014,1.472]){
    const y=shelf(g,y0)
    for(let i=-3;i<=3;i++){
      if(i<0)cheese(g,i*.397,y,-1.62,r,.175,r.int(1,3))
      else loaf(g,i*.398,y,-1.62,r,.189)
    }
  }
  cheese(g,-1.355,h,-.131,r,.218,3)
  cheese(g,-1.062,h,.192,r,.187,2)
  cheese(g,-.756,h,-.171,r,.218,1)
  const wood=0xf0b478
  g.block(.527,h+.017,.003,1.834,.034,.781,M.timber,wood)
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const x=-.137+i*.439+r(-.013,.017)
    loaf(g,x,h+.036,-.176+j*.338,r,r(.197,.228))
  }
  for(let k=0;k<3;k++)loaf(g,.028+k*.429,h+.149,r(-.071,.073),r,.205)
  for(let i=0;i<3;i++)loaf(g,-.703+i*.247,h,.337,r,.123,true)
  pitcher(g,1.516,h,-.293,.094,.339,0xe7b572)
  bundle(g,1.505,h+.292,-.282,r,false,true)
  for(const x of [-1.31,-.968,1.04,1.36])bundle(g,x,2.591,-.565,r,true,true)
}


function pottery(g,r){
  for(let j=0;j<2;j++){
    const y=shelf(g,1.036+.622*j)
    for(let i=-3;i<=3;i++){
      const color=r.pick(glaze),x=i*.414
      pitcher(g,x,y,-1.637,.151,r(.252,.467),color,i%2===0?2:0)
    }
  }
  for(let i=0;i<7;i++){
    const x=-1.326+i*.435
    const size=r(.327,.528),c=r.pick(glaze)
    g.at(x,h,-.149,r(-.59,.548),()=>pitcher(g,0,0,0,size*.341,size,c,i%3))
    if(i%3===1){
      for(let j=-1;j<=1;j++)pitcher(g,x+j*.127,h,.211,.057,.104,c,0,bowl)
    }else{
      const tone=r.pick(glaze),height=r(.129,.193)
      for(let j=0;j<(i%2?2:1);j++){
        pitcher(g,x,h+j*height*.5,.22,.174,height,tone,0,bowl)
      }
    }
  }
}


function candle(g,x,y,z,rad,height,col,lit=false){
  const n=g.detail?13:6
  if(!g.detail)g.drum(x,y+height*.5,z,rad,height,M.wax,col,n)
  else{
    const wax=[[0,0,.571],[.012,.957,.8],[.069,1],[.764,.986],[.953,.994],[1,.934],[.968,.811],[.93,.52,.914],[.941,0,.787]]
    turned(g,x,y,z,wax,rad,height,M.wax,col,n,{extent:.029,lobes:4})
    const top=y+height
    g.rod([x,top-.023,z],[x+.005,top+.023,z-.004],.0028,M.linen,0x372e25,4)
    if(lit){
      for(let j=0;j<7;j++){
        const a=j*2.399,dy=height*.128*(1+cos(j*1.937)),r=rad*.974
        const v=x+sin(a)*r,w=z+cos(a)*r
        g.rod([v,top-dy,w],[v,top-.011,w],.004,M.wax,tint(col,1.194),5,.008)
        g.ellipsoid(v,top-dy,w,.006,.011,.006,M.wax,tint(col,1.134),6,3)
      }
      g.ellipsoid(x,top+.052,z,.013,.031,.013,M.fire,0xffb552,7,4)
      g.rod([x,top+.059,z],[x+.015,top+.115,z-.009],.013,M.fire,0xff852c,7,.001)
    }
  }
}
function chandler(g,r){
  const ivory=[0xffde9a,0xfde9bf,0xd69441,0xefbb6c,0xe7a258]
  const wax=t=>r.pick(t?ivory:[0xffd461,0xff9646,0xf48d28])
  for(let i=-3;i<=3;i++){
    for(const j of [-1,0,1]){
      if(i===0&&j===1||i===-1&&j===1)continue
      const x=i*.428+r(-.03,.027),z=j*.282+r(-.024,.021)
      if(i===-3||i===2||i===3&&j===0){
        const c=wax(i===-3)
        for(let k=0;k<7;k++){
          const a=k*TAU/6,R=k?.065:0
          candle(g,x+R*sin(a),h,z+R*cos(a),.032,r(.286,.333)-j*.046,tint(c,r(.912,1.096)))
        }
        twine(g,x,h+.124,z,.106,.038)
      }else if(i===-2||i===3){
        const height=r(.173,.291),col=i===3?0x9d5720:0xf4831a
        pitcher(g,x,h,z,.119,height,col)
        g.drum(x,h+height,z,.062,.031,M.timber,oak,9)
        g.drum(x,h+height*.759,z,.073,.027,M.linen,flax,8)
      }else{
        const radius=r(.076,.114)
        const c=wax(true)
        if(j<=0){
          g.drum(x,h+.021,z,radius*1.461,.042,M.gilt,bronze,14)
          g.drum(x,h+.064,z,radius*1.186,.053,M.gilt,gold,14,radius*.883)
          g.drum(x,h+.102,z,radius*1.362,.028,M.gilt,bronze,14)
        }
        candle(g,x,h+(j>0?0:.116),z,radius,r(.16,.271)-j*.066,c,j===-1||i===1&&j===0)
      }
    }
  }
  for(let i=0;i<5;i++)g.at(-.782+.197*i,h+.057,.348,r(-.091,.08),()=>{
    g.drum(0,-.024,0,.078,.061,M.wax,0xe6a135,6)
    if(g.detail)for(let j=0;j<7;j++){
      const a=j*PI/3,R=j?.041:0
      g.drum(R*cos(a),.008,R*sin(a),.022,.007,M.rind,0xd17c26,6)
    }
  })
  for(const j of [1.031,1.456]){
    const y=shelf(g,j)
    for(let i=-5;i<=5;i++){
      const x=i*.245
      if(i%2)cheese(g,x,y,-1.679,r,.109,3)
      else candle(g,x,y,-1.645,.086,r(.144,.299),wax(true))
    }
  }
  for(let i of [-5,-4,-3,3,4,5]){
    const x=i*.267,c=wax(false)
    const height=r(.363,.491)
    for(const j of [-1,1]){
      const p=x+j*.056
      g.rod([x,2.609,-.58],[p,2.508,-.58],.004,M.linen,flax,4)
      candle(g,p,2.504-height,-.574,.036,height,c)
    }
  }
}

const salami=[[0,0,.511],[.024,.536,.727],[.054,.811,.844],[.124,.971],[.371,1],[.831,.973],[.956,.779],[.983,.383],[1,.067]]
const ham=[[0,.004,.661],[.043,.473,.773],[.129,.849],[.348,.988],[.51,.897],[.727,.473],[.817,.256],[.956,.213],[1,.016]]
const flesh=[0x8c3024,0xb13e21,0xa4482c,0xad4a37,0x803429]
function haunch(g,x,y,z,r){
  const len=r(.379,.574),rad=r(.128,.167),col=r.pick(flesh)
  turned(g,x,y,z,ham,rad,len,M.rind,col,g.detail?13:7,{extent:.062,lobes:3,bend:.063})
  g.rod([x+.067,y+len*.883,z],[x+.092,y+len+.057,z],.023,M.lime,0xfce2c6,7)
  for(let i of [-1,1])g.ellipsoid(x+.082+i*.018,y+len+.051,z,.022,.029,.031,M.lime,0xebcea6,7,4)
  twine(g,x+.049,y+len*.826,z,.042,.021)
  g.rod([x+.043,y+len*.826,z],[x+.057,2.614,z],.007,M.linen,cord,4)
  if(g.detail){
    for(const [v,w] of [[.131,.886],[.419,.997],[.582,.801]]){
      twine(g,x+.063*v*v,y+len*v,z,rad*w,.009)
    }
  }
}
function butcher(g,r){
  for(let i=-3;i<=3;i++){
    const x=i*.455
    if(i%2!==0)haunch(g,x,1.938,-.568,r)
    else{
      const L=r(.174,.264)
      for(let b=0;b<2;b++){
        for(let j=0;j<3;j++){
          const offset=b?-.071:.084
          const y=2.556-(j+1)*L
          const u=x+offset,v=-.571+(b?.044:-.061)
          turned(g,u,y,v,salami,.049,L-.004,M.rind,r.pick(flesh),g.detail?9:6,{bend:b?-.021:.014,extent:.043,lobes:3})
          g.rod([u,y+L-.046,v],[u,y+L+(j?.012:.061),v],.009,M.linen,cord,4)
        }
      }
    }
  }
  const y=shelf(g,.895)
  for(let i of [-1,1])cask(g,i*1.151,y,-1.611,.271,.73)
  // The butcher's block and the cleaver left in the cut.
  g.drum(-.076,h+.077,.004,.381,.154,M.timber,oak,21,.393)
  g.drum(-.076,h+.063,.004,.396,.039,M.iron,band,21)
  g.at(-.187,h+.15,.059,.419,()=>rz(g,-.21,()=>{
    g.block(.039,.145,0,.258,.036,.033,M.iron,band)
    g.block(-.146,.139,0,.197,.048,.047,M.timber,walnut)
    g.block(.136,.069,0,.228,.173,.016,M.steel,steel)
    g.block(.136,.002,0,.232,.024,.02,M.steel,0xfbf7f6)
    if(g.detail)for(let i=-3;i<=-1;i++)g.ellipsoid(i*.067,.138,.024,.006,.007,.003,M.gilt,gold,5,3)
  }))
  crate(g,-1.039,h,-.013,.979,.142,.783,true)
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
    const x=-1.338+.202*i+j*.101
    g.at(x,h+.107+j*.166,-.283,r(-.067,.067),()=>rx(g,PI/2,()=>{
      turned(g,0,0,0,salami,.093,.609,M.rind,r.pick(flesh),g.detail?12:6,{extent:.039,lobes:4})
      for(let k=1;k<5;k++)twine(g,0,k*.123,0,.096,.009)
    }))
  }
  g.block(1.027,h+.028,0,1.149,.054,.711,M.timber,oak)
  for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
    const x=.563+i*.216,z=j*.217,y=h+.122
    g.at(x,y-.066,z,r(-.53,.33),()=>{
      const profile=[[0,0,.499],[.02,.881,.643],[.139,.994],[.813,1],[.987,.91],[1,.01]]
      const t=r(.041,.08)
      const n=g.detail?19:8
      const opts={extent:.083,lobes:3,flatten:r(.695,.86),bend:r(-.01,.013)}
      turned(g,0,0,0,profile,.103,t,M.rind,0xdfb18b,n,opts)
      turned(g,.003,.003,0,profile,.094,t,M.veal,r.pick(flesh),n,opts)
      if(g.detail){
        g.ellipsoid(-.043,t+.005,0,.019,.002,.02,M.rind,0xf7d5a5,9,4)
        g.rod([-.041,t+.004,-.001],[.019,t+.004,.039],.002,M.rind,0xe9a589,4,.005)
      }
    })
  }
}

// Trace rings along the spine with a flattened cross-section. The color
// changes from mottled dorsal green through a lateral stripe to silver.
function fish(g,r,size){
  const L=size,t=L/.611,N=g.detail?14:7
  const colors=[0x3e6862,0x4d6269,0x44737e,0x496157]
  const back=r.pick(colors),stripe=r.pick([0xb28f88,0x99bac9,0xe49986,0x94bbc1])
  const body=[[0,.04],[.037,.369],[.103,.701],[.174,.852],[.277,.964],[.39,1],[.514,.872],[.691,.563],[.853,.274],[.966,.204],[1,.317]]
  const a=L*.817
  const wiggle=r(-.078,.092)
  for(let j=0;j<body.length;j++){
    const [pos,w]=body[j]
    const [x0,h0]=body[Math.max(0,j-1)],[x1,h1]=body[Math.min(body.length-1,j+1)]
    const slope=-(h1-h0)*.076*t/((x1-x0)*a)
    for(let i=0;i<=N;i++){
      const u=i/N,co=cos(u*TAU),sn=sin(u*TAU)
      const x=(pos-.559)*a,y=(co*w+.156*sin(pos*PI))*.076*t,z=(sn*w+.38*sin(PI*pos*2))*.043*t+wiggle*pos*pos*.19*t
      const col=co>.224?back:co>-.147?stripe:co>-.621?0xced7c9:0xf6eace
      const id=g.vertex([x,y,z],unit([slope,co,sn*1.426]),[pos,u],M.trout,col,.94)
      if(i&&j)g.quad(id-N-2,id-N-1,id,id-1)
    }
  }
  // Fins are joined fans. The forked tail is set in the same bend as the spine.
  function fin(base,points,c){
    for(let j=0;j<points.length-1;j++){
      const a=points[j],b=points[j+1]
      g.face([base,a,b],M.rind,c,{normal:[0,.051,.999]})
      if(g.detail)g.rod(base,a,.0019*t,M.rind,tint(c,1.52),3,.0006*t)
    }
  }
  const v=wiggle*.19*t
  fin([a*.429,0,v],[[a*.419,.019*t,v],[a*.628,.079*t,v],[a*.581,.023*t,v],[a*.543,.001,v],[a*.571,-.044*t,v],[a*.628,-.078*t,v],[a*.405,-.014*t,v]],0x747067)
  fin([-a*.217,.071*t,.016*t],[[-a*.091,.139*t,.004*t],[a*.012,.102*t,-.002],[a*.057,.063*t,-.002]],back)
  if(!g.detail)return
  g.rod([-a*.562,0,0],[-a*.475,-.016*t,.013*t],.006*t,M.rind,0x663835,6)
  for(const side of [-1,1]){
    const x=-a*.467,y=t*.023,z=(side*.026+.009)*t
    g.ellipsoid(x,y,z,.017*t,.017*t,.01*t,M.gilt,0xe4c175,8,4)
    g.ellipsoid(x,y,z+side*.009*t,.011*t,.011*t,.009*t,M.vial,0x131110,8,4)
    const u=-.349*a,l=.034*side*t+.016*t
    g.rod([u-.031*t,-.046*t,l-.004*t],[u+.008*t,-.004*t,l],.005*t,M.rind,0x6e4640,5)
    g.rod([u+.008*t,-.004*t,l],[u,.044*t,l-.005*side*t],.004*t,M.rind,back,5)
    fin([u,-.022*t,l],[[u+.057*t,-.032*t,l+.018*side*t],[u+.104*t,-.067*t,l+.013*side*t],[u+.032*t,-.058*t,l-.013*side*t]],0xb57955)
    for(let j=0;j<13;j++){
      const angle=r(.438,1.17),f=r(.2,.65),w=1.-.721*((f-.34)/.469)**2
      const cy=(cos(angle)*w+.156*sin(f*PI))*.076*t
      const cz=(side*sin(angle)*w+.38*sin(PI*f*2))*.043*t+wiggle*f*f*.19*t
      g.ellipsoid((f-.559)*a,cy,cz,.0039*t,.0044*t,.0047*t,M.rind,0x244042,5,3)
    }
  }
}
function fisher(g,r){
  for(let i=-1;i<=1;i++){
    const x=i*1.034
    crate(g,x,h,0,.977,.139,.764,true,0xe8c289)
    g.block(x,h+.036,0,.934,.057,.72,M.timber,walnut)
    for(let j=0;j<7;j++){
      g.at(x+(j-3)*.132,h+.126+(j%2)*.019,r(-.018,.018),-PI/2+r(-.111,.127),()=>{
        rx(g,-1.162+r(-.11,.124),()=>fish(g,r,r(.514,.669)))
      })
    }
    for(const j of [-1,1]){
      g.at(x,h+.197,j*.147,r(-.243,.257)+(i?0:PI),()=>rx(g,-1.421,()=>fish(g,r,r(.534,.697))))
    }
  }
  for(const i of [-5,-4,-3,3,4,5]){
    const len=r(.531,.699),x=i*.278,y=2.548-len*.472
    g.at(x,y,-.569,r(-.637,.674),()=>rz(g,PI*.5,()=>fish(g,r,len)))
    g.rod([x,2.604,-.568],[x,y+len*.334,-.569],.007,M.linen,cord,4)
    twine(g,x,y+len*.321,-.571,.027,.026)
  }
  for(const x of [-1.16,-.47,.281,1.113])cask(g,x,0,-1.541,.322,r(.85,1.139))
}


export function merchandise(g,k,w,top){
  const r=random(104552+k*5331)
  counter(g,w,k,r)
  if([0,4,5,7,8,11].includes(k))bar(g,2.601,-.568,top)
  if([1,2,6,9].includes(k))outfit(g,r,h,k)
  if(k===0)apothecary(g,r)
  if(k===3||k===4)greengrocer(g,r,k===4)
  if(k===5)baker(g,r)
  if(k===7)butcher(g,r)
  if(k===8)chandler(g,r)
  if(k===10)pottery(g,r)
  if(k===11)fisher(g,r)
}

// Hand-held goods share the same materials and shapes as the stall. Their
// local origin is the palm, so the hand can turn over without dropping them.
export function sampleWare(g,k){
  const r=random(k*759+4422)
  if(k===0){
    turned(g,.059,-.052,0,bowl,.078,.092,M.lime,0xedd9b9,12)
    g.drum(.059,-.021,0,.077,.012,M.gilt,bronze,12)
  }
  if(k===3)fruit(g,-.021,.003,-.015,.053,0,r)
  if(k===4){
    g.rod([0,.082,0],[0,-.163,0],.038,M.rind,0xea7421,8,.004)
    for(let i=0;i<5;i++){
      const a=i*2.46
      g.rod([0,.068,0],[.056*cos(a),.173+r(-.034,.041),.083*sin(a)],.009,M.rind,0x7eaa49,5,.006)
    }
  }
  if(k===5)loaf(g,-.108,-.001,0,r,.138)
  if(k===6){
    g.drum(0,.032,0,.012,.253,M.timber,oak,7)
    g.lathe(0,.01,0,[[.028,.024],[.044,.054],[.093,.057],[.132,.016]],M.linen,0xc26432,11)
    g.drum(0,-.062,0,.058,.014,M.timber,walnut,11)
    for(let i=0;i<6;i++)g.drum(0,.054+i*.011,0,.056,.004,M.linen,i%2?0xf1a36a:0x943643,10)
  }
  if(k===8){
    for(const d of [-.04,.04]){
      candle(g,0,-.221,d,.022,.188,0xf5c065)
      g.rod([0,0,0],[0,-.031,d],.003,M.linen,flax,5)
    }
  }
  if(k===10)pitcher(g,-.046,-.063,0,.061,.161,0x6cacc8,1)
  if(k===11){
    const len=.431
    g.rod([0,.016,0],[0,-.09,0],.006,M.linen,cord,4)
    g.at(0,-.209,0,0,()=>rz(g,PI*.5,()=>fish(g,r,len)))
    twine(g,0,-.072,0,.018,.017)
  }
}
