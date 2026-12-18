import {court} from '../court.js'
import {PI,TAU,cos,sin,random,tint} from '../math.js'
import {M,unit,add,mult,cross} from './builder.js'

const bone=0xecdac7,gold=0xefbd62,grass=0x80933e,wood=0x96623c,bronze=0xba7f39
const signs=[-1,1]
const radial=(a,r,y)=>[sin(a)*r,y,cos(a)*r]
const foliage=[0x5a7829,0x627326,0x788a39,0x5d7527,0x809047,0x586627,0x475727]

function rose(g,p,dir,r,col){
  // Imbricated whorls. Each petal overlaps the lip of the previous one.
  const u=unit(cross([0,0,1],dir)),v=cross(dir,u)
  const pt=(a,x,y)=>add(add(p,mult(dir,y*r)),add(mult(u,r*x*sin(a)),mult(v,r*x*cos(a))))
  if(!g.detail){
    g.ellipsoid(...p,r,r*.856,r,M.rose,col,5,3)
    return
  }
  for(let i=0;i<15;i++){
    const a=i*2.4,k=(i+.3)/15
    const aperture=1.126-.836*k,h=.374+k*.32
    const shade=tint(col,.784+.142*sin(a*3.24))
    for(let j=0;j<=2;j++)for(let s=0;s<=4;s++){
      const f=j*.5,b=s*.5-1,theta=a+.939*b-.063*f
      const radius=aperture*(.23+.71*Math.sin(f*1.37)+.097*b-.18*b*b)
      const height=-.614+.806*k+f*(.61-.79*k+h-.361*b*b+.104*b+.092*sin(4.7*a+1.84*b))
      const rim=add(mult(v,cos(theta)),mult(u,sin(theta)))
      const normal=unit(add(mult(rim,.85),mult(dir,f*1.43-.73)))
      const index=g.vertex(pt(theta,radius,height),normal,[b*.5+.5,f],M.rose,shade,.19+.804*f)
      if(j&&s)g.quad(index-6,index-5,index,index-1)
    }
  }
  g.ellipsoid(...pt(0,0,.387),r*.24,r*.32,r*.23,M.rose,tint(col,.817),5,4)
}

function branch(g,r,start,span,scale,color){
  const tangent=unit(span)
  const pt=t=>add(start,mult(span,t))
  const dark=r.pick(foliage)
  if(g.detail){
    g.rod(start,pt(.981),.015*scale,M.sage,dark,4,.004*scale)
    const side=unit(cross(tangent,[0,0,1]))
    const around=cross(tangent,side)
    for(let i=0;i<14;i++){
      const a=i*2.399,s=r(.112,.215)*scale
      const base=pt((i+.51)*.064)
      const x=add(mult(side,cos(a)),mult(around,sin(a)))
      const y=cross(tangent,x),wide=mult(y,s*.301)
      const offs=add(mult(x,s),mult(tangent,.41*s))
      const middle=add(base,mult(offs,.619))
      const tip=add(base,offs)
      const ridge=add(middle,mult(tangent,.032))
      const col=r.pick(foliage)
      for(const k of signs){
        const n=unit(add(tangent,add(mult(x,-.34),mult(y,k*.44))))
        g.face([base,add(middle,mult(wide,k)),tip,ridge],M.sage,col,{normal:n,ao:[.48,.881,.997,.784]})
      }
    }
  }
  const end=pt(1)
  rose(g,end,tangent,r(.058,.091)*scale,color)
}

function roses(g,seed,cream=false){
  const r=random(84317+seed)
  const col=cream?[0xffcc82,0xf6e4cd,0xffffdf,0xeeb57b]:[0xc92235,0xfe4142,0xe92033,0xff696a,0xc72b44]
  for(let j=0;j<24;j++){
    const x=r(-1.257,1.25),z=r(-.396,.399)
    const y=r(.537,.854)
    const shade=r.pick(foliage)
    for(let i=0;i<3;i++)g.at(x,.213,z,r(0,TAU),()=>{
      g.panel(0,y*.617,0,r(.542,.954),y*1.19,M.herb,shade,{wind:[0,0,.18,.18]})
    })
  }
  if(g.detail){
    for(let i=0;i<89;i++){
      const x=r(-1.331,1.332),z=r(-.529,.532)
      const hue=r.chance(.69)?r.pick(foliage):r.pick(col)
      const h=r(.3691,.3741),dx=r(.011,.046)
      g.face([[x+dx,h,z],[x,h+.002,z-dx],[x-dx*1.39,h,z-dx*.651],[x,h+.005,z+dx*.53]],
        M.sage,hue,{normal:[0,1,0],ao:.616})
    }
  }
  const shape=random(seed+41)
  for(let i=0;i<37;i++){
    const bloom=shape.pick(col)
    const x=shape(-1.166,1.191),z=shape(-.351,.351),a=shape(0,TAU)
    const q=shape(.171,.417)
    branch(g,r,[x,.463,z],[sin(a)*q,shape(.321,.709),cos(a)*q],shape(.783,1.104),bloom)
  }
}
function bed(g){
  g.block(0,.156,0,2.906,.342,1.216,M.ivory,bone,{scale:2.1})
  g.block(0,.132,0,2.917,.033,1.231,M.gilt,bronze)
  g.block(0,.32,0,2.944,.052,1.258,M.lime,bone)
  g.block(0,.352,0,2.812,.029,1.127,M.soil,0x98775d)
  if(g.detail)for(let j=-2;j<=2;j++)for(const s of signs){
    g.block(j*.562,.236,.598*s,.094,.197,.133,M.lime,bone)
  }
}

function vase(g){
  const n=g.detail?18:9
  g.block(0,.106,0,.957,.239,.957,M.ivory,bone)
  g.block(0,.253,0,.773,.13,.764,M.marble,bone)
  g.lathe(0,0,0,[[.267,.373],[.367,.31],[.423,.199],[.513,.19],[.589,.344],[.77,.458],
    [1.031,.499],[1.099,.463],[1.167,.527],[1.234,.518],[1.24,.379]],M.ivory,bone,n,{scale:1.66,arc:true})
  for(const [y,r] of [[.382,.312],[.522,.252],[1.081,.499],[1.206,.541]]){
    g.drum(0,y,0,r,.058,M.gilt,gold,n)
  }
  if(g.detail)for(let i=0;i<n;i++){
    const a=i*TAU/n
    g.rod(radial(a,.239,.54),radial(a,.49,.874),.039,M.gilt,bronze,4,.021)
  }
  g.drum(0,1.23,0,.418,.039,M.soil,0x896f42,n)
}
function cypress(g){
  const r=random(5527)
  const h=3.711
  g.drum(0,1.846,0,.089,1.267,M.bark,wood,7,.049)
  g.lathe(0,1.392,0,[[0,.071],[.836,.138],[1.774,.128],[h-.391,.073],[h-.163,.027]],M.bark,0x3e392c,9)
  for(let i=0;i<(g.detail?96:47);i++){
    const a=i*2.399
    const p=radial(a,r(.166,.361),r(1.449,1.981))
    const span=radial(a+PI/2,r(.209,.357),r(-.09,.09))
    const tip=radial(a,r(.387,.591),p[1]+r(.235,.57))
    const pt=(q,k)=>add(q,mult(span,k))
    if(g.detail&&i%2)g.rod([0,1.344+(p[1]-1.416)*.843,0],p,.013,M.bark,wood,4,.006)
    g.face([pt(p,-1),pt(p,1),pt(tip,1),pt(tip,-1)],M.sprout,r.pick([0x384821,0x4b6229,0x395329,0x43632c]),
      {normal:radial(a,.829,.548),ao:[.599,.317,.924,.951],uv:[[0,0],[1,0],[1,1],[0,1]]})
  }
  for(let i=0;i<(g.detail?194:81);i++){
    const a=i*2.399
    const f=((i*137)%199)/199
    const v=r(.483,.918),base=1.32+f*(h-.489)
    const radius=(.216+.434*Math.pow(1.-f,.53))*(.61+Math.min(f*2.86,.368))
    const p=radial(a,.21*radius,base)
    const t=radial(a,radius,base+v)
    const span=radial(a+PI/2,r(.257,.477)*Math.sqrt(radius),r(-.061,.124))
    const pt=(q,k)=>add(q,mult(span,k))
    const c=tint(r.pick([0x576931,0x365233,0x41622e,0x465b34,0x67732e]),r(.743,1.169))
    g.face([pt(p,-1),pt(p,1),pt(t,1),pt(t,-1)],M.sprout,c,
      {normal:radial(a,.861,.481),ao:[.3,.36,.934,.971],wind:[.04,.04,.216,.216],uv:[[0,0],[1,0],[1,1],[0,1]]})
  }
}

function bench(g){
  for(const sign of signs){
    g.block(sign*.89,.251,0,.281,.514,.625,M.cut,bone)
    g.block(sign*.89,.442,0,.391,.107,.716,M.ivory,bone)
    g.block(sign*.89,.117,0,.41,.234,.737,M.ivory,bone)
    g.beam([sign*.961,.186,-.241],[sign*.961,1.079,-.371],.11,.105,M.timber,wood)
    g.ellipsoid(sign*.961,1.122,-.382,.073,.081,.073,M.gilt,gold,8,5)
  }
  for(let i=-1;i<=1;i++){
    g.block(0,.543,i*.228,2.446,.111,.207,M.planks,wood)
    g.block(0,.884+i*.174,-.301-.026*i,2.448,.157,.077,M.planks,wood)
    if(g.detail)for(const sign of signs)g.ellipsoid(sign*.96,.882+i*.174,-.244-.026*i,.021,.024,.026,M.gilt,bronze,6,4)
  }
}
function trellis(g){
  for(const s of signs){
    const x=s*1.489
    g.block(x,.306,0,.42,.7,.481,M.lime,bone)
    g.block(x,1.647,0,.231,2.212,.281,M.timber,wood)
    for(const y of [.702,2.387,2.836])g.block(x,y,0,.282,.119,.342,M.gilt,bronze)
  }
  for(let i=-6;i<=6;i++){
    for(const s of signs){
      const l=Math.max(-1.4,-1.396+i*.446),u=Math.min(1.4,1.4+i*.446)
      if(u<=l)continue
      const pt=x=>[x,1.45+s*(x-.446*i)*.891,.017*s]
      g.beam(pt(l),pt(u),.047,.036,M.timber,wood)
    }
  }
  g.block(0,2.789,0,3.733,.198,.34,M.timber,wood)
  for(let i=-4;i<=4;i++)g.block(i*.394,2.935,.313,.132,.139,1.353,M.timber,wood)
  for(const s of signs){
    g.panel(s*1.043,2.015,.413,2.074,2.393,M.ivy,tint(0x9fac5b,s>0?.95:1.03),{wind:[.157,.176,0,0]})
    g.panel(s*.754,2.619,.897,1.953,1.038,M.ivy,0xa6aa4b,{wind:[.193,.191,0,0]})
  }
  if(g.detail){
    const r=random(91508)
    for(let j=0;j<33;j++){
      const x=r(-1.573,1.574)
      const y=2.216+.678*r()
      const z=y>2.454?.956:.463
      branch(g,r,[x,y+.121,z-.253],[r(-.196,.218),r(-.17,.201),r(.216,.31)],.739,r.pick([0xff8d78,0xfece9b,0xff6654]))
    }
  }
}


function orchard(g){
  const ring=[[.017,1.57],[.277,1.57],[.346,1.632],[.408,1.632],[.409,1.28],[.311,1.24]]
  g.lathe(0,0,0,ring,M.lime,bone,18,{smooth:false,arc:true,caps:false})
  g.drum(0,.204,0,1.277,.28,M.soil,0xad8966,18)
  const r=random(3581)
  for(let i=0;i<24;i++)g.at(0,0,0,i*TAU/24,()=>{
    g.panel(0,.557,r(.666,1.061),r(.736,1.045),r(.619,.92),i%3?M.fern:M.flowers,i%3?grass:0xf9aa7c,
      {wind:[0,0,.13,.131]})
  })
}

export function garden(w){
  const kit=(name,build,lod=23,range=81)=>w.kit(name,build,{cut:true,lod,range,shadow:1})
  const hedge=kit('Rose edging',bed,17)
  const flowers=[kit('Summer',g=>roses(g,81),17,63),kit('Honey',g=>roses(g,43,true),17,63)]
  const urn=kit('Garden urn',vase,25)
  const tree=kit('Cypress',cypress,23,121)
  const seat=kit('Garden seat',bench,20)
  const arcade=kit('Climbing roses',trellis,24,97)
  const border=kit('Orchard seat',orchard)
  const y=court.y
  const herb=(x,z,key,a=0)=>{
    w.put(hedge,x,y,z,a)
    w.put(flowers[key],x,y,z,a)
    w.collision.rect(x,z,2.88,1.16,a,y-.12,.516,'garden')
  }
  const topiary=(x,z,s,a)=>{
    const bowl=w.put(urn,x,y,z,a,0xffffff,s)
    const shrub=w.put(tree,x,y,z,a,0xffffff,s)
    w.foreground(bowl,w.collision.circle(x,z,.491*s,y-.15,1.337*s,'vase'))
    w.foreground(shrub,w.collision.circle(x,z,.478*s,y+1.134*s,3.81*s,'cypress'))
  }
  for(const s of signs){
    topiary(32+8.544*s,-70.931,1.132,.661*s)
    topiary(32+3.548*s,-45.076,.883,.443*s)
    topiary(32+12.801*s,-82.141,.85,.869*s)
    herb(32+10.717*s,-70.189,0)
    herb(32+8.598*s,-82.411,1)
    herb(32+3.757*s,-82.883,0,PI)
    const x=32+s*6.127
    herb(x,-37.196,1,PI)
    herb(32+s*9.171,-37.196,0,PI)
    w.put(arcade,x,y,-45.113)
    w.collision.rect(x,-45.113,3.277,.578,0,y-.1,3.191,'trellis')
    w.put(seat,x,y,-44.296)
    w.collision.rect(x,-44.296,2.398,.751,0,y-.137,1.127,'bench')
    const tx=s>0?51:16,tz=s>0?-41:-40
    w.put(border,tx,y,tz)
    w.collision.circle(tx,tz,1.577,y-.123,.523,'border')
    w.furnish.put('brazier',32+s*2.782,-44.213,0,1.022)
    w.furnish.put('lamp',32+s*11.181,-37.39,s<0?-.43:PI+.43,1.07)
  }
  for(const [x,z,a] of [[17.144,-82.187,0],[44.901,-70.42,PI],[22.873,-37.143,PI]]){
    if(w.collision.blocked(x,z,1.12))continue
    w.put(seat,x,y,z,a)
    w.collision.rect(x,z,2.412,.759,a,y-.213,1.194,'bench')
  }
  for(const [x,z,a,s] of [[38.723,-83.516,0,1.12],[27.557,-83.432,0,.96],[22.011,-83.522,0,1.164],
    [23.92,-35.974,PI,1.06],[47.685,-35.798,PI,1.162],[39.541,-35.739,PI,.921]]){
    w.furnish.put('ivy',x,z,a,s,y+3.473)
  }
}
