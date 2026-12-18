import {court as c} from '../court.js'
import {PI,TAU,cos,sin} from '../math.js'
import {garden} from './garden.js'
import {placeFountain} from './fountain.js'
import {M} from './builder.js'

const bone=0xf6e9ce,black=0x524342,gold=0xf5b951,brass=0xb47939

// The marble stops leave room for a single person in armour. The opening
// is clear from both directions and lies on the centre of the nave.
function hitch(g){
  g.block(0,.106,0,.751,.212,.751,M.marble,bone)
  g.block(0,.24,0,.663,.121,.663,M.ivory,bone)
  g.lathe(0,0,0,[[.271,.314],[.36,.294],[.44,.216],[.521,.189],[1.119,.159],
    [1.184,.201],[1.249,.258],[1.337,.258]],M.ivory,bone,g.detail?14:8)
  for(const y of [.353,.51,1.089,1.231,1.343]){
    g.drum(0,y,0,y>.409&&y<1.18?.211:.309,.048,M.gilt,brass,12)
  }
  g.ellipsoid(0,1.51,0,.179,.203,.179,M.gilt,gold,g.detail?17:8,8)
  g.drum(0,1.718,0,.093,.289,M.gilt,gold,8,.01)
  if(!g.detail)return
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    g.rod([.18*cos(a),.506,.18*sin(a)],[.152*cos(a),1.084,.152*sin(a)],.031,M.gilt,brass,6)
  }
}

function chain(g){
  const n=g.detail?14:6
  const sag=t=>[.148+1.098*t,1.2-.377*sin(t*PI),.148*t]
  for(let k=0;k<n;k++){
    const a=sag(k/n),b=sag((k+1)/n)
    g.rod(a,b,.026,M.dark,black,5)
    if(g.detail){
      const p=sag((k+.5)/n)
      g.ellipsoid(...p,.044,.044,.044,M.gilt,k%2?gold:brass,6,4)
    }
  }
}

export function parvis(w,{stag,block}){
  placeFountain(w)
  const l=w.local(c.x,c.y,c.z-c.d*.5-1.232,0)
  const post=w.kit('Gold finial',hitch,{lod:21,range:91})
  const links=w.kit('Braided chain',chain,{lod:18,range:69})
  const frame=w.kit('Azure alcove',niche,{lod:28,range:97})
  const star=w.kit('Mariner’s rose',inlay,{lod:38,range:110,shadow:-1})
  w.put(star,c.x,c.y,-74.263)
  for(const s of [-1,1]){
    const x=s*5.814
    l.put(frame,x,0,1.182,PI)
    const stand=l.put(block,x,-.016,-.617,0,0xffffff,1.18,.88,1.14)
    w.foreground(stand,l.rect(x,0,-.617,1.89,1.096,2.376,0,'plinth'))
    const hart=l.put(stag,x,1.094,-.617,s*.648,0xffffff,1.384)
    w.foreground(hart,l.round(x,1.104,-.617,.771,3.458,'statue'))
    w.furnish.put('brazier',c.x+s*4.099,-70.106,0,1.147)
    w.furnish.put('standard',c.x+s*5.632,-81.653,s===1?PI:0,1.157)
    const stop=l.put(post,1.012*s,0,0)
    w.foreground(stop,l.rect(s*1.012,-.164,0,.764,1.946,.753,0,'hitch'))
    const tie=l.put(links,1.012*s,0,0,s<0?PI:0)
    w.foreground(tie,l.rect(s*1.803,0,0,1.092,1.229,.209,0,'chain'))
  }
  garden(w)
}

function niche(g){
  const sky=0x5780a3
  const ay=3.384,r=1.396,rise=1.358
  g.block(0,ay*.5,.084,2*r,ay,.164,M.marble,sky,{scale:2.19})
  const n=g.detail?22:11
  for(let i=0;i<n;i++){
    const a=i*PI/n,b=a+PI/n
    const p=t=>[r*cos(t),ay+rise*sin(t),.166]
    const points=[[0,ay,.166],p(a),p(b)]
    g.face(points,M.marble,sky,{uv:points.map(([x,y])=>[(r-x)/2.19,y/2.19])})
    if(g.detail&&i%2===0){
      const angle=(a+b)*.5,dx=cos(angle),dy=sin(angle)
      const point=(s,h)=>[dx*s-dy*h,ay+dy*s+dx*h,.178]
      const col=i%4===0?brass:gold
      g.face([point(.421,0),point(.991,-.046),point(1.363,0),point(.991,.046)],M.gilt,col)
    }
  }
  g.arch(0,ay,.257,r,rise,.251,.409,M.cut,bone,n)
  g.arch(0,ay,.337,r-.046,rise-.046,.074,.29,M.gilt,brass,19,0,PI,0)
  for(const s of [-1,1]){
    const x=s*1.521
    g.block(x,1.712,.184,.324,3.424,.386,M.cut,bone)
    g.drum(x,1.86,.394,.137,2.816,M.ivory,bone,10)
    for(const [y,m,h] of [[.381,M.marble,.719],[.8,M.gilt,.127],[3.187,M.ivory,.331],[3.09,M.gilt,.063],[3.34,M.gilt,.078]]){
      g.block(x,y,.283,.457,h,.586,m,m===M.gilt?brass:bone)
    }
  }
}

// The compass stones are flush with one another. Each joint is shared
// so that the whole design can reflect the same view at grazing angles.
function inlay(g){
  const face=(p,m,c)=>g.face(p,m,c,{normal:[0,1,0],uv:p.map(([x,,z])=>[x*.631,z*.631])})
  const point=(i,r)=>[sin(TAU*i/96)*r,.023,cos(TAU*i/96)*r]
  const ring=(a,b,m,c,n=64)=>{
    for(let i=0;i<n;i++){
      const x=i*96/n,y=(i+1)*96/n
      face([point(x,a),point(x,b),point(y,b),point(y,a)],m,c)
    }
  }
  const ash=0xf3d6ab,blue=0x7aa4b4,wine=0x9d3c34
  g.drum(0,-.054,0,2.627,.145,M.marble,blue,96)
  ring(.23,.341,M.gilt,gold,32)
  ring(.341,.73,M.ivory,ash,32)
  ring(.73,.804,M.gilt,brass,32)
  ring(1.993,2.038,M.gilt,gold,96)
  ring(2.323,2.376,M.gilt,brass,96)
  ring(2.376,2.491,M.marble,bone,96)
  ring(2.491,2.538,M.gilt,gold,96)
  ring(2.538,2.631,M.lime,ash,96)
  for(let j=0;j<16;j++){
    const x=j*6
    const a=point(x,.804),b=point(x-3,.804),c=point(x+3,.804)
    const tip=point(x,j%2?1.624:1.993)
    face([b,tip,a],j%2?M.ivory:M.gilt,j%2?ash:gold)
    face([a,tip,c],j%2?M.ivory:M.marble,j%2?wine:ash)
    for(const q of [x-1.5,x+1.5]){
      const p=t=>point(q+t,2.183)
      const mid=point(q,2.038),outer=point(q,2.323)
      for(const d of [-1.5,1.5]){
        face([mid,p(d),outer],M.marble,blue)
        face([point(q+d,2.038),p(d),mid],M.ivory,ash)
        face([p(d),point(q+d,2.323),outer],M.ivory,ash)
      }
    }
    if(!g.detail)continue
    const p=(t,r)=>point(x+t,r)
    face([p(3,1.479),p(2.239,1.691),p(3,1.903),p(3.761,1.691)],M.gilt,gold)
  }
  g.drum(0,-.011,0,.23,.068,M.gilt,gold,32)
}
