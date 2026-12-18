import {PI,TAU,sin,cos} from '../math.js'
import {M} from './builder.js'
import {court as d} from '../court.js'

const ash=0xe2cfb0,pale=0xfff0d8,gilt=0xdba85d,ivory=0xfff7e2
const skin=d.thickness*.5,glass=0xffffff
const top=d.eaves
const bay=d.d/d.bays
const sill=d.sill,spring=d.spring,rise=d.head-spring,half=d.pane*.5

// Close the spandrel outside an ellipse with coursed blocks on each
// face and a bonded stone reveal. The underlying aperture stays open.
export function vault(g,x,height,rx,ry,depth,upper=true,base=height+ry,count=16){
  const h=depth*.5
  for(let k=0;k<count;k++){
    const p=(i,z)=>{
      const a=(k+i)*PI/count+(upper?0:PI)
      return [x+cos(a)*rx,height+sin(a)*ry,z]
    }
    const front=p(0,h),rear=p(0,-h)
    g.face([front,p(1,h),p(1,-h),rear],M.lime,ash,{ao:.771})
    for(const side of [-1,1]){
      const a=p(0,h*side),b=p(1,h*side)
      const points=[a,[a[0],base,h*side],[b[0],base,h*side],b]
      if(side<0)points.reverse()
      g.face(points,M.stone,pale,{uv:points.map(([u,v])=>[u/4.6,v/4.6])})
    }
  }
}
function slab(g,x,base,end,width){
  g.block(x,(base+end)*.5,0,width,end-base,d.thickness,M.stone,pale,{foot:base<0?.518:.96})
}
export function walls(g,entrance){
  const n=g.detail?24:12
  const low=d.rose-d.r,above=d.rose+d.r
  const w=d.w
  if(entrance){
    const a=d.portal*.5
    for(const u of [-1,1])slab(g,u*(d.w+d.portal)*.25,-1,low,(d.w-d.portal)*.5)
    vault(g,0,d.doorSpring,a,a,d.thickness,true,low,n)
  }else slab(g,0,-1,low,w)
  for(const u of [-1,1])slab(g,u*(w*.5+d.r)*.5,low,above,w*.5-d.r)
  for(const u of [-1,1])vault(g,0,d.rose,d.r,d.r,d.thickness,u>0,d.rose+d.r*u,n)
  slab(g,0,above,top,w)
}
export function windowWall(g){
  const n=g.detail?16:8
  slab(g,0,-.78,sill,d.d)
  slab(g,0,d.head,top,d.d)
  for(let i=0;i<d.bays;i++){
    const x=bay*(i-2)
    for(const s of [-1,1])slab(g,x+s*(bay+d.pane)*.25,sill,d.head,(bay-d.pane)*.5)
    vault(g,x,spring,half,rise,d.thickness,true,d.head,n)
  }
}
export function glazing(g){
  // Both sides of each piece are shaded, while the coloured filters
  // transmit rather than cast an opaque silhouette in the cascades.
  for(const sign of [-1,1]){
    g.at(0,d.rose,sign*(d.d*.5-skin),sign<0?PI:0,()=>{
      const n=g.detail?48:24
      for(let i=0;i<n;i++){
        const p=j=>[d.r*cos(j*TAU/n),d.r*sin(j*TAU/n),0]
        const strip=[[0,0,0],p(i),p(i+1)]
        g.face(strip,M.sunburst,glass,{uv:strip.map(([x,y])=>[.5+x/(2*d.r),.5-y/(2*d.r)])})
      }
    })
    g.at(sign*(d.w*.5-skin),0,0,sign*PI/2,()=>{
      const n=g.detail?16:8
      for(let i=0;i<d.bays;i++){
        const x=bay*(i-2)
        const pane=strip=>g.face(strip,M.lancet,glass,{uv:strip.map(([a,b])=>[.5+(a-x)/d.pane,(d.head-b)/(d.head-sill)])})
        pane([[x-half,sill,0],[x+half,sill,0],[x+half,spring,0],[x-half,spring,0]])
        for(let k=0;k<n;k++){
          const p=j=>[x+half*cos(j*PI/n),spring+rise*sin(j*PI/n),0]
          pane([[x,spring,0],p(k),p(k+1)])
        }
      }
    })
  }
}
export function roseTrace(g,inside){
  const r=d.r,y=d.rose,z=skin+.042
  const n=g.detail?32:16
  const stone=inside?M.ivory:M.cut
  g.arch(0,y,z,r,r,.458,.532,M.lime,ash,n,0,TAU,.004)
  g.arch(0,y,z+.1,r-.058,r-.058,.143,.571,stone,pale,n,0,TAU,0)
  g.arch(0,y,z-.034,r*.844,r*.844,.12,.302,stone,ivory,n,0,TAU,0)
  g.arch(0,y,z-.083,r*.33,r*.33,.116,.264,stone,pale,n,0,TAU,0)
  if(g.detail){
    g.arch(0,y,z+.231,r+.401,r+.401,.092,.146,M.gilt,gilt,48,0,TAU,0)
    g.arch(0,y,z+.144,r*.837,r*.837,.024,.027,M.gilt,gilt,48,0,TAU,0)
  }
  for(let k=0;k<16;k++){
    const a=TAU*(k+.5)/16
    const p=(rad,angle=a,t=0)=>[r*cos(angle)*rad,y+r*sin(angle)*rad,z-.083+t]
    g.rod(p(.349),p(.868),.052,stone,ivory,g.detail?8:4)
    if(g.detail){
      const [X,Y,Z]=p(.729,a+PI/16,.054)
      g.arch(X,Y,Z,.392,.392,.071,.215,M.lime,pale,14,0,TAU,0)
      for(const s of [-1,1])g.rod(p(.422,a,.028),p(.681,a+s*.064,.026),.041,stone,ivory,6)
      g.ellipsoid(...p(.352,a,.123),.101,.099,.079,M.gilt,gilt,7,4)
    }
  }
  if(g.detail)g.arch(0,y,z-.043,r*.161,r*.161,.092,.186,M.gilt,gilt,24,0,TAU,0)
}

export function windowTrace(g,inside){
  const z=skin+.026
  const rich=g.detail&&inside
  const n=g.detail?16:8
  for(let k=0;k<d.bays;k++){
    const x=(k-2)*bay
    const h=spring-sill
    g.arch(x,spring,z,half,rise,.227,.363,M.lime,pale,n)
    for(const sign of [-1,1]){
      const X=x+sign*(half+.114)
      g.block(X,sill+h*.5,z,.226,h,.351,M.lime,pale)
      if(g.detail){
        for(const dy of [.081,h-.077])g.block(X,sill+dy,z,.359,.243,.46,M.cut,ivory)
        g.block(x+sign*.732,sill+4.018,z-.27,.073,8.04,.141,M.cut,pale)
        g.rod([X+sign*.149,sill,z+.096],[X+sign*.149,spring,z+.096],.092,M.lime,pale,8)
      }
    }
    if(g.detail){
      for(const h of [1.649,4.796,7.955]){
        g.block(x,sill+h,z-.296,d.pane,.071,.153,M.dark,0x383231)
      }
      g.arch(x,spring+.287,z-.245,.873,.878,.077,.188,M.cut,ash,20,0,TAU,0)
      for(const u of [-1,0,1]){
        g.arch(x+u*.949,spring-.64,z-.19,.439,.636,.078,.184,M.lime,pale,9)
      }
      if(rich){
        g.arch(x,spring,z+.174,half-.027,rise-.026,.059,.078,M.gilt,gilt,n,0,PI,0)
        for(const i of [-1,1])g.block(x+i*half,sill+h*.5,z+.17,.049,h,.039,M.gilt,gilt)
      }
    }
    g.block(x,sill-.103,z,d.pane+.682,.257,.632,M.lime,pale)
  }
}

export function openHatch(g){
  const w=d.portal*.5,h=d.doorSpring
  for(let u=0;u<3;u++){
    const r=w+u*.361
    const p=skin+.013-.061*u
    g.arch(0,h,p,r,r,.349,.627+.248*u,M.lime,ash,g.detail?21:11)
    for(const s of [-1,1]){
      g.drum(s*(r+.171),h*.5,p,.179,h,M.lime,u===1?pale:ivory,g.detail?13:7)
      for(const y of [.301,h-.292,h-.072]){
        g.drum(s*(r+.171),y,p,.253,.193,M.cut,pale,8)
      }
      if(g.detail){
        g.drum(s*(r+.171),.344,p,.238,.065,M.gilt,gilt,12)
        g.drum(s*(r+.171),h-.176,p,.263,.076,M.gilt,gilt,12)
      }
    }
    if(g.detail)g.arch(0,h,p,r+.016,r+.016,.037,.721+.248*u,M.gilt,gilt,24,0,PI,0)
  }
  g.block(0,h+w+.343,skin+.533,.621,.881,.361,M.lime,ivory)
  g.panel(0,h+w+.343,skin+.733,.581,.784,M.trim,pale)
}
