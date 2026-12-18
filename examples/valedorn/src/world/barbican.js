// The two entrance gates survive in the raised position. Deep oak leaves
// stand against the tunnel walls. Coordinates are metres from road level.
import {M} from './builder.js'
import {PI,TAU,sin,cos,tint,random} from '../math.js'

const stone=0xe7dac3, ivory=0xf8ebd4
const forged=0x5b5040, tar=0x302a25, oak=0xcdad8a, bronze=0xc99555
const sides=[-1,1]
const localY=(g,side,x,z,fn)=>g.at(side*x,0,z,-side*PI*.5,fn)

// A hand-hewn door plank has a different section of the grain field on
// every board. Its narrow bevel catches the light from the archway.
function stave(g,x,y,w,h,depth,rng) {
  const col=tint(oak,rng(.864,1.107))
  const d=w*.5,a=.017,z=depth+rng(-.0083,.0091),t=.014
  const profile=[[-d,-.02],[-d,z-t],[-d+a,z],[d-a,z],[d,z-t],[d,-.02]]
  const origin=rng(),grain=rng()
  const lo=y-h*.5,hi=y+h*.5
  for(let i=0;i<profile.length-1;i++){
    const [left,p]=profile[i],[right,q]=profile[i+1]
    const u=origin+(Math.abs(p-z)+left)/1.98
    const v=u+Math.hypot(right-left,q-p)/1.98
    g.face([[x+left,lo,p],[x+right,lo,q],[x+right,hi,q],[x+left,hi,p]],
       M.timber,col,{ao:[.49,.49,.93,.93],
       uv:[[grain,u],[grain,v],[grain+h/2.12,v],[grain+h/2.12,u]]})
  }
}

function stud(g,x,y,z,r=.029,material=M.iron,tone=0xb89e76){
  // Six faceted sides and a chamfered cap, flattened against the strap.
  const c=[x,y,z+r*.646]
  for(let i=0;i<6;i++){
    const a=i*PI/3,b=a+PI/3
    g.face([c,[x+r*cos(a),y+r*sin(a),z],[x+r*cos(b),y+r*sin(b),z]],material,tone)
  }
}

function hook(g,x,y,z,sign,right,len,h,material=M.dark,col=forged){
  let last
  for(let i=0;i<13;i++){
    const t=i/12,a=4.932*t
    const r=1.-t*.76
    const next=[x+sign*(t*.57+sin(a)*r*.357)*len,y+right*(1.-cos(a)*r)*h,z]
    if(i)g.beam(last,next,.061-t*.037,.04,material,col)
    last=next
  }
  stud(g,...last,.042,M.gilt,bronze)
}

function hinge(g,i,w,y,z,h) {
  const x=t=>i*t*w
  g.block(x(.444),y,z,w*.848,h,.061,M.dark,forged)
  g.block(x(.421),y,z+.036,w*.741,.026,.017,M.iron,0x8f7855)
  // Knuckle, hinge pin and two forged leaves.
  g.drum(x(.034),y,z-.056,.098,.411,M.iron,forged,9)
  for(const s of sides){
    g.drum(x(.034),y+s*.178,z-.056,.118,.073,M.gilt,bronze,9)
    g.ellipsoid(x(.034),y+s*.229,z-.056,.066,.079,.066,M.dark,forged,7,4)
    hook(g,x(.302),y+s*h*.413,z+.017,i,s,.714,.162)
    hook(g,x(.811),y+s*h*.321,z+.021,-i,s,.424,.093)
    g.beam([x(.829),y,z],[x(.866),y+s*.088,z],.051,.064,M.dark,forged)
    g.beam([x(.866),y+s*.088,z],[x(.913),y,z],.051,.064,M.dark,forged)
  }
  for(let k=0;k<10;k++)stud(g,x(.091+k*.081),y,z+.046,.037,M.gilt,0xcb9f58)
}

function oakDoors(g,w,leg,d){
  const top=leg-.181,H=top-.084,hingeZ=d*.5-1.12
  const breadth=w*.5-.048
  for(const s of sides)localY(g,s,w*.5,hingeZ,()=>{
    const rng=random(4931+s*101)
    const i=-s,cx=i*breadth*.5
    g.block(cx,H*.5+.082,-.011,breadth,H,.125,M.planks,g.detail?0x322a23:oak,{vertical:true,foot:.413})
    if(!g.detail)return
    const n=Math.round(breadth/.244)
    for(let k=0;k<n;k++)stave(g,i*(k+.5)*breadth/n,H*.5+.083,breadth/n-.0049,H,.12,rng)
    for(const a of [.027,.974])g.block(i*a*breadth,H*.5+.076,.129,.217,H+.04,.082,M.timber,tint(oak,.74),{vertical:true})
    for(const h of [.14,.86]){
      const y=.083+H*h
      g.block(cx,y,.146,breadth+.014,.268,.101,M.timber,oak)
      hinge(g,i,breadth,y,.219,.173)
    }
    g.beam([i*.15,.224*H,.156],[i*(breadth-.141),.817*H,.156],.217,.112,M.timber,tint(oak,.897))
    g.block(cx,H*.484+.13,.175,breadth,.185,.149,M.timber,tint(oak,.796))
    hinge(g,i,breadth,H*.484+.13,.274,.106)
    for(const y of [.161,top-.061]){
      g.block(cx,y,.14,breadth+.017,.139,.093,M.dark,forged)
      for(let k=0;k<n;k++)stud(g,i*(k+.5)*breadth/n,y,.187)
    }
    for(const u of [.039,.963]){
      const x=i*u*breadth
      g.block(x,H*.5+.079,.183,.089,H,.036,M.dark,tint(forged,.916))
      for(let k=0;k<15;k++)stud(g,x,.21+k*(H-.264)/14,.199,.029)
    }
    // Latch and a hand-beaten iron ring.
    const x=i*(breadth-.463),y=1.427
    g.block(x,y,.151,.313,.426,.053,M.dark,tar)
    for(const a of sides)for(const b of sides)stud(g,x+a*.118,y+b*.169,.183,.027,M.gilt,bronze)
    g.rod([x,y+.081,.153],[x,y+.081,.257],.049,M.iron,bronze,9)
    const path=t=>[x+.117*sin(t),y-.051+.118*cos(t),.253-.026*(1-cos(t))]
    for(let k=0;k<20;k++)g.rod(path(k*TAU/20),path((k+1)*TAU/20),.0213,M.iron,0x93816a,6)
    g.rod([x,y-.092,.166],[x,y-.092,.192],.038,M.flat,0x170e0b,7)
    g.block(x,y-.124,.187,.029,.089,.008,M.flat,0x170e0b)
  })
}

function grille(g,s,leg,rise,z,grand){
  const t=leg+(grand?1.286:.857),width=Math.sqrt(1-((t-leg)/rise)**2)*s
  const cap=(x)=>leg+rise*Math.sqrt(Math.max(0,1-(x/s)**2))
  const last=grand?8:6
  for(let k=-last;k<=last;k++){
    const x=k*width/(last+.096),h=cap(x)+.451
    g.block(x,(t+h)*.5,z,.139,h-t,.15,M.dark,0x463b31,{vertical:true})
    if(!g.detail)continue
    g.drum(x,t+.036,z,.105,.176,M.iron,0x6e5b45,6)
    g.drum(x,t-.074,z,.168,.164,M.dark,forged,4,.112)
    g.drum(x,t-.308,z,.006,.426,M.iron,0x655950,4,.168)
  }
  for(let k=0;k<(grand?6:5);k++){
    const y=t+.184+k*(grand?.469:.395)
    const w=s*Math.sqrt(Math.max(0,1-((y-leg)/rise)**2))
    if(w<.02)continue
    g.block(0,y,z,w*2+.47,.126,.136,M.iron,forged)
    if(!g.detail)continue
    for(let j=-last;j<=last;j++){
      const x=j*width/(last+.096)
      if(Math.abs(x)>w+.05)continue
      g.block(x,y,z,.18,.18,.19,M.dark,0x342b27)
      stud(g,x,y,z+.093,.044,M.gilt,bronze)
    }
  }
  if(!g.detail)return
  // Two square iron tracks set into quoins up to the springing.
  for(const side of sides)localY(g,side,s,z,()=>{
    for(const a of sides){
      g.block(a*.152,leg*.5,0,.118,leg,.183,M.dark,tar,{vertical:true})
      for(let i=0;i<6;i++){
        const y=.31+i*(leg-.56)/5
        g.block(a*.168,y,.072,.183,.124,.081,M.iron,forged)
        stud(g,a*.157,y,.116,.034)
      }
    }
  })
}

function intrados(g,s,leg,rise,d,grand){
  // Stone ribs and timber braces beneath the gatehouse floor. These
  // project inwards from the tunnel wall above the open leaves.
  for(const z of [-1,1]){
    const position=z*(d*.5-.409)
    g.arch(0,leg,position,s-.219,rise-.218,.27,.291,M.lime,stone,21,0,PI,.0058)
    for(const x of sides){
      const courses=grand?9:7
      for(let i=0;i<courses;i++){
        const h=leg/courses
        g.block(x*(s-.049),(i+.5)*h,position,.31,h-.014,.31,M.cut,tint(stone,.813+.158*sin(i*9)))
      }
      g.block(x*(s-.049),leg-.021,position,.522,.271,.426,M.lime,stone)
      g.block(x*(s-.096),.286,position,.396,.573,.51,M.cut,stone)
    }
  }
  if(!g.detail)return
  const interval=grand?1.39:1.213
  for(const u of [-1,0,1]){
    g.arch(0,leg,interval*u,s-.129,rise-.129,.21,.253,M.cut,oldStone,23,0,PI,.0031)
    for(const x of sides){
      g.block(x*(s-.12),leg+.114,interval*u,.42,.237,.363,M.cut,stone)
      g.block(x*(s-.167),leg+.261,interval*u,.473,.081,.438,M.lime,ivory)
    }
  }
  for(const s0 of sides){
    const x=s*.379*s0,h=leg+rise*.881
    g.block(x,h,0,.206,.338,d-1.346,M.timber,0x907764,{vertical:false})
    for(const z of [-1,0,1])g.block(x,h-.041,interval*z,.263,.34,.162,M.dark,forged)
  }
  for(const k of sides){
    const y=leg+rise-.188,z=k*.5*interval
    g.block(0,y,z,1.216,.101,.764,M.flat,0x100e0a)
    for(const u of sides){
      g.block(u*.616,y-.044,z,.166,.144,.958,M.lime,stone)
      g.block(0,y-.064,z+u*.423,1.204,.121,.103,M.cut,stone)
    }
    for(let i=-3;i<=3;i++)g.block(i*.16,y-.082,z,.051,.051,.81,M.dark,forged)
  }
}
const oldStone=0xb3a48f

export function entrance(g,w,leg,rise,d,grand) {
  const s=w*.5
  oakDoors(g,w,leg,d)
  intrados(g,s,leg,rise,d,grand)
  for(const side of sides)g.at(0,0,0,side>0?0:PI,()=>grille(g,s,leg,rise,d*.5-.837,grand))
}

export function gateCollision(local,w,d,grand){
  const leg=grand?4.68:3.82
  for(const s of sides){
    local.rect(s*(w*.5-.137),-.12,0,.386,leg+.45,d+.211,0,'door')
    local.rect(0,leg+(grand?.768:.344),s*(d*.5-.837),w,3.59,.269,0,'grille')
  }
}


// Wrought iron brackets, with a fire basket outside and an oil lamp in
// the passage. Place the light origins above the lip of the bowl.
function bracket(g,oil){
  g.block(0,-.416,0,.244,1.163,.109,M.dark,forged)
  g.beam([0,-.779,0],[0,-.377,.594],.117,.131,M.iron,forged)
  g.block(0,-.387,.39,.143,.121,.81,M.dark,forged)
  for(let k=0;k<2;k++){
    const y=k?-.858:.042
    g.block(0,y,.052,.362,.169,.08,M.dark,0x524535)
    if(g.detail)for(const s of sides)stud(g,.113*s,y,.093,.047,M.gilt,bronze)
  }
  const z=.732,n=g.detail?10:6
  g.lathe(0,0,z,[[-.612,.012,.56],[-.482,.077],[-.447,.14],[-.365,.083],
    [-.291,.153],[-.26,.241],[-.196,.257]],M.dark,forged,n)
  g.drum(0,-.44,z,.134,.039,M.gilt,bronze,n)
  g.drum(0,-.259,z,.261,.04,M.gilt,bronze,n)
  const r=oil?.213:.316
  if(oil){
    g.lathe(0,0,z,[[-.257,.147],[.063,.183],[.217,.147]],M.fire,0xffce79,n,{smooth:false})
    g.lathe(0,0,z,[[.197,.199],[.241,.267],[.292,.254],[.427,.077],[.561,.011]],M.iron,forged,n,{smooth:false})
    g.drum(0,.271,z,.268,.03,M.gilt,bronze,n)
  }else{
    g.lathe(0,0,z,[[-.211,.237],[-.079,.243],[-.053,.307],[-.019,.314]],M.dark,forged,n)
    g.drum(0,.009,z,r*.868,.047,M.fire,0xf5501c,n)
    if(g.detail)for(let i=0;i<6;i++)g.at(0,0,z,i*PI/3,()=>{
      const h=.086+.031*sin(i*27)
      g.ellipsoid(0,.041,.157,.083,h,.071,M.dark,0x311a0d,5,4)
      g.rod([.046,.012,.138],[-.069,.09,.197],.027,M.fire,0xfa7617,5,.016)
    })
  }
  if(!g.detail)return
  for(let i=0;i<n;i++){
    g.at(0,0,z,i*TAU/n,()=>{
      const a=TAU/n
      g.beam([0,-.23,.222],[0,.21,r],.031,.043,M.dark,forged)
      g.beam([0,.13,r],[sin(a)*r,.13,r*cos(a)],.036,.044,M.iron,forged)
      if(!oil)g.drum(0,.217,r,.038,.181,M.gilt,bronze,6,.006)
      else g.ellipsoid(0,.133,r+.012,.023,.037,.021,M.gilt,bronze,7,4)
    })
  }
}
export function gateLights(world,local,w,d,grand){
  const half=w*.5
  const bowl=world.kit('Gate Brazier',g=>bracket(g,false),{lod:39,range:164,shadow:1})
  for(const s of sides){
    const h=grand?3.71:3.038
    const x=(half+.376)*s,z=d*.5+.334
    const source=local.put(bowl,x,h,z)
    const p=local.pt(x,h+.031,z+.732)
    world.fires.push({p,source,size:grand?.78:.667})
    world.stage.light(...local.pt(x,h+.33,z+.774),0xffa346,grand?25.34:20.01,grand?8.831:7.941)
    if(!grand)continue
    const lamp=world.kit('Oil lamp',g=>bracket(g,true),{lod:23,range:106,shadow:0})
    const lx=s*(half-.061),height=3.217
    local.put(lamp,lx,height,-2.168,-s*PI*.5)
    world.stage.light(...local.pt(lx-s*.757,height,-2.168),0xffae4c,10.74,6.676)
    local.rect(lx-s*.617,height-.457,-2.168,.687,.91,.438,0,'lamp')
  }
}
