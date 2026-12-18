import {PI,TAU,sin,cos,tint,lerp,random,clamp,smooth} from '../math.js'
import {M,unit,sub,cross} from './builder.js'
import {oak,walnut,band} from './furnishings.js'

const straw=0xeed8af,flax=0xe6c99d,copper=0xc89a59
export const stripes=[0x972737,0x206262,0xa76c32,0x38587a,0x7c2738,0x536231,0xa65322,
  0x7f2c26,0x416788,0x456654,0x64384a,0x34667c]
const zBack=-2.371,zRidge=-1.439,zRail=.542,zHem=1.043
const levels=[.388,.954,.227,.091]
const supports=[zBack,zRidge,zRail,zHem]
const bars=[zBack+.046,zRidge,zRail,zHem-.104]

function structure(g,w,h){
  const x=w*.48
  for(const side of [-1,1]){
    for(const z of [zRail,-1.96]){
      const y=h+(z===zRail?.159:.592)
      const u=side*x
      g.drum(u,y*.5,z,.075,y,M.timber,oak,8,.061)
      if(g.detail){
        for(const v of [.14,.824,y-.231,y-.158])g.drum(u,v,z,.083,.048,M.dark,0x625040,8)
        g.beam([u,y-.763,z],[u*.707,y-.112,z],.089,.065,M.timber,walnut)
        for(let i=0;i<5;i++)g.drum(u,y-.082+i*.019,z,.083,.018,M.linen,0x97845c,8,.087)
      }
    }
    const u=side*x
    for(let j=0;j<3;j++){
      const end=k=>[u,h+levels[k]-.115,bars[k]]
      g.beam(end(j),end(j+1),.067,.071,M.timber,walnut)
    }
    g.block(u,.442,-.82,.089,.789,2.46,M.planks,walnut)
    if(g.detail){
      g.beam([u,2.033,zRail],[u,h+.257,.157],.062,.062,M.timber,walnut)
      g.beam([u,1.987,-1.96],[u,h+.568,-.814],.068,.071,M.timber,walnut)
      g.rod([u,1.06,zRail],[u,h+.043,bars[3]],.011,M.linen,flax,5)
    }
  }
  for(const side of [-1,1]){
    const u=-1.306+side*.144
    g.rod([u,h+.138,zRail],[u,h+.096,.807],.012,M.dark,band,6)
    if(g.detail){
      g.rod([u,h+.167,zRail],[u,h+.111,.712],.009,M.dark,band,6)
      g.ellipsoid(u,h+.096,.808,.019,.019,.019,M.gilt,copper,7,4)
    }
  }
  for(let j=0;j<4;j++){
    const r=j===3?.029:.044
    g.rod([-x-.193,h+levels[j]-r-.024,bars[j]],[x+.193,h+levels[j]-r-.024,bars[j]],r,M.timber,walnut,8)
    if(g.detail&&j!==3)for(const s of [-1,1]){
      const p=t=>[s*(x+t),h+levels[j]-r-.024,bars[j]]
      g.rod(p(.129),p(.161),r+.014,M.gilt,copper,8)
    }
  }
}

// Four seams take the full tension of the canvas. Between them, vary slack
// along the width, leaving the fabric supported where it crosses a rafter.
export function roofPoint(u,span,t,w,h,count,style){
  const z=lerp(supports[span],supports[span+1],t)
  const x=(u-.5)*w
  const lower=lerp(levels[span],levels[span+1],t)
  const crossbar=smooth(.024,.256,Math.abs(Math.abs(x)-1.733))
  const stripe=TAU*u*count+.179*sin(z*4.16+u*21+style)
  const pleat=.5+.5*cos(stripe)
  const pulse=sin(x*3.31+style)*sin(x*12.881+z*.644)
  const slack=sin(t*PI)**1.214*crossbar
  const drop=[.087,.143,.018][span]
  const warp=lerp(.006,.026,smooth(.476,1.042,z))
  const drape=(.812+.119*sin(x*5.42+style)+.17*pleat)*drop*slack
  const sag=span===2?.024*t*sin(PI*u)**2:0
  const roll=(.73+.27*cos(TAU*(u*count+.5)))*.013*sin(z*1.173+style+u*26)
  const y=h+lower+.005+warp*pleat+.008*pulse+roll+.011*slack*sin(2.76*stripe)-drape-sag
  return [x,y,z+.0073*pleat+.0041*pulse]
}
const clamp01=v=>clamp(v,0,1)
function grid(g,n,m,surface,material,shade,uv,ao,wind){
  const eps=.0001
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const u=i/n,t=j/m
    const point=surface(u,t)
    const dx=sub(surface(clamp01(u+eps),t),surface(clamp01(u-eps),t))
    const dy=sub(surface(u,clamp01(t+eps)),surface(u,clamp01(t-eps)))
    const k=g.vertex(point,unit(cross(dy,dx)),uv(u,t),material,shade,ao(u,t),wind(u,t))
    if(i*j)g.quad(k-n-2,k-1,k,k-n-1)
  }
}
// Timber shutters and a pleated backdrop. The frame and its hooks are
// visible from the service lanes as well as the central square.
function rear(g,width,h,style){
  const half=width*.48,top=h+.183
  const linen=stripes[style]
  const curtain=(u,t)=>{
    const x=(u-.5)*(width-.142)
    const y=.069+(top-.069)*(1-t)
    const bell=.384+.591*sin(PI*t)
    const roll=.037*cos(12*TAU*u+.61*t)+.012*sin(18*TAU*u-3*t)+.013*cos(3*TAU*u+style)
    return [x,y,-1.95+bell*roll]
  }
  const n=g.detail?64:16
  grid(g,n,g.detail?10:3,curtain,M.canvas,tint(linen,.839),(u,t)=>[u*4,t*4],
    (u,t)=>.877+.118*cos(12*TAU*u+.61*t)-.223*t*t,(u,t)=>.027*sin(PI*t)**2)
  for(const y of [.134,1.187,top-.079]){
    g.block(0,y,-2.03,half*2+.067,.102,.094,M.timber,walnut)
    if(g.detail)for(const x of [-half,-.038,half]){
      g.ellipsoid(x,y,-2.079,.021,.019,.014,M.iron,band,6,3)
    }
  }
  for(const sign of [-1,1]){
    const x=sign*half
    g.beam([x,1.91,-2.038],[x*.572,top-.112,-2.04],.073,.083,M.timber,oak)
    g.beam([x,.223,-2.032],[x*.04,1.104,-2.027],.083,.074,M.timber,oak)
    if(g.detail)for(const y of [.514,1.197,top-.086]){
      g.drum(x,y,-1.961,.086,.095,M.linen,0xb79163,9)
      g.drum(x,y,-1.961,.088,.021,M.linen,0x725237,9)
    }
  }
  if(!g.detail)return
  for(let j=0;j<6;j++)g.block(0,.218+.158*j,-2.011,half*2-.053,.151,.035,M.timber,tint(oak,.814+.145*cos(j*6.733+style)))
  g.block(-.015,(top+1.19)*.5,-2.072,.079,top-1.313,.071,M.timber,walnut)
  const u=(style%2)*.5,v=(style>>1&1)*.5
  g.at(0,2.092,-2.141,PI,()=>{
    g.rod([0,0,-.034],[0,0,.014],.331,M.timber,oak,17)
    g.arch(0,0,.023,.317,.317,.018,.052,M.iron,band,18,0,TAU,0)
    g.panel(0,0,.022,.642,.642,M.sigil+Math.floor(style/4),0xfcd591,{
      uv:[[u,v+.5],[u+.5,v+.5],[u+.5,v],[u,v]]})
  })
  for(const i of [-1,1]){
    const x=.887*i
    g.block(x,1.718,-2.073,.967,.083,.106,M.timber,oak)
    for(let j=-1;j<=1;j++){
      const v=x+j*.318
      g.rod([v,1.713,-2.117],[v,1.758,-2.267],.019,M.dark,band,6)
      if(style===1){
        g.arch(v,1.445,-2.19,.079,.101,.015,.024,M.iron,0xb7aa96,13,-.316,PI+.314,0)
        g.rod([v,1.752,-2.191],[v,1.55,-2.191],.007,M.linen,flax,4)
      }else if((style+j)%2===0){
        for(let k=0;k<3;k++)g.arch(v-.018+k*.019,1.519,-2.173-k*.018,.073,.202,.013,.017,M.linen,0xc79359,15,0,TAU,0)
      }
    }
  }
}

export function awning(g,width,h,style){
  structure(g,width,h)
  const w=width+.584
  const count=[9,7,9,9,11,7,9,7,9,9,11,7][style]
  const cut=[1,2,0,1,0,2,1,0,2,1,2,0][style]
  const n=g.detail?10:4
  const linen=stripes[style]
  const rng=random(68332+style*7189)
  for(let i=0;i<count;i++){
    const color=tint(i%2?straw:linen,rng(.915,1.043))
    const edgeT=u=>(i+u)/count
    const canopy=(u,k,t)=>roofPoint(edgeT(u),k,t,w,h,count,style)
    for(let k=0;k<3;k++){
      const m=g.detail?[5,11,4][k]:[2,4,1][k]
      const tex=(u,v)=>[u,(lerp(supports[k],supports[k+1],v)-zBack)*1.97]
      grid(g,n,m,(u,v)=>canopy(u,k,v),M.canvas,color,tex,
        (u,v)=>.913-.086*cos(TAU*u)-.093*(1.-sin(v*PI)),(u,v)=>.052*sin(PI*v)**2)
    }
    // The valance shares the last line of vertices with the canopy. The
    // stitch bands are in its UV space, so wind cannot detach the trim.
    const size=rng(.97,1.019)
    const flap=(u,t)=>{
      const q=canopy(u,2,1)
      const c=edgeT(u)
      const hem=cut===0?.18+.064*sin(PI*u)**.584:cut===1?.154+.115*sin(PI*u)**.943:.18+.104*(1.-Math.abs(2*u-1))
      const drop=hem*size+.016*cos(c*31+style)+.008*sin(c*48)
      q[1]-=t*drop
      q[2]+=t*(.019+.016*sin(c*35+style)+.022*cos(u*TAU+.419*style)+.009*sin(TAU*u*3))+.013*sin(PI*t)
      return q
    }
    // Adjacent panels start on the same top seam. A narrow slit at the
    // bottom of each scallop lets it flick up in the wind.
    grid(g,n,g.detail?5:2,flap,M.valance,color,(u,t)=>[u,t],
      (u,t)=>.86-.09*cos(TAU*u)+.038*t,(u,t)=>.118*t*t)
    if(g.detail&&i%2===0){
      const [x,y,z]=flap(.5,1)
      const length=rng(.073,.121)
      g.lathe(x,y,z,[[-length,.016],[-length*.47,.019],[-.029,.008],[-.021,.012],[0,.003]],M.tassel,flax,6,{wind:.118})
    }
  }
  rear(g,width,h,style)
  // Rope the ends to the projecting crossbars and protect the corners.
  if(g.detail)for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const p=t=>roofPoint((s+1)/2,j,t,w,h,count,style)
      for(let i=0;i<8;i++)g.rod(p(i/8),p((i+1)/8),.011,M.linen,flax,5)
    }
  }
}

// The pivot is on the horizontal stay. Two chains carry a painted oak disc.
export function guildBoard(g,style){
  const y=-.433,r=.273
  for(const side of [-1,1]){
    const x=side*.144
    g.rod([x,0,0],[x,-.231,0],.008,M.dark,band,6)
    if(g.detail)for(let k=0;k<4;k++){
      const u=-.037-.051*k
      g.arch(x,u,0,.013,.028,.005,.011,M.dark,band,9,0,TAU,0)
    }
  }
  g.rod([0,y,-.031],[0,y,.031],r,M.timber,oak,26)
  g.rod([0,y,-.035],[0,y,.035],r-.012,M.timber,0x825441,26)
  g.arch(0,y,0,r-.011,r-.011,.008,.079,M.dark,0x735d48,29,0,TAU,0)
  if(g.detail)for(let i=0;i<12;i++){
    const a=TAU*i/12
    g.ellipsoid((r-.018)*sin(a),y+(r-.018)*cos(a),.041,.008,.008,.006,M.gilt,copper,5,3)
  }
  const u=(style%2)*.5,v=(style>>1&1)*.5
  for(const side of [-1,1])g.at(0,y,0,side<0?PI:0,()=>{
    g.panel(0,0,.039,.534,.534,M.sigil+Math.floor(style/4),0xfce5ba,{
      uv:[[u,v+.5],[u+.5,v+.5],[u+.5,v],[u,v]]})
  })
}
