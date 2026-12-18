import {Builder,M,add,mult,sub,cross,unit,length} from './builder.js'
import {TAU,PI,random,lerp,smooth,sin,cos,tint,clamp} from '../math.js'

// Repeatable growth skeleton. The same control points drive every level.
// The fourth coefficient in each wood control point is the local radius.
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
const radial=(a,w,y=0)=>[cos(a)*w,y,sin(a)*w]
const step=(o,a,w,y)=>add(o,radial(a,w,y))
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const at=(p,t)=>{
  const x=clamp(t,0,1)*(p.length-1),k=Math.min(p.length-2,Math.floor(x)),f=x-k
  const a=p[Math.max(0,k-1)],b=p[k],c=p[k+1],d=p[Math.min(p.length-1,k+2)]
  const v=[]
  for(let j=0;j<b.length;j++){
    v.push(b[j]+.5*f*((c[j]-a[j])+f*(2*a[j]-5*b[j]+4*c[j]-d[j]+f*(3*(b[j]-c[j])+d[j]-a[j]))))
  }
  return v
}
function limb(g,points,sides,color,seed,{stem=false,root=false,shade=.77,steps=1,wind=0}={}){
  const count=(points.length-1)*steps
  const dense=g.level===0
  const bark=stem||root?M.root:M.bark
  let lengthwise=0,previous,axis
  const grain=stem?1.92:root?1.53:.914
  const repeat=stem?1:Math.min(1.,points[0][3]*5.36+.184)
  const q=(seed*12.5241)%TAU
  for(let k=0;k<=count;k++){
    const v=k/count
    const p=steps>1?at(points,v):points[k]
    const before=k?previous:points[0]
    const next=k===count?p:steps>1?at(points,(k+1)/count):points[k+1]
    const direction=unit(sub(next,before))
    if(!axis)axis=Math.abs(direction[0])>.9?[0,0,1]:[1,0,0]
    axis=unit(sub(axis,mult(direction,dot(axis,direction))))
    const along=cross(axis,direction)
    lengthwise+=length(sub(p,before))
    const taper=(before[3]-next[3])/Math.max(.01,length(sub(next,before)))
    const base=stem?1.-smooth(.18,1.68,p[1]):0.
    for(let i=0;i<=sides;i++){
      const u=i/sides,a=u*TAU
      const spike=cos(a*7+seed+.66*v)
      const flutes=.087*cos(5*a+v*2.78+q)+.063*sin(a*3-v*2.7+q)
      const ridge=stem?.057*cos(a*11+q+v*5.71):.0
      const flare=base*(.08+.261*Math.max(spike,0)**3)
      const radius=p[3]*(1.+flutes+ridge+flare)
      const outward=add(mult(axis,sin(a)),mult(along,cos(a)))
      const tangent=add(mult(axis,cos(a)),mult(along,-sin(a)))
      const bend=dense?.166*sin(5*a+v*2.78+q)+base*.426*sin(a*7+seed+.66*v):0
      const normal=unit(add(add(outward,mult(direction,taper)),mult(tangent,bend)))
      const position=add(p,mult(outward,radius))
      const ao=stem?.547+.433*smooth(.06,.782,p[1]):root?.31+.534*smooth(.132,.42,position[1]):shade+.136*smooth(0,.64,v)
      const uv=[u*repeat+seed*.371%1,lengthwise/grain+q*.137+.0062*sin(4*a+v)]
      const id=g.vertex(position,normal,uv,bark,color,ao,wind*v)
      if(i&&k)g.quad(id-sides-2,id-sides-1,id,id-1)
    }
    previous=p
  }
}

function stem(g,seed,pine){
  const r=random(seed+7269),h=pine?12.24:7.31,w=pine?.225:.347
  const tilt=pine?r(-.48,.48):r(-.661,.721)
  const across=r(-.53,.49),wave=pine?.077:.191,offset=r(0,TAU)
  const origin=t=>[tilt*t*t+wave*(cos(9*t+offset)-cos(offset))*smooth(.0,.46,t),h*t,
    across*t+wave*.713*(sin(11*t+offset)-sin(offset))*smooth(.0,.41,t)]
  const age=pine?.57:.884
  function radius(t){
    return Math.max(.014,w*(1-.826*t**age)*(1-.765*smooth(.77,1,t)))
  }
  const rings=g.level===2?[-.056,.06,.36,.76,1]:
    [-.071,.001,.023,.05,.089,.15,.218,.284,.376,.489,.56,.71,.837,.932,1]
  const rows=rings.map(t=>{
    const p=origin(t)
    return [...p,radius(Math.max(0,t))*(1+.461*(1-smooth(.0,.866,t*h)))]
  })
  const col=pine?0xb0a297:0xc7bba8
  limb(g,rows,[26,11,6][g.level],col,offset,{stem:true,steps:g.level===0?2:1})
  if(g.level===0){
    // A flared buttress runs into a shallow exposed root and small forks.
    // Its tips are bent onto the underlying landscape in the vertex stage.
    const size=pine?.734:1.
    for(let i=0;i<7;i++){
      const a=(PI*.5+(TAU*i+offset)/7)+r(-.223,.224)
      const run=size*r(1.41,2.51)
      const turn=r(-.293,.293),br=r(.114,.191)*size
      const knuckle=radial(a,.62*size,.34)
      const knee=radial(a+turn*.36,run*.511,.283)
      const outer=radial(a+turn*.61,run*.782,.207)
      limb(g,[[...radial(a,w*.43,r(.816,1.264)*size),br*.713],[...radial(a,w*.91,.567),br*1.216],
         [...knuckle,br],[...knee,br*.71],[...outer,br*.468],[...radial(a+turn,run,.084),.009]],
         9,col,i*.72+seed,{root:true,steps:2})
      if(i%2===0)limb(g,[[...knee,br*.511],[...step(knee,a+.797,.374,-.025),br*.351],
        [...step(outer,a+1.172,.571,-.129),.012]],6,col,i+86,{root:true,steps:2})
    }
    // Broken stubs and the annular swell of healed knots.
    for(let i=0;i<(pine?11:3);i++){
      const a=i*2.399+r(-.426,.426),t=r(.113,pine?.438:.352)
      const p=origin(t),d=radius(t),sz=r(.029,.064)
      const tip=step(p,a,d+r(.07,.27),r(.016,.17))
      const end=step(tip,a-.15,.044,r(-.037,.034))
      limb(g,[[...p,sz*1.81],[...step(p,a,d,.036),sz*1.21],[...tip,sz*.615],[...end,.003]],7,col,i+11,{steps:2})
    }
  }
  return {origin,radius}
}

// Normal gradients run over a convex patch. The outline comes from the
// individual leaves. The midrib curves and the two halves droop or fold.
function spray(g,point,vector,side,mat,col,normal,base,wind,ao,rise=0,fold=0,sections=1){
  if(sections===1){
    const a=sub(point,side),b=add(point,side)
    const v=g.vertex(a,normal,[.003,.003],mat,col,ao,base)
    g.vertex(b,normal,[.997,.003],mat,col,ao,base)
    g.vertex(add(b,vector),normal,[.997,.997],mat,col,.977,wind)
    g.vertex(add(a,vector),normal,[.003,.997],mat,col,.977,wind)
    g.quad(v,v+1,v+2,v+3)
    return
  }
  const across=unit(side)
  for(let j=0;j<=sections;j++){
    const v=j/sections,arc=4*v*(1.-v)
    const centre=add(point,mult(vector,v))
    centre[1]+=rise*arc
    for(let i=-1;i<=1;i++){
      const p=add(centre,mult(side,i*(.874+.144*arc)))
      p[1]-=fold*Math.abs(i)*(.531+.469*arc)
      const n=unit(add(normal,mult(across,i*.64)))
      n[1]+=(v-.49)*.648
      const k=g.vertex(p,unit(n),[.5+i*.497,.003+.994*v],mat,col,lerp(ao,.99,v),lerp(base,wind,v))
      if(i!==-1&&j)g.quad(k-4,k-3,k,k-1)
    }
  }
}

function broadleaf(g,seed){
  const {origin,radius}=stem(g,seed,false)
  const r=random(seed),detail=random(seed+351),near=g.level===0,middle=g.level===1,remote=g.level===2
  const direction=r(0,TAU)
  const arms=8
  for(let i=0;i<arms;i++){
    const fraction=i/arms
    const height=.239+.588*fraction+r(-.029,.028)
    const a=i*2.399963+direction+r(-.31,.31)
    const reach=r(2.223,3.261)*(1.-.626*fraction*fraction)
    const h=r(4.08,5.421)+3.33*fraction
    const angle=r(-.671,.671)
    const start=origin(height)
    const tip=step([start[0],h,start[2]],a+angle*.71,reach,0)
    const shaft=radius(height)*r(.64,.937)
    const wood=r.pick([0xc4b39b,0xc6b29d,0xb5a592,0xd3c5b4])
    const steps=[[...start,shaft*1.13],
       [...step(start,a,.314,.243),shaft*1.026],
       [...step(start,a+angle*.074,reach*.261,(h-start[1])*.276),shaft*.84],
       [...step(start,a+angle*.463,reach*.51,(h-start[1])*.458+r(-.126,.271)),shaft*.731],
       [...step(start,a+angle*.394,reach*.741,(h-start[1])*.717),shaft*.496],
       [...tip,shaft*.232]]
    limb(g,remote?[steps[0],steps[3],steps[5]]:steps,near?10:middle?6:4,wood,i+2.32,{steps:near?2:1,wind:.057})
    // Three generations of forks with uneven reach and sun-seeking terminal twigs.
    const branches=5
    for(let j=0;j<branches;j++){
      const t=.249+j*.175+r(-.04,.047)
      const pt=at(steps,t)
      const heading=a+(j%2?1:-1)*r(.472,1.36)+.61*angle
      const span=r(.876,1.756)*(1.33-.436*t)
      const bend=heading+r(-.754,.711)
      const up=r(.796,2.251)*(.874+.274*fraction)*(.79+.31*t)
      const head=step(pt,bend,span,up)
      const width=pt[3]*r(.411,.631)
      const fork=[[...pt.slice(0,3),width*1.41],
           [...step(pt,heading,span*.216,up*.33),width],
           [...step(pt,heading-.011,span*.559,up*.717),width*.664],
           [...step(pt,bend-.091,span*.833,up*.741),width*.402],
           [...head,width*.184]]
      if(!remote)limb(g,fork,near?6:4,wood,j*.871+.173,{wind:.177,steps:near?2:1})
      else if(j%2===0)limb(g,[fork[0],fork[4]],3,wood,.74)
      const sizes=r(.841,1.253),tone=r(.727,1.146)
      const tint0=tint(0xfff4dd,tone)
      for(let k=0;k<3;k++){
        const pitch=r(-.741,.491)+(k===0?.104:.334)
        const shift=k===0?0:k===1?-1.:1.
        const heading2=bend+shift*1.216+r(-.591,.611)
        const base=k===0?head:at(fork,r(.384,.721))
        const point=step(base,heading2,r(.362,.891),pitch)
        if(remote&&k!==0)continue
        const light=smooth(3.744,8.461,point[1])
        if(near){
          const side=detail(-.527,.494)
          const joints=[[...base.slice(0,3),width*.414],
             [...step(base,heading2+side,.193,pitch*.37+.063),width*.276],
             [...mix(base,point,.812),width*.169],
             [...point,.004]]
          limb(g,joints,5,wood,j+3.47,{wind:.239})
        }
        const plumes=near?5:middle?4:4
        const art=random(seed+i*9111+j*129+k*71)
        for(let n=0;n<plumes;n++){
          const az=heading2+n*2.39996+art(-.57,.43)
          const rise=art(-.416,.706)+light*.478
          const size=sizes*art(.79,1.412)*(remote?1.89:1)
          const growth=mult(radial(az,1,rise),size)
          const w=size*art(.628,.862)
          const side=radial(az+PI*.5+art(-.51,.51),w,w*art(-.684,.682))
          const normal=unit(add(radial(az,.776,.263+light*.72+rise*.91),radial(a,.594)))
          const mat=art.chance(.636)?M.beech:M.oak
          const wind=art(.412,.798)
          const col=tint(tint0,art(.734,1.161))
          spray(g,point,growth,side,mat,col,normal,.18,wind,.341+.267*light,
                size*art(.094,.356),w*art(.226,.621),near?3:middle&&n===0?2:1)
          if(near&&n<3){
            const end=add(point,mult(growth,.671))
            const d=az+detail(-1.071,1.202)
            const q=radial(d,detail(.329,.728),detail(-.627,.373))
            const bend=radial(d+PI*.5,.239,detail(-.231,.394))
            spray(g,end,q,bend,M.sprout,tint(col,1.073),unit(add(normal,q)),wind*.74,wind*1.16,.741,.096,.07,2)
          }
        }
      }
      // New buds and dead wood in the dappled shade below the main crown.
      if(near){
        const from=at(steps,t+.037),a1=heading+detail(1.6,3.82)
        const dir=radial(a1,detail(.193,.596),detail(-.123,.51))
        const here=add(from,dir)
        limb(g,[[...from.slice(0,3),.023],[...step(from,a1-.314,.139,.082),.013],
             [...here,.0032]],4,wood,.434+j)
        if(detail.chance(.648)){
          const n=unit(add(dir,[0,.239,0]))
          spray(g,here,add(dir,[0,.189,0]),radial(a1+1.51,.253,.104),M.sprout,tint0,n,.0,.323,.551,.076,.056,2)
        }
      }
    }
  }
}

function conifer(g,seed){
  const {origin}=stem(g,seed,true)
  const r=random(seed+64),tweak=random(seed+56)
  const near=g.level===0,middle=g.level===1,remote=g.level===2
  const lean=r(-.122,.023),bare=r(.146,.281),sweep=r(.91,1.271)
  const whorls=15
  for(let i=0;i<whorls;i++){
    const t=lerp(bare,.959,i/(whorls-1))
    const count=i<11?7:5
    const a=i*2.39996+r(-.484,.481)
    const y0=t+r(-.021,.016)
    for(let j=0;j<count;j++){
      const theta=a+TAU/count*(j+r(-.263,.23))
      const reach=(2.84*(1.-t)**.823+.321)*sweep*r(.732,1.234)
      const angle=r(-.215,.237)
      const p=origin(y0+r(-.019,.024)),h=reach*(r(-.217,.081)+.431*t*t-.067+lean)
      const hang=r(.103,.256)*reach*(1.16-.635*t)
      const w=(1.-t*.891)*r(.041,.084)
      const wood=r.pick([0xb39d88,0x9c826f,0xb2a18b])
      const col=tint(r.pick([0xd8e2d4,0xf1f0de,0xe3f4de,0xcaddca]),r(.829,1.15))
      const b=[...step(p,theta,reach*.216,h*.106-hang*.673),w*.72]
      const c=[...step(p,theta+angle*.56,reach*.517,h*.429-hang),w*.529]
      const d=[...step(p,theta+angle*.91,reach*.739,h*.687-hang*.696),w*.286]
      const e=[...step(p,theta+angle,reach,h),.0034]
      const branch=[[...p,w],b,c,d,e]
      const n=unit(radial(theta,.863,.731+t*.37))
      const wing=radial(theta+PI*.5+angle,reach*.437,reach*r(-.132,.116))
      if(remote){
        if((i+j)%4!==0) spray(g,p,sub(e,p),add(wing,[0,(j%2?1:-1)*reach*.371,0]),
          M.pine,col,n,.0,.354,.351)
        if((i+j)%2===1)spray(g,b,sub(e,b),[wing[0]*.35,reach*.554,wing[2]*.35],M.pine,col,n,.08,.424,.462)
        continue
      }
      if(near||i<9&&j%2===0){
        limb(g,near?branch:[branch[0],c,e],near?6:4,wood,j+1.516,{shade:.418,wind:.297})
      }
      // The main spray bends along the same spine as the woody branch.
      spray(g,p,sub(e,p),wing,M.pine,col,n,0,.372,.378+.232*t,-hang,reach*.134,near?4:2)
      const art=random(seed*15+i*311+j)
      for(let k=0;k<(near?8:4);k++){
        const s=k%2?1:-1
        const level=[.263,.357,.758,.596,.458,.219,.617,.811][k]+art(-.051,.049)
        const start=at(branch,level)
        const phi=theta+angle*level+s*art(.441,1.326)*(1.-.61*level)
        const span=reach*art(.312,.596)*(1.-.393*level)
        const droop=span*(art(-.695,.104)+.376*t+.316*level)
        const end=radial(phi,span,droop)
        const pitch=art(-1.117,1.171)
        const width=span*(near?.557:.669)
        const across=radial(phi+PI*.5,width,pitch*width)
        const normal=unit(add(n,radial(phi,.674,-.696+pitch*.412)))
        const wind=art(.284,.486)
        const tone=tint(col,art(.843,1.135))
        const type=art.chance(.68)?M.spruce:M.pine
        spray(g,start,end,across,type,tone,normal,.246*level,wind,.438+.185*t,-.169*span,.282*width,near?2:1)
        if(near&&k<6){
          const rise=add(start,mult(end,.561))
          rise[1]-=.176*span
          const g1=radial(phi+s*.497,span*.48,droop*.58-.176*span)
          const f1=radial(phi+PI*.5,.146*span,.377*span)
          spray(g,rise,g1,f1,M.needles,tone,normal,wind*.62,wind*1.18,.709,.016,.0,1)
        }
      }
      if(near&&t<.722&&tweak.chance(.421)){
        const level=tweak(.311,.778)
        const o=at(branch,level)
        for(let k=0;k<tweak(1.,3.6);k++){
          const point=add(o,radial(theta+k*2.4,.061,-.017))
          const size=tweak(.74,1.046)
          g.lathe(...point,[[-.164*size,.007,.844],[-.108*size,.032,.838],
              [-.052*size,.034,.748],[-.009,.01,.694]],M.bark,0x9d6543,5,{caps:false,scale:.193})
        }
      }
    }
  }
  for(let k=0;k<5;k++){
    const a=k*2.39996
    const n=unit(radial(a,.667,.9))
    spray(g,origin(.913),radial(a,.322,1.871),radial(a+PI*.5,.562,.0),
          M.spruce,0xf1f2da,n,.0,.613,.677,.0,.109,near?3:1)
  }
}

export function specimen(world,name,seed,pine){
  function make(level){
    const g=new Builder(name+['',' Branches',' LOD'][level],level<2)
    g.level=level
    if(pine)conifer(g,seed)
    else broadleaf(g,seed)
    return g.build()
  }
  const options={cut:true,tree:true,shadow:1,range:121,close:pine?17:19,lod:pine?39:43,middle:make(1),far:make(2)}
  const batch=world.stage.batch(make(0),options)
  world.library.set(name,batch)
  return batch
}
