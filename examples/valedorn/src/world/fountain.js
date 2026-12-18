import {M} from './builder.js'
import {cos,sin,TAU,smooth} from '../math.js'
import {court} from '../court.js'

export const spring={x:court.x,y:court.y,z:-80.721}

const marble=0xc5bcae,pale=0xf6e9d2,gilt=0xf9c763,bronze=0x956031
const granite=0xbebfbd
const levels=[
  // Height of spout, height of receiving bowl, spout radius, initial
  // speed in the horizontal and vertical axes, radius at the lip.
  [1.819,.719,.872,1.548,.521,.045],
  [2.996,1.866,.231,.736,.729,.028]
]
function makeJets(){
  const jets=[]
  for(let j=0;j<levels.length;j++){
    const [y,surface,r,v,lift,width]=levels[j]
    const flight=(lift+Math.sqrt(lift*lift+2*9.81*(y-surface)))/9.81
    for(let i=0;i<8;i++){
      const theta=TAU*(i+j*.5)/8
      const x=sin(theta),z=cos(theta)
      function point(t){
        const s=r+t*v
        return [s*x,y+t*(lift-4.905*t),s*z]
      }
      function radius(t){
        // Continuity. The jet narrows as it accelerates.
        return width*Math.sqrt(Math.hypot(v,lift)/Math.hypot(v,lift-t*9.81))
      }
      jets.push({point,radius,angle:theta,flight,r,width,j,v,lift})
    }
  }
  return jets
}
export const jets=makeJets()
const strikes=jets.filter((_,i)=>i%8===0).map(j=>Math.hypot(...j.point(j.flight).filter((_,i)=>i!==1)))
export const waterRadii='const plumeRange=vec2f('+strikes.join(',')+');'
export const springGeometry=[
  'const spring=vec3f('+[spring.x,spring.y,spring.z].join(',')+');',
  'const spouts=array<vec4f,2>('+levels.map(([y,,r,v,lift])=>'vec4f('+[y,r,v,lift].join(',')+')').join(',')+');',
  'const jetTime=vec2f('+[jets[0].flight,jets[8].flight].join(',')+');',
  'const jetR=vec2f('+[jets[0].width,jets[8].width].join(',')+');'
].join('\n')
const accent=(g,y,r,h,mat=M.gilt,c=gilt,n=16)=>{
  g.lathe(0,y,0,[[0,r],[h,r]],mat,c,n,{caps:false})
}
function fountain(g){
  const n=g.detail?32:16
  g.lathe(0,0,0,[[-.045,2.194],[.181,2.177],[.245,1.961],[.337,1.904],[.48,1.933],
    [.674,2.016],[.704,2.087],[.807,2.092],[.875,2.026],[.874,1.837],[.699,1.789],[.37,1.671]],
    M.ivory,marble,n,{caps:false,scale:3.47,smooth:false,arc:true})
  g.drum(0,.337,0,1.741,.185,M.lime,0x8c9581,16)
  for(const [y,r,h,m,c] of [[.164,2.186,.033,M.gilt,bronze],[.621,2.039,.092,M.marble,granite],
    [.697,2.056,.037,M.gilt,gilt],[.793,2.091,.032,M.gilt,bronze]]){
    accent(g,y,r,h,m,c,n)
  }
  for(let i=0;i<16;i++)g.at(0,0,0,i*TAU/16,()=>{
    g.block(0,.459,1.923,.117,.379,.134,M.lime,pale)
    if(g.detail){
      g.ellipsoid(0,.562,2.003,.071,.087,.056,M.gilt,bronze,8,6)
      g.ellipsoid(0,.562,2.043,.041,.057,.027,M.enamel,0x286163,8,5)
    }
  })
  g.lathe(0,0,0,[[.34,.672],[.792,.584],[.887,.503],[.976,.31],[1.194,.216],
    [1.342,.378],[1.417,.563],[1.552,.734],[1.738,.81],[1.812,.844],[1.944,.872],
    [1.948,.766],[1.869,.721],[1.636,.669],[1.535,.359]],M.ivory,pale,n,{scale:2.3,caps:false,arc:true})
  g.lathe(0,0,0,[[1.423,.208],[1.984,.258],[2.119,.214],[2.326,.119],[2.482,.185],
    [2.527,.138],[2.741,.128],[2.813,.245],[2.962,.209],[3.12,.221],[3.24,.282],
    [3.361,.187],[3.454,.078],[3.611,.142],[3.91,.009]],M.gilt,bronze,16)
  for(const [h,r] of [[.911,.464],[1.214,.291],[1.731,.821],[1.913,.884],[2.069,.248],[2.511,.196],[2.781,.249],[3.209,.291],[3.452,.14]]){
    accent(g,h,r,.047,M.gilt,gilt,n)
  }
  for(const {angle:a,j,point,width} of jets){
    const [x,y,z]=point(0)
    const scale=j?.63:1
    g.at(x,y,z,a,()=>{
      g.ellipsoid(0,0,-.044,.131*scale,.113*scale,.081,M.gilt,bronze,10,6)
      g.rod([0,0,-.119],[0,0,.038*scale],width*1.51,M.gilt,gilt,9,width*1.381)
      if(!j&&g.detail){
        for(const s of [-1,1]){
          g.rod([s*.021,-.084,.011],[s*.057,-.169,.0],.025,M.gilt,gilt,6,.009)
          g.rod([s*.077,.013,.008],[s*.14,.087,.0],.027,M.gilt,gilt,6,.006)
        }
      }
    })
  }
  g.drum(0,.7,0,1.836,.038,M.cistern,0x528780,n,1.832,{scale:1})
  g.drum(0,1.844,0,.766,.044,M.cistern,0x80b0a1,n,.766,{scale:1})
}

export function placeFountain(w){
  const {x,y,z}=spring
  const batch=w.kit('Fountain of summer',fountain,{lod:26,range:133,shadow:1})
  const piece=w.put(batch,x,y,z)
  w.collision.circle(x,z,2.067,y-.37,1.239,'cistern')
  w.collision.circle(x,z,.871,y+.831,1.092,'cistern')
  w.collision.circle(x,z,.234,y+1.879,1.862,'cistern')
  w.font={piece,x,y,z}
}

const water=[1.226,1.619,1.746]
export function spray(fx,eye,t){
  const font=fx.game.world.font
  if(!font)return
  const x=font.x,y=font.y,z=font.z
  const q=Math.hypot(x-eye.x,y-eye.y,z-eye.z)
  if(q>36)return
  const a=smooth(36,14,q),light=(.074+.706*fx.game.day)*(1.-.531*fx.game.storm)+.037
  let k=0
  for(const {point,flight,angle,lift,v,j} of jets){
    const [end,h,at]=point(flight)
    for(let i=0;i<15;i++){
      const seed=(++k)*17.47271,f=t+seed,along=f%flight
      const [u,b,c]=point(along)
      const amp=light*(1+.588*sin(317*seed))
      const width=.008+.019*(.5+.5*sin(43.51*seed))
      const dr=.027*sin(t*12.71+seed)
      const w=width*(j?.66:1)
      fx.pack(x+u+dr,y+b,z+c+dr*.17,3,w,0,0,k,.027*sin(angle)*v,.026*(lift-9.81*along),.027*cos(angle)*v,0,
        amp*.725,amp*.898,amp,.744*a)
      const s=(f*3.89)%1,th=seed*29.7,len=.243*s
      const dy=.584*s*(1-s)*(.73+.496*sin(seed*19))
      fx.point(4,x+end+cos(th)*len,y+h+.019+dy,z+at+sin(th)*len,.013,.019,water,(1.-s)*a,seed,s,amp*1.61)
    }
  }
}
