// Smaller architectural details share the same stone and weathering
// as the larger walls. Dimensions are in local metres.
import {M} from './builder.js'
import {PI,TAU,cos,sin,tint} from '../math.js'

const chalk=0xf4e8d1,slate=0xb3a490,lime=0xe7d3b8
const brass=0xe6ac56,bronze=0x916e4a,verdigris=0x586b5b
const signs=[-1,1]

// Narrow openings flare towards the outside. The nearly black throat
// sits inside four separately cut bevels and a sloping sill.
export function loop(g,x,y,z,h,large){
  if(!g.detail){
    g.panel(x,y,z+.021,.217,h,M.flat,0x1c1812)
    return
  }
  const r=large?.112:.089,H=h*.5
  const ring=(w,v,d)=>[[x-w,y-v,z+d],[x+w,y-v,z+d],[x+w,y+v,z+d],[x-w,y+v,z+d]]
  const inner=ring(r*.802,H-.073,.011)
  const mouth=ring(r+.06,H,.142)
  const outer=ring(r+.154,H+.103,.132)
  const back=ring(r+.161,H+.106,-.132)
  g.face(inner,M.flat,0x130f0c)
  for(let k=0;k<4;k++){
    const j=(k+1)%4
    g.face([inner[j],inner[k],mouth[k],mouth[j]],M.cut,slate,{ao:[.238,.238,.86,.86]})
    g.face([mouth[j],mouth[k],outer[k],outer[j]],M.cut,lime)
    g.face([outer[j],outer[k],back[k],back[j]],M.cut,slate,{ao:[.983,.983,.417,.417]})
  }
  g.block(x,y-H-.073,z+.071,.722,.149,.339,M.cut,chalk,{foot:.743})
  if(large){
    g.block(x,y+H+.076,z+.067,.616,.186,.231,M.cut,chalk)
    g.block(x,y-H+.23,z+.016,.282,.056,.063,M.dark,0x43372b)
    for(const s of signs)g.block(x+s*(r+.139),y+.09,z+.116,.137,.184,.103,M.cut,slate)
  }
}

// Roll moulding on the upper windows and stone label over the three arches.
export function gallery(g,h,z){
  const foot=h-3.31,spring=foot+1.89-.84*.58
  g.block(0,foot-.138,z+.109,4.852,.124,.579,M.cut,chalk)
  g.block(0,foot-.217,z+.069,4.538,.086,.455,M.lime,lime)
  for(let k=-1;k<=1;k++){
    const x=k*1.54
    g.arch(x,spring,z+.168,.53,.602,.083,.166,M.cut,chalk,14,0,PI,0)
    g.arch(x,spring,z+.198,.426,.491,.05,.096,M.cut,lime,14,0,PI,0)
    g.block(x,spring+.678,z+.149,.177,.196,.283,M.cut,lime)
    g.block(x,spring-.021,z+.104,1.346,.101,.329,M.lime,lime)
    for(const s of signs){
      const u=x+s*.493
      g.lathe(u,foot,z+.194,[[0,.137,.651],[.136,.108],[.161,.079],[.243,.056],
        [1.203,.052],[1.266,.117],[1.381,.133]],M.cut,chalk,8,{smooth:false})
      g.block(u,foot+.042,z+.117,.248,.126,.452,M.cut,lime)
      for(let i=1;i<6;i++){
        const v=foot+.057+i*.234
        g.beam([x+s*.036,v-.119,z+.096],[x+s*.413,v+.093,z+.096],.016,.034,M.dark,bronze)
        g.beam([x+s*.036,v+.117,z+.092],[x+s*.413,v-.102,z+.092],.016,.034,M.dark,bronze)
      }
    }
  }
  for(const t of [-2.079,-1.419,1.419,2.079]){
    g.block(t,foot-.333,z+.168,.216,.27,.34,M.lime,lime)
    g.beam([t,foot-.571,z+.004],[t,foot-.184,z+.276],.223,.193,M.cut,chalk)
  }
}

// A foliated finial above the river. Each pair of ridges is cut from a
// different face of the stone rather than painted on the cap.
function floret(g){
  if(!g.detail){
    g.lathe(0,0,0,[[0,.28],[.31,.184],[.64,.28],[1.079,.029]],M.cut,lime,7)
    return
  }
  g.lathe(0,0,0,[[-.013,.351,.74],[.09,.351],[.126,.287],[.17,.201],
    [.329,.174],[.361,.24],[.434,.217],[.567,.269],[.692,.258],
    [.881,.174],[1.,.074],[1.048,.041]],M.cut,chalk,12,{smooth:false})
  g.drum(0,.299,0,.213,.051,M.gilt,verdigris,12)
  g.drum(0,.346,0,.231,.037,M.gilt,brass,12)
  g.drum(0,.124,0,.312,.027,M.gilt,bronze,12)
  g.ellipsoid(0,1.039,0,.059,.086,.059,M.gilt,brass,8,5)
  for(let j=0;j<9;j++)g.at(0,0,0,j*TAU/9,()=>{
    const profile=[[.404,.168,.013,.013],[.451,.214,.042,.046],[.541,.249,.076,.069],
      [.657,.231,.096,.078],[.821,.18,.062,.041],[.949,.095,.024,.017],[1.043,.037,.006,.001]]
    const p=(k,s)=>{
      const [y,z,w,u]=profile[k]
      return [s*w,y,z+u*(1-Math.abs(s))]
    }
    for(let k=0;k<profile.length-1;k++){
      for(let s=-1;s<1;s++)g.face([p(k,s),p(k,s+1),p(k+1,s+1),p(k+1,s)],M.cut,
        tint(lime,.956+.057*cos(j*19)),{ao:s<0?[.68,1,1,.72]:[1,.687,.723,1]})
    }
  })
}

// Joints, a set-back course and a shaped coping prevent long flush
// parapets from turning into a single, perfectly sharp-edged shelf.
export function bridgePost(g,x,h,z,pole,royal){
  g.at(x,h,z,0,()=>{
    g.block(0,.282,0,.904,1.452,.904,M.ashlar,lime,{foot:.498})
    g.block(0,1.072,0,.982,.149,.982,M.cut,slate)
    g.block(0,1.214,0,1.074,.145,1.074,M.cut,chalk)
    g.block(0,1.311,0,.965,.061,.965,M.cut,lime)
    if(g.detail){
      g.block(0,.116,0,1.037,.177,1.037,M.cut,lime)
      g.block(0,.956,0,.948,.091,.948,M.cut,lime)
      for(let i=0;i<4;i++)g.at(0,0,0,i*PI*.5,()=>{
        g.block(0,.816,.461,.804,.034,.052,M.cut,slate)
        g.block(0,1.139,.516,1.076,.054,.049,M.cut,lime)
      })
    }
    if(!pole){
      if(royal)g.at(0,1.341,0,0,()=>floret(g))
      else g.lathe(0,1.341,0,[[0,.348],[.117,.341],[.314,.187],[.413,.189],[.498,.046]],M.cut,chalk,8,{smooth:false})
    }
  })
}

export function standard(g,x,y,z){
  g.drum(x,y+4.761,z,.077,7.16,M.dark,0x684f37,9)
  g.drum(x,y+8.142,z,.144,.749,M.gilt,brass,7,.01)
  if(!g.detail)return
  g.lathe(x,y,z,[[1.312,.261,.5],[1.42,.262],[1.506,.168],[1.589,.151],
    [1.714,.099],[2.729,.094],[2.771,.136],[2.843,.071]],M.iron,bronze,9)
  for(const h of [1.427,1.528,1.879,2.767,3.441,7.77,7.981]){
    const r=h<1.5?.262:h<1.612?.177:h<3?.121:.136
    g.drum(x,y+h,z,r,.051,M.gilt,brass,10)
    g.drum(x,y+h-.055,z,r*.947,.057,M.dark,bronze,10)
  }
}
