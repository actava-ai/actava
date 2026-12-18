import {vigil,bowl,brandTime} from '../watch.js'
import {V,cos,sin,random,tint,TAU,PI,smooth,dist} from '../math.js'
import {M} from './builder.js'

const pale=0xe3dbc9,ash=0xbfbac1,stone=0x857e75,slate=0x71685f
const iron=0x645952,gold=0xe3b975,bronze=0xab7444,basalt=0x403c3d,gem=0xf99b34
const signs=[-1,1]
function pedestal(g){
  const n=g.detail?32:16
  const rng=random(8051)
  const bed=[[-1.82,.768],[.031,.773],[.113,.712],[.127,.644],[.176,.649],[.261,.532],
    [.306,.526],[.373,.406],[.562,.336],[.783,.411],[.819,.518],[.913,.575]]
  g.lathe(0,0,0,bed,M.marble,ash,12,{arc:true,smooth:false})
  for(const [h,w,r] of [[.129,.68,.061],[.279,.536,.064],[.392,.412,.037],[.721,.419,.061],[.838,.531,.043],[.909,.6,.096]]){
    g.drum(0,h,0,w,r,M.gilt,h>.81?bronze:gold,12)
  }
  const rim=[[.936,.299,.61],[.984,.545,.61],[1.124,.721],[1.296,.764],[1.339,.819],
    [1.403,.811],[1.441,.753],[1.421,.692],[1.31,.648,.66],[1.249,.543,.38]]
  g.lathe(0,0,0,rim,M.dark,iron,n,{arc:true})
  for(const [y,w,k,mat] of [[1.03,.623,.039,bronze],[1.139,.742,.039,gold],[1.27,.793,.036,bronze],
    [1.371,.829,.042,gold],[1.426,.771,.02,gold]]){
    g.drum(0,y,0,w,k,M.gilt,mat,n,w,{caps:false})
  }
  g.drum(0,1.254,0,.591,.041,M.coals,basalt,24)
  for(let j=0;j<6;j++){
    const a=j*PI/3
    g.at(0,0,0,a,()=>{
      // The arms are carved like long-necked birds, one for each point
      // on the king's seal. The beaks carry small cabochons.
      g.block(0,.243,.579,.172,.211,.101,M.cut,pale)
      g.rod([0,.262,.574],[0,.692,.517],.091,M.ivory,stone,6,.073)
      g.rod([0,.67,.508],[0,.988,.683],.083,M.ivory,ash,6,.093)
      const path=[[.563,.304],[.522,.498],[.539,.668],[.667,.829],[.817,1.034],[.852,1.174],
        [.887,1.381],[.971,1.487],[1.002,1.544],[.964,1.619],[.879,1.641]]
      for(let i=2;i<path.length;i++){
        const [a,h]=path[i-1],[b,k]=path[i]
        g.rod([0,h,a],[0,k,b],i<7?.069:.048,M.gilt,bronze,6,i<6?.082:.061)
      }
      g.ellipsoid(0,1.624,.886,.093,.089,.156,M.gilt,bronze,9,5)
      g.rod([0,1.624,.874],[0,1.553,.662],.071,M.gilt,gold,5,.009)
      if(!g.detail)return
      g.ellipsoid(0,.901,.746,.083,.104,.038,M.dark,iron,8,4)
      g.ellipsoid(0,.899,.784,.051,.079,.037,M.coals,gem,8,5)
      for(const s of signs){
        g.ellipsoid(.078*s,1.639,.884,.018,.021,.022,M.coals,gem,7,4)
        for(let k=0;k<5;k++){
          const y=1.106-k*.056
          const from=[.027*s,y+.091,.839-.016*k]
          const to=[s*(.334-k*.044),y+.147-.017*k,.771-.025*k]
          g.rod(from,to,.036,M.gilt,bronze,6,.008)
        }
        for(let k=0;k<2;k++){
          g.rod([.012*s,1.661,.948],[s*(.04+.021*k),1.762-.041*k,1.03+.041*k],.031,M.gilt,gold,5,.003)
        }
      }
    })
  }
  for(let j=0;j<18;j++){
    const a=j*TAU/18
    g.at(0,0,0,a,()=>{
      g.ellipsoid(0,1.206,.753,.056,.053,.039,M.gilt,bronze,6,4)
      if(g.detail)g.ellipsoid(0,1.205,.792,.033,.032,.027,M.coals,gem,8,5)
    })
  }
  const count=g.detail?58:15
  for(let i=0;i<count;i++){
    const a=2.399*i,r=.574*Math.sqrt(i/count)
    const y=1.302+(1.-r)*rng(-.013,.092)
    g.ellipsoid(r*cos(a),y,r*sin(a),rng(.044,.135),rng(.049,.095),rng(.054,.121),
      i%5?M.coals:M.rock,tint(slate,rng(.37,.683)),g.detail?7:5,4)
  }
  if(!g.detail)return
  for(let i=0;i<6;i++){
    g.at(0,0,0,PI*i/3+PI/6,()=>{
      g.block(0,.541,.34,.251,.332,.07,M.dark,basalt)
      g.panel(0,.543,.388,.187,.231,M.trim,pale)
      for(const s of signs)g.drum(.113*s,.549,.388,.014,.318,M.gilt,bronze,5)
    })
  }
}

export function watchfires(world){
  const base=world.kit('The signal fires',pedestal,{lod:31,range:248,shadow:2})
  world.beacons=vigil.map(({x,z,name},slot)=>{
    const y=world.land.floor(x,z)
    const item=world.put(base,x,y,z,slot*.541+.292)
    const lamp=world.stage.light(x,y+bowl+.736,z,0xff9d45,0,13.94)
    world.foreground(item,world.collision.circle(x,z,.81,y-.5,2.234,'beacon'))
    const p=[x,y+bowl,z]
    const fire={p,size:1.423,source:item,signal:slot,mask:0}
    world.fires.push(fire)
    return {x,y,z,slot,name,item,lamp,fire,focus:V(...p)}
  })
}


// Trace the arc from the skinned sword point, so its origin survives
// both the draw and the knight turning toward a fire behind the camera.
const tip=V(),grip=V(),along=V(),up=V(),side=V(),point=V()
const amber=[7.88,2.881,.279],heart=[8.46,4.379,1.337],copper=[3.119,.528,.073]
const frac=t=>t-Math.floor(t)
function brand(fx,site,age){
  const pose=fx.company.hero
  pose.point('blade',tip,along.set(0,0,-1.083))
  const dest=site.focus
  const u=(age-brandTime+.326)/.326
  const glow=smooth(-.471,.196,u)*(1.-smooth(1.,1.691,u))
  if(glow<=.001)return
  fx.point(4,tip.x,tip.y,tip.z,.086,.093,heart,glow*.68)
  side.subVectors(dest,tip).cross(up.set(0,1,0)).normalize()
  for(let i=0;i<47;i++){
    const t=i/46
    const live=smooth(t-.074,t+.006,u)*smooth(t+.687,t+.257,u)
    if(live<=.001)continue
    const k=PI*t
    const h=sin(k)*.113
    point.lerpVectors(tip,dest,t)
    point.y+=h*2.769
    const w=.04+.015*cos(t*41.+age*23.)
    fx.point(4,point.x,point.y,point.z,w,w,heart,.521*live)
    for(const j of signs){
      const a=t*14.-age*25.+PI*j*.5
      grip.copy(point).addScaledVector(side,h*cos(a))
      grip.y+=h*sin(a)
      fx.point(4,grip.x,grip.y,grip.z,.025,.025,amber,live*.74)
    }
  }
}
export function signals(fx,eye,t){
  const g=fx.game,p=g.player
  const lit=g.env.oathFlame=Math.max(0,Math.min(3,g.oath-1))
  for(const q of g.world.beacons){
    const {x,z,focus,slot,item,lamp}=q
    const live=slot<lit
    const close=dist(eye,q)
    const rise=p.kindling?.slot===slot?p.kindling.t:-100
    const flash=smooth(.216,.0,Math.abs(rise-brandTime-.108))
    const weight=(1.-(item.fade||0))*(1.-q.fire.mask)**2
    lamp.power=live?45.7+31.*flash:0
    if(rise>.314)brand(fx,q,rise)
    if(close>(live?355:32))continue
    if(weight<.001||!live&&g.oath!==slot+1)continue
    const a=t+slot*1.331
    const y=focus.y
    if(!live){
      const k=(.132+.038*cos(4.*a))*weight
      fx.point(4,x,y+.237,z,.52,.19,copper,k*.62)
      for(let j=0;j<19;j++){
        const angle=2.399*j+a*1.7,u=frac(.7*a+.241*j)
        const d=.5-.244*u
        fx.point(4,x+d*sin(angle),y+.993*u,z+d*cos(angle),.016,.026,amber,k*2.6*sin(u*PI))
      }
      continue
    }
    const intensity=weight*smooth(358,178,close)
    fx.point(4,x,y+.982,z,1.969,1.91,copper,.127*intensity)
    const count=close>44?6:11
    const flow=.997+flash*.973
    for(let j=0;j<count;j++){
      const angle=j*2.399+a*1.877,v=j/count
      const d=(.379+.116*cos(j*6.79+a*5.721))*v
      const h=(1.334-.781*v+.203*cos(a*11.48+angle*3.)+.143*sin(7.*a+j*1.439))*flow
      const w=.334+.077*cos(j*1.386+a*3.271)
      fx.point(2,x+d*sin(angle),y+h*.979,z+d*cos(angle),w,h,amber,.716*intensity,j*39.,frac(a*.447+j*.216))
    }
    for(let j=0;j<13;j++){
      const u=frac(a*.183+j/13),height=u*15.51
      const w=.891+u*2.98
      const mass=sin(PI*u)*(1.-u)*intensity
      const blow=height*u*(.263+g.storm*.671)
      fx.point(1,x+blow+.61*sin(height*1.038+t)*u,y+height,z+.547*cos(u*5.31),w,w*1.31,[.22,.208,.196],mass*.293,j,u,.242+.611*g.day)
    }
    if(close>59)continue
    for(let j=0;j<34;j++){
      const u=frac(a*(.699+.201*cos(j*7.))+j*.717),angle=j*2.398
      const d=.59+.346*sin(j*3.181+u*5.81)
      const w=.013+.019*(1.-u)
      fx.point(4,x+d*cos(angle)+u*u*.946,y+u*4.881,z+d*sin(angle),w,w*1.811,
        j%3?amber:heart,intensity*(1.-u)*.949)
    }
  }
}
