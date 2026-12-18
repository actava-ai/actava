import {PI,TAU,sin,cos,tint,random} from '../math.js'
import {M} from './builder.js'
import {vault} from './archways.js'
import {banner,crenels,lancet,coneRoof,turret} from './masonry.js'
import {gable} from './citadel.js'
import {rimIce} from './skybridge.js'
import {atlas} from './land.js'

const cool=0xc1bec5,ash=0xdcd9d3,white=0xfff9ea,dark=0x67777f
const blue=0x455c77,ivory=0xf4ece3,bronze=0xb28859,gold=0xdfb66a,silver=0xb9cad6
const black=0x504c49,iron=0x6b6356,oak=0x856045
const sides=[-1,1]
const peak=atlas.highBridge[4]
export const northGate={x:17,z:-423.11,half:3.46,depth:5.76,spring:4.792,rise:4.126}
export const westGate={x:.614,z:-390,half:3.064,depth:3.236,spring:4.071,rise:3.258}

function crown(g,x,y,z,r,h){
  const count=g.detail?10:6
  const def=[[0,1.477],[.051,1.51],[.091,1.21],[.173,.874],[.52,.589],[.584,.773],
    [.613,.789],[.664,.531],[.787,.39],[1.,.057]]
  g.lathe(x,y,z,def.map(([dy,w])=>[dy*h,w*r]),M.lime,cool,count,{smooth:false,caps:false})
  for(const [dy,w,s] of [[.128,1.221,.064],[.54,.732,.027],[.638,.797,.03],[.764,.501,.021]]){
    g.drum(x,y+h*dy,z,r*w,h*s,M.marble,white,count)
  }
  g.drum(x,y+h+.119,z,.094,.561,M.gilt,bronze,7,.0)
  if(!g.detail)return
  g.ellipsoid(x,y+h-.04,z,.126,.149,.131,M.gilt,gold,8,5)
  for(let i=0;i<6;i++)g.at(x,y,z,TAU*i/6,()=>{
    for(const [a,b] of [[.198,.503],[.676,.916]]){
      g.rod([0,a*h,(a<.61?.846:.554)*r],[0,b*h,(a<.61?.616:.179)*r],r*.138,M.ivory,ash,5,.043)
    }
  })
}

function emblem(g,x,y,z,r){
  const c=g.detail?44:24
  g.arch(x,y,z,r,r,r*.127,.34,M.marble,white,c,0,TAU,.003)
  g.arch(x,y,z+.074,r*.91,r*.91,r*.111,.149,M.gilt,bronze,c,0,TAU,0)
  const point=a=>[x+r*.923*sin(a),y+r*.923*cos(a),z+.037]
  for(let i=0;i<c;i++){
    const p=point(i*TAU/c),q=point((i+1)*TAU/c)
    const poly=[[x,y,z+.037],p,q]
    g.face(poly,M.frostGlass,white,{normal:[0,0,1],uv:poly.map(([u,v])=>[.5+.481*(u-x)/r,.5-.481*(v-y)/r])})
  }
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    g.rod([x+r*.121*sin(a),y+r*.121*cos(a),z+.101],[x+r*.924*sin(a),y+r*.924*cos(a),z+.107],
      r*.033,M.cut,white,6,r*.019)
    if(g.detail){
      const b=a+PI/8
      g.arch(x+r*.681*sin(b),y+r*.681*cos(b),z+.093,r*.211,r*.211,r*.041,.136,M.cut,white,12,0,TAU,.0)
    }
  }
  g.arch(x,y,z+.11,r*.126,r*.126,r*.047,.156,M.gilt,gold,14,0,TAU,0.)
}

function coronation(g,x,y,z,k){
  const w=1.016*k
  g.block(x,y,z,w,1.32*k,.447,M.marble,white)
  g.block(x,y,z+.226,w*.871,1.149*k,.078,M.gilt,bronze)
  g.panel(x,y,z+.271,w*.782,1.044*k,M.trim,ivory)
  if(g.detail){
    for(const sign of sides){
      g.block(x,y+sign*.62*k,z+.036,1.16*k,.148*k,.536,M.lime,white)
      g.drum(x+sign*.533*k,y,z+.177,.074*k,1.184*k,M.gilt,gold,6)
    }
  }
}

function passage(g,gateway,large){
  const {half:a,depth:d,spring:y,rise:r}=gateway
  const w=large?14.074:10.988,h=large?17.92:10.373
  const v=d*.5
  const seed=large?24693:5371
  const ran=random(seed)
  const shade=large?ash:cool
  vault(g,0,y,a,r,d,true,h,24)
  for(const sign of sides){
    g.block(sign*(w*.5+a)*.5,(h-17)*.5,0,w*.5-a,h+17,d,M.stone,shade,{foot:.391})
    g.block(sign*(w*.5+a)*.5,.493,0,w*.5-a+.061,1.05,d+.964,M.lime,ash)
    for(const s of sides){
      g.at(0,0,v*s,s<0?PI:0,()=>{
        const x=sign*(a+1.009)
        g.drum(x,y*.5,.54,.38,y,M.lime,white,10)
        for(const side of [-1,1]){
          g.drum(x+side*.379,y*.51,.476,.138,y,M.marble,silver,8)
        }
        for(const [pos,r,k] of [[.364,.663,.761],[.834,.571,.302],[1.192,.466,.197],[y-.794,.422,.112],[y-.461,.568,.438],[y-.101,.673,.328]]){
          g.block(x,pos,.383,r*2,k,.965,M.cut,ivory)
        }
        if(g.detail){
          for(const u of [.61,1.045,y-.171,y-.834]){
            g.block(x,u,.369,1.326,.093,1.029,M.gilt,bronze)
          }
          g.drum(x,y+1.723,.309,.219,3.624,M.lime,white,8)
          crown(g,x,y+3.566,.283,.321,large?3.694:1.88)
        }
      })
    }
    for(const side of sides){
      const at=side*(a+.177)
      if(g.detail)g.drum(at,y*.5,sign*(v-.461),.251,y+.193,M.lime,ivory,11)
    }
  }
  for(const s of sides){
    g.at(0,0,v*s,s===-1?PI:0,()=>{
      g.arch(0,y,.001,a-.086,r-.086,.391,.497,M.marble,white,24,0,PI,.001)
      g.arch(0,y,.202,a+.223,r+.223,.661,.493,M.cut,white,25)
      g.arch(0,y,.375,a+.796,r+.796,.189,.332,M.ivory,ivory,25)
      if(g.detail){
        g.arch(0,y,.431,a+.332,r+.332,.107,.193,M.gilt,bronze,29,0,PI,0)
        for(let j=0;j<19;j++){
          const t=(j+.5)*PI/19
          const px=cos(t)*(a+.631),py=y+sin(t)*(r+.631)
          g.ellipsoid(px,py,.467,.076,.078,.061,M.gilt,bronze,8,5)
        }
        for(const side of sides)rimIce(g,side*(a-.322),y+r*.587,.323,.832,1.133,ran)
      }
      coronation(g,0,y+r+.631,.513,1.24)
      for(let i=0;i<2;i++){
        const u=h-.471+i*.471
        g.block(0,u,.139,w+.33+i*.283,.47,1.21+i*.361,M.lime,i?ivory:ash)
      }
      for(let i=-5;i<=5;i++){
        const x=i*(w-.981)/10
        g.block(x,h-1.132,.223,.427,1.156,.772,M.lime,shade)
        if(g.detail){
          g.block(x,h-.827,.439,.608,.563,.764,M.cut,ivory)
          if(ran()<.77)rimIce(g,x,h-.731,.808,1.187,ran(.61,2.414),ran)
        }
      }
      if(!large){
        crenels(g,0,h+.09,.107,w,.888,6,cool,1.138)
        return
      }
      emblem(g,0,13.071,.157,2.087)
      for(const side of sides){
        const x=side*3.739
        lancet(g,x,10.419,.114,1.036,4.873,1,ash)
        lancet(g,x+side*1.281,10.461,.122,.947,4.432,1,ash)
      }
      if(g.detail){
        rimIce(g,.0,11.089,.342,2.736,.713,ran)
        for(const k of sides)g.rod([k*2.848,11.93,.167],[k*2.848,15.111,.133],.038,M.gilt,bronze,6)
      }
    })
  }
  for(const side of sides)for(let i=0;i<3;i++){
    const z=(i-1)*(d-.749)*.5
    g.block(side*(a+.126),y*.5,z,.361,y,.53,M.lime,shade)
    if(g.detail)g.block(side*(a+.008),y-.21,z,.371,.447,.57,M.cut,white)
  }
  if(!large){
    g.block(0,h-.219,0,w,.704,d+.34,M.lime,ivory)
    for(const s of sides)crown(g,4.819*s,h,0,.764,5.212)
    g.block(0,h+1.017,0,1.962,2.31,d*.719,M.stone,cool)
    coneRoof(g,0,h+2.131,0,1.931,4.01,blue,true,8)
  }else{
    g.at(0,h,0,0,()=>gable(g,w-.283,0,.164,d+.337,6.831,blue,M.lime,ivory))
    for(const side of sides){
      const z=(v+.256)*side
      g.at(0,0,z,side<0?PI:0,()=>{
        lancet(g,0,h+.541,.012,1.319,4.332,2)
        for(const s of sides)lancet(g,1.476*s,h+.37,.014,.881,3.176,1,shade)
      })
    }
    crown(g,0,h+6.774,0,.751,5.277)
  }
}

function bladeWindow(g,x,y,z,w,h,fill,trim=ivory){
  const r=w*.5,leg=h-w*.794
  const shape=[[-r,0],[r,0],[r,leg],[.68*r,h-w*.399],[0,h],[-.68*r,h-w*.399],[-r,leg]]
  const points=shape.map(([u,v])=>[x+u,y+v,z+.016])
  g.face(points,M.flat,fill,{normal:[0,0,1],uv:shape.map(([u,v])=>[.5+u/w,1.-v/h])})
  if(!g.detail)return
  for(let j=0;j<points.length;j++){
    const a=points[j],b=points[(j+1)%points.length]
    g.rod(a,b,w*.096,M.lime,trim,5)
  }
  g.rod([x,y,z+.039],[x,y+h,z+.039],w*.053,M.lime,trim,5)
  g.block(x,y+h*.541,z+.083,w,.11,.12,M.iron,iron)
}

function tower(g,tall,roofed){
  const r=tall?4.328:2.991,h=tall?26.96:17.483
  const n=g.detail?18:12
  const rng=random(tall?412:754)
  const profile=[[-32,r*1.164],[-.39,r*1.151],[1.115,r*1.118],[2.714,r],[h-3.81,r],[h-2.92,r+.322],
    [h-2.13,r+.644],[h+.377,r+.644]]
  g.lathe(0,0,0,profile,M.stone,cool,n,{arc:true,caps:false,scale:4.948})
  for(const [dy,width,depth,mat] of [[.396,.717,.442,M.lime],[2.89,.149,.263,M.cut],[3.231,.104,.093,M.lime],
    [h*.511,.121,.318,M.lime],[h-3.772,.178,.441,M.lime],[h-2.034,.724,.37,M.cut],[h-.062,.861,.672,M.lime]]){
    g.drum(0,dy,0,r+width,depth,mat,mat===M.lime?ash:ivory,n,r+width,{caps:false})
  }
  const k=tall?12:9
  for(let j=0;j<k;j++){
    const ang=j*TAU/k
    g.at(0,0,0,ang,()=>{
      const cap=r+.781
      g.block(0,h+.802,r+.442,(r+.664)*PI/k,1.211,.681,M.lime,cool)
      g.block(0,h-2.93,r+.216,.461,1.647,1.063,M.lime,ash)
      if(g.detail){
        g.block(0,h+1.427,r+.431,(r+.681)*PI/k+.172,.175,.864,M.cut,white)
        g.block(0,h-2.564,r+.31,.631,.741,1.241,M.lime,white)
        g.block(0,h-2.271,r+.369,.803,.483,1.434,M.cut,ivory)
        rimIce(g,0,h-2.497,cap,.904,rng(.73,3.91),rng)
      }
      if(j%2===0){
        g.block(0,h*.441,r-.074,.746,h*.872,.732,M.lime,stoneTint(j))
        if(g.detail)g.drum(0,h*.627,r+.281,.123,h*.421,M.ivory,ash,8)
      }else{
        bladeWindow(g,0,h-9.27,r+.076,.904,4.737,0x0e1621)
        if(g.detail)lancet(g,0,h*.211,r+.039,.777,3.24,1,ash)
      }
    })
  }
  if(tall){
    banner(g,0,h-4.164,r+.673,2.407,7.276,3,M.raven)
    g.at(0,0,0,PI,()=>banner(g,0,h-4.164,r+.673,2.407,7.276,4,M.raven))
    for(const j of [2,4,8,10])g.at(0,0,0,j*PI/6,()=>{
      g.drum(0,h+2.21,r-.471,.621,4.589,M.lime,cool,9)
      coneRoof(g,0,h+4.367,r-.471,.839,4.41,blue,true,9)
    })
  }
  if(roofed){
    const hh=tall?17.48:10.23
    coneRoof(g,0,h+.19,0,r+.196,hh,blue,true,k)
    crown(g,0,h+hh-.417,0,.42,2.662)
  }else{
    g.drum(0,h+.096,0,r+.512,.391,M.setts,white,n)
    for(const side of sides)crown(g,side*(r-.084),h-.194,0,.419,3.784)
  }
}

const stoneTint=i=>[ash,cool,white,ash,ivory][i%5]

function portcullis(g){
  const w=northGate.half*2+.133,h=northGate.spring+northGate.rise+1.04
  const spacing=w/12,rows=11
  for(let i=-6;i<=6;i++){
    const x=spacing*i
    g.block(x,h*.5+.314,.021,.139,h-.53,.171,M.timber,oak)
    g.drum(x,.339,0,.001,.647,M.iron,iron,5,.127)
    g.block(x,.601,0,.212,.139,.194,M.dark,silver)
    for(const sign of sides)g.block(x-.047,h*.5+.236,.112*sign,.038,h-.984,.042,M.iron,black)
  }
  for(let i=0;i<rows;i++)for(const sign of sides){
    const y=.898+i*.821
    g.block(0,y,.116*sign,w,.134,.149,M.dark,iron)
    if(g.detail)for(let j=-5;j<=5;j++){
      g.ellipsoid(j*spacing,y,.182*sign,.073,.073,.041,M.gilt,bronze,6,4)
    }
  }
  for(const s of sides){
    const z=s*.201
    for(const k of sides)g.beam([k*w*.47,.883,z],[k*.17,3.36,z],.186,.135,M.dark,iron)
    g.at(0,3.528,z,s>0?0:PI,()=>{
      g.arch(0,0,.157,1.281,1.281,.171,.179,M.gilt,bronze,29,0,TAU,.024)
      g.arch(0,0,.226,1.427,1.427,.087,.171,M.steel,silver,34,0,TAU,.003)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        const pt=(r,t)=>[cos(a+t)*r,sin(a+t)*r,.309]
        g.face([pt(.09,0),pt(.607,-.42),pt(1.347,0),pt(.607,.42)],M.gilt,bronze)
      }
      g.ellipsoid(0,0,.316,.411,.411,.174,M.marble,ivory,13,7)
      g.ellipsoid(0,0,.461,.231,.231,.091,M.enamel,0x237ba6,11,5)
    })
  }
}

function snowWall(g,length,high){
  const h=high?7.419:1.041
  const n=Math.round(length/(high?2.136:3.512))
  const step=length/n
  const rng=random(n*188)
  const d=high?2.349:1.273
  g.block(0,(h-19)*.5,0,length,h+19,d,M.stone,ash,{foot:.453,bottom:false})
  for(let i=0;i<n;i++){
    const u=(i+.5)*step-length*.5
    const m=high||rng()>.41
    g.block(u,h-.092,0,step-.023,.381,d+.431,M.cut,ivory)
    if(m){
      const height=high?1.197:rng(.31,.974)
      g.block(u,h+.071+height*.5,0,step*.49,height,d,M.lime,cool)
      if(g.detail)g.block(u,h+height+.107,0,step*.497+.103,.166,d+.17,M.cut,white)
    }
    if(high&&i%3===0){
      g.block(u,(h-27)*.5,0,1.076,h+27,d+1.38,M.stone,stoneTint(i),{bottom:false})
      crown(g,u,h,0,.813,3.43)
    }
    if(!high&&g.detail){
      const v=i*step-length*.5
      g.block(v,.626,.021,.741,1.608,d+.317,M.lime,ivory)
      g.block(v,1.412,.01,.927,.174,d+.436,M.marble,white)
      if(i%2===1)g.ellipsoid(v,1.691,0,.237,.304,.231,M.lime,ash,7,6)
    }
    if(g.detail)rimIce(g,u,h-.241,-d*.531,step*.88,rng(.76,1.372),rng)
  }
}

function standard(g){
  g.block(0,.226,0,.816,.612,.816,M.lime,ash)
  g.block(0,.52,0,.904,.164,.834,M.cut,ivory)
  g.drum(0,3.632,0,.147,6.634,M.timber,oak,9,.088)
  g.rod([-1.537,6.268,0],[1.537,6.268,0],.062,M.dark,iron,7)
  g.rod([0,6.94,0],[0,7.742,0],.163,M.gilt,gold,8,.008)
  for(const u of [.774,1.084,5.986,6.61,6.843])g.drum(0,u,0,.178,.123,M.dark,iron,8)
  for(const s of sides){
    for(const x of [1.,1.493])g.ellipsoid(x*s,6.268,0,.082,.087,.079,M.gilt,gold,7,4)
    g.rod([s*1.173,6.293,0],[s*1.046,6.13,.314],.027,M.dark,iron,5)
    g.rod([s*1.406,6.244,0],[0,4.874,-.051],.032,M.dark,iron,5)
  }
  g.hanging(0,6.166,.219,2.512,4.96,M.raven,0xffffff,.784,3)
}

function wardPortal(world,which,main){
  const {x,z,half:a,rise:r,depth:d,spring:y}=which
  const w=main?14.074:10.988,h=main?17.92:10.373
  const l=world.local(x,peak,z,main?0:-PI/2)
  const outer=world.kit(main?'King’s gate':'The snow gate',g=>passage(g,which,main),{cut:true,lod:66,range:576})
  l.put(outer,0,0,0)
  l.arch(0,y,0,a*2-.104,r,h-y+4.6,d+1.2)
  for(const s of sides){
    l.rect(s*(w*.5+a)*.5,-27,0,w*.5-a+.071,h+27,d+.727)
    for(const t of sides)l.rect(s*(a+.766),-.28,t*d*.5,1.368,y+1.16,1.536)
  }
  if(main){
    const batch=world.kit('The oath gate',portcullis,{dynamic:true,shadow:2,lod:44,range:196})
    const item=l.put(batch,0,0,0)
    const collision=l.rect(0,-.013,0,2*a+.121,y+r+.477,.593,0,'portcullis')
    world.northGate={item,collision,y:item.sphere.center.y,lift:0}
  }
}


export function whitewatch(world){
  const s=world.local(17,peak,-406,0)
  const kit=(name,build,lod=54,range=532)=>world.kit(name,build,{cut:true,lod,range,shadow:2})
  wardPortal(world,westGate,false)
  wardPortal(world,northGate,true)

  const tall=kit('Gatehouse steeple',g=>tower(g,true,true),105,897)
  const spire=kit('The elder spire',g=>tower(g,false,true),83,751)
  const drum=kit('Winter drum',g=>tower(g,false,false),82,687)
  const flag=kit('Royal raven standard',standard,39,271)
  const place=(model,x,z,k=1,a=0)=>{
    s.put(model,x,0,z,a,0xffffff,k)
    s.round(x,-19,z,(model===tall?4.914:3.501)*k,24+43*k,'tower')
  }
  const standardAt=(x,z,k,a)=>{
    const t=s.put(flag,x,0,z,a,0xffffff,k)
    world.foreground(t,s.round(x,-.117,z,.38*k,7.771*k,'standard'))
  }
  const wall=(key,len,x,z,a,high=false)=>{
    const b=kit(key,g=>snowWall(g,len,high),65)
    s.put(b,x,0,z,a)
    const w=high?2.7:1.617
    s.rect(x,-19.7,z,len,high?29.5:21.269,w,a,high?'wall':'parapet')
  }
  for(const k of sides){
    place(tall,k*8.753,-17.033,1.,k*-.309)
    place(spire,k*17.467,-17.297,k<0?1.193:1.321)
    wall('Western bastion',12.021,k*14.17,-17.83,0,true)
    wall('Roof terrace',11.,k*6.583,-25.363,PI*.5)
    standardAt(k*5.118,-12.57,1.013,-k*.178)
    standardAt(k*13.977,10.213,.87,-k*1.848)
    for(const v of [-1,1]){
      world.furnish.put('brazier',17+k*3.218,-423.11+v*3.922,0,1.231,peak)
    }
  }
  wall('Far battlement',13.271,0,-29.738,0)
  wall('Sovereign wall',37.13,18.906,.592,PI*.5,true)
  wall('The low battlement',37.73,.492,20.493,0)
  wall('Western parapet',22.39,-18.72,-5.22,PI*.5,true)
  place(drum,-17.069,8.564,.912,-PI*.5)
  place(spire,-16.812,21.379,.761,-PI*.5)
  place(drum,17.865,19.976,1.118)
  place(drum,18.428,.028,.942)
  standardAt(-12.783,12.893,.956,-PI*.587)
  standardAt(-12.84,18.919,.868,-PI*.437)
  for(const sign of sides){
    world.stage.light(17+sign*3.677,peak+4.272,-423.1,0x81b2d6,21.,7.981,false)
    world.stage.light(.294,peak+2.933,-390+sign*2.221,0xffb064,13.2,7.431,false)
  }
  world.stage.light(17,peak+12.861,-418.918,0x6dbefe,71.1,11.816,false)
}

// Portcullis, moving collision plane and the navigation grid must open
// together. Reset the cached routes when an actor fits under the teeth.
export const clearGate=8.96
export function raisePortcullis(game,lift){
  const gate=game.world.northGate
  if(!gate)return
  const prev=gate.lift
  if(Math.abs(prev-lift)<.00001)return
  gate.lift=lift
  gate.item.world.elements[13]=peak+lift
  gate.item.sphere.center.y=gate.y+lift
  gate.collision.min=peak+lift-.013
  if((prev>2.513)!==(lift>2.513)){
    game.path.cost.fill(0)
    game.path.barriers.clear()
  }
}
