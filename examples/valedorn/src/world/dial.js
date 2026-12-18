import {Matrix4} from 'three'
import {M,unit} from './builder.js'
import {TAU,PI,sin,cos,tint,random} from '../math.js'
import {dialRadius,dialRim,dialStep,king} from '../watch.js'
import {atlas} from './land.js'

const stone=0xbdb7ab,gold=0xb79365,silver=0xeae4d9,black=0x6a6b64
const peak=atlas.highBridge[4]

function floor(g){
  const n=136,r=dialRadius,y=dialStep
  const colour=random(7246)
  const pos=(t,d,k=y)=>[d*cos(t),k,d*sin(t)]
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n
    const face=[pos(a,r),[0,y,0],pos(b,r)]
    const uv=face.map(([u,,v])=>[Math.min(.988,Math.abs(u/r)*.984+.002),Math.min(.988,Math.abs(v/r)*.984+.002)])
    g.face(face,M.dial,0xffffff,{normal:[0,1,0],uv})
    const u=a+.00052,v=b-.00052
    const outside=dialRim
    const rim=i%2===0?stone:silver
    const trim=colour(.8,1.031)
    const top=(p,q,h,m,c)=>{
      const t=[pos(u,p,h),pos(v,p,h),pos(v,q,h),pos(u,q,h)]
      g.face(t,m,c,{normal:[0,1,0],uv:t.map(([x,,z])=>[x*.417,z*.417])})
    }
    top(r-.004,r+.067,y+.001,M.gilt,gold)
    top(r+.049,r+.48,y+.007,M.marble,tint(rim,trim))
    top(r+.478,outside,y-.004,M.gilt,gold)
    if(g.detail){
      const middle=(a+b)*.5
      const [x,,z]=pos(middle,r+.268)
      g.at(x,y+.018,z,-middle,()=>{
        const p=[[-.16,0,0],[0,0,.174],[.16,0,0],[0,0,-.174]]
        g.face(p,M.dark,black,{normal:[0,1,0]})
        g.ellipsoid(0,-.009,0,.057,.026,.057,M.gilt,gold,7,4)
      })
    }
  }
  g.drum(0,.0,0,dialRim-.047,.034,M.dark,black,n)
}

export function memorial(world){
  const disk=world.kit('The coronation dial',floor,{range:181,lod:47,shadow:-1})
  world.put(disk,king.x,peak,king.z)
  gardens(world)
}


// Windblown drifts. Individual stations share the same ridge line so
// the thin trailing edge falls smoothly into the joints of the pavement.
function cornice(g,seed){
  const r=random(seed),a=r(0,TAU),b=r(0,TAU)
  const rows=g.detail?11:5,n=g.detail?28:12
  let prior
  for(let j=0;j<=rows;j++){
    const v=j/rows,points=[]
    for(let i=0;i<=n;i++){
      const u=i/n
      const x=2.*u-1.,z=2.*v-1.
      const ridge=.135*sin(a+u*11.)+.107*sin(b-u*18.)
      const s=sin(PI*u)**.6
      const depth=sin(PI*v)**.71
      const h=s*depth*(.77+.054*cos(12.01*v+b)-ridge*.68-.28*z+.151*sin(a+9.*(v+u)))
      points.push([x-.341*depth,h-.094,z*(.881+ridge)-ridge-.187*h])
    }
    if(prior)for(let i=0;i<n;i++){
      const p=[prior[i],points[i],points[i+1],prior[i+1]]
      const normal=p.map(([x,,z])=>unit([x*.54,1.,z*.69]))
      g.face(p,M.rock,silver,{normal,uv:p.map(([x,,z])=>[x,z])})
    }
    prior=points
  }
}

const raw=0x5c5b5b,blue=0x31465c,pale=0xdbdad8,brown=0x774737
const signs=[-1,1]
function helm(g){
  const n=g.detail?23:11
  const profile=[[.062,.194],[.168,.209],[.211,.191],[.269,.182],[.327,.148],[.376,.095],[.407,.031]]
  g.lathe(0,0,0,profile,M.steel,raw,n,{arc:true})
  g.drum(0,.194,0,.227,.032,M.gilt,gold,n)
  g.drum(0,.184,0,.286,.032,M.dark,raw,n,.192)
  g.drum(0,.234,0,.209,.038,M.dark,black,n)
  g.ellipsoid(0,.429,0,.041,.043,.042,M.gilt,gold,8,5)
  for(const s of signs){
    g.block(s*.068,.152,.176,.116,.051,.052,M.dark,0x131411)
    g.rod([s*.161,.169,.122],[s*.124,.009,.157],.06,M.steel,raw,6,.041)
  }
  g.rod([0,.217,.204],[0,.027,.233],.027,M.gilt,gold,6,.018)
  if(!g.detail)return
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    g.rod([.182*sin(a),.197,.182*cos(a)],[.113*sin(a),.368,.113*cos(a)],.009,M.gilt,gold,4)
    for(let j=0;j<2;j++){
      const u=a+.196*j
      g.ellipsoid(.212*sin(u),.219,.212*cos(u),.009,.009,.009,M.gilt,gold,6,4)
    }
  }
}
function sword(g){
  const blade=[[.086,.032],[.436,.054],[.921,.063],[1.32,.073]]
  for(const s of signs)for(let i=0;i<blade.length-1;i++){
    const [y,w]=blade[i],[h,d]=blade[i+1]
    g.face([[0,y,.028*s],[w*s,y,.0],[d*s,h,0],[0,h,.028*s]],M.steel,silver)
    g.face([[-w*s,y,0],[0,y,.028*s],[0,h,.028*s],[-d*s,h,0]],M.steel,pale)
    g.rod([0,y,.026*s],[0,h,.026*s],.009,M.gilt,gold,4)
  }
  g.rod([-.237,1.33,0],[.237,1.33,0],.031,M.gilt,gold,8)
  for(const s of signs){
    g.rod([s*.186,1.331,0],[s*.317,1.239,0],.039,M.gilt,gold,8,.016)
    g.ellipsoid(s*.319,1.237,0,.036,.037,.036,M.gilt,gold,7,4)
  }
  g.drum(0,1.516,0,.039,.361,M.leather,brown,8)
  g.drum(0,1.342,0,.073,.111,M.gilt,gold,8)
  g.ellipsoid(0,1.719,0,.072,.079,.057,M.gilt,gold,10,6)
  g.ellipsoid(0,1.717,.045,.038,.037,.023,M.enamel,blue,8,5)
  if(g.detail)for(let j=0;j<14;j++)g.drum(0,1.39+.021*j,0,.041,.008,M.iron,raw,8)
}
function marker(g,seed){
  const r=random(seed)
  g.block(0,.036,0,1.406,.33,.886,M.stone,stone,{foot:.48})
  g.block(0,.231,0,1.431,.149,.936,M.lime,pale)
  g.block(0,.314,0,1.299,.087,.813,M.cut,stone)
  g.at(-.277,.354,.072,r(-.631,.417),()=>g.nested(new Matrix4().makeRotationX(-.173),()=>helm(g)))
  g.at(.083,.188,-.089,r(-.48,.671),()=>g.nested(new Matrix4().makeRotationZ(r(-.17,.136)),()=>sword(g)))
  g.at(.387,.374,.09,0,()=>{
    g.drum(0,.026,0,.167,.054,M.gilt,gold,13)
    for(const [x,z,h] of [[-.103,.052,.204],[.031,.045,.153],[.056,-.066,.254]]){
      g.lathe(x,0,z,[[.004,.049],[h*.767,.045],[h-.006,.044],[h+.003,.034],[h-.019,.016]],M.wax,0xe0cd9f,11)
      if(g.detail)for(const side of signs){
        const a=side*1.06+r(-.75,.75)
        g.ellipsoid(x+.041*sin(a),h-.048,z+.041*cos(a),.007,.041,.008,M.wax,0xe9d5b3,6,4)
      }
      g.ellipsoid(x,h+.031,z,.016,.062,.018,M.fire,0xe59149,8,5)
      if(g.detail)g.drum(x,h+.012,z,.007,.027,M.dark,black,5)
    }
  })
  if(!g.detail)return
  for(let i=0;i<51;i++){
    const u=i/51,dx=r(-.06,.057)
    const a=r(-.28,.26),x=u*1.417-.7
    g.ellipsoid(x+dx,.337+r(-.009,.01),-.27+a*.41,.134,r(.026,.11),r(.141,.267),M.rock,pale,6,4)
  }
  for(let j=0;j<9;j++){
    const p=(j-4)*.127
    g.rod([p,.23,.473],[p+.036,.261,.473],.009,M.gilt,gold,4)
    g.rod([p,.198,.473],[p,.263,.473],.008,M.gilt,gold,4)
  }
}

function gardens(world){
  const r=random(9767)
  const banks=Array.from({length:4},(_,i)=>world.kit('Snow bank '+i,g=>cornice(g,i*178+9),
    {lod:32,range:172,shadow:0}))
  const rock=Array.from({length:3},(_,i)=>world.kit('Tomb of the watch '+i,g=>marker(g,466+i*17763),{lod:22,range:104,shadow:1}))
  const drift=(x,z,a,w,h,d)=>world.put(r.pick(banks),x,peak,z,a,silver,w,h,d)
  const clearing=(x,z)=>Math.hypot(x-king.x,z-king.z)
  for(const sign of signs){
    for(let j=0;j<87;j++){
      const [x,z,a]=j<37?[17+sign*r(14.76,17.381),r(-417.5,-398.372),PI*.5]:
        j<72?[17+sign*r(6.612,16.63),r(-418.54,-417.159),0]:[17+sign*r(.983,14.411),r(-386.733,-385.873),PI]
      if(clearing(x,z)<13.841)continue
      drift(x,z,a+r(-.509,.496),r(.49,3.092),r(.126,.817),r(.553,1.64))
    }
    for(let j=0;j<19;j++)drift(17+sign*r(4.991,5.636),r(-428.191,-434.74),PI*.5+r(-.41,.481),r(.573,2.83),r(.143,.747),r(.419,1.09))
  }
  for(const [x,z,h] of [[2.806,-416.71,.864],[4.312,-417.231,.491],[1.071,-411.277,.713],
    [31.941,-417.59,.971],[30.113,-416.439,.617],[33.877,-413.91,.773],[.88,-405.13,.577],
    [33.976,-397.16,.931],[31.46,-400.634,.513],[31.26,-390.269,.744],[29.347,-387.418,.437]]){
    world.tree(x,z,0,h,true,false,.841,1.124)
    drift(x,z,0,1.351,.611,1.43)
  }
  for(let j=0;j<3;j++){
    const x=2.873+.876*cos(j*1.137),z=-414.674+2.831*j,a=1.317+.147*j
    const item=world.put(rock[j],x,peak,z,a)
    const b=world.collision.rect(x,z,1.479,.913,a,peak-.114,2.29,'tomb')
    world.foreground(item,b)
    world.stage.light(x+.269,peak+.834,z-.314,0xffa363,.89,2.119)
    for(let i=0;i<8;i++)drift(x+r(-.72,.36),z+r(-.84,.961),a+r(-.5,.5),r(.4,1.04),r(.243,.381),r(.34,.714))
  }
  for(const sign of signs){
    for(let j=0;j<36;j++){
      const x=17+sign*r(13.8,16.2),z=r(-416.,-399.)
      drift(x,z,PI*.5+r(-.714,.638),r(.353,2.41),r(.081,.243),r(.341,1.12))
    }
  }
}
