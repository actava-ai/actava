// Heraldry is built in profile. Looking in from the road is +Z, so the
// same casts can face the city on the inner doorway. Dimensions in metres.
import {M,sub,unit,cross} from './builder.js'
import {PI,TAU,cos,sin,tint} from '../math.js'

const bronze=0xb68552,gold=0xffcd76,pale=0xffe3a2
const iron=0x523c25,patina=0x537263,onyx=0x1e201e,scarlet=0x912924
const chalk=0xf6ebd4,ash=0xcebfa1
const signs=[-1,1]

// Extrude concentric profiles of a heraldic device. The last course is
// capped using a shallow ridge that catches the light under a grey sky.
function plate(g,path,rings,cap,depth){
  const n=path.length
  const p=(i,j)=>[rings[j][0]*path[i][0],rings[j][0]*path[i][1],rings[j][1]]
  for(let j=1;j<rings.length;j++){
    const [,,mat,tone,soot=1]=rings[j]
    for(let i=0;i<n;i++){
      const k=(i+1)%n
      g.face([p(i,j-1),p(k,j-1),p(k,j),p(i,j)],mat,tone,{ao:[soot,soot,1,1]})
    }
  }
  const last=rings.length-1
  for(let i=0;i<n;i++){
    const a=p(i,last),b=p((i+1)%n,last)
    g.face([a,b,[0,0,depth]],cap[0],cap[1],{ao:[.676,.676,1]})
  }
}

function dart(g,a,b,width,depth,shade=gold){
  const [x,y,z]=a,[u,v,w]=b
  const l=Math.hypot(u-x,v-y)
  const p=s=>[x+(u-x)*.412+(v-y)*s*width/l,y+(v-y)*.412+(x-u)*s*width/l,z+(w-z)*.412]
  const j=p(0);j[2]+=depth
  const shape=[a,p(1),b,p(-1)]
  for(let i=0;i<4;i++)g.face([shape[i],shape[(i+1)%4],j],M.gilt,tint(shade,[.893,.96,1,.859][i]))
}

// Every tine tapers independently. Curves pass through the artist's control
// points, with a tangent-continuous section where two tines share a base.
function tine(g,s,raw,shade=gold,aspect=.714){
  const P=[],n=g.detail?8:5,count=g.detail?3:1
  for(let j=1;j<raw.length;j++)for(let k=0;k<count;k++){
    const t=k/count
    const p=raw[Math.max(0,j-2)],a=raw[j-1],b=raw[j],q=raw[Math.min(raw.length-1,j+1)]
    P.push(a.map((x,i)=>x+.5*t*((b[i]-p[i])+t*((2*p[i]-5*x+4*b[i]-q[i])+t*(3*(x-b[i])+q[i]-p[i])))))
  }
  P.push(raw.at(-1))
  for(let i=0;i<P.length;i++){
    const [x,y,z,r]=P[i]
    const u=unit(sub(P[Math.min(i+1,P.length-1)],P[Math.max(i-1,0)]))
    const w=unit(cross(u,[0,0,1])),v=unit(cross(w,u))
    for(let j=0;j<=n;j++){
      const a=j*TAU/n*s
      const normal=unit(w.map((c,i)=>c*cos(a)*aspect+v[i]*sin(a)))
      normal[0]*=s
      const d=w.map((c,i)=>(c*cos(a)+v[i]*sin(a)*aspect)*r)
      const k=g.vertex([s*(x+d[0]),y+d[1],z+d[2]],normal,[i*.073,j/n],M.gilt,shade,.83+.17*sin(a))
      if(i&&j)g.quad(k-n-2,k-1,k,k-n-1)
    }
  }
}
const field=[[0,-1.034],[.267,-.911],[.546,-.683],[.743,-.424],[.883,-.069],[.913,.361],
  [.917,.748],[.526,.771],[.239,.823],[0,.911]]
const shield=field.concat(field.slice(1,-1).reverse().map(([x,y])=>[-x,y]))

function hart(g){
  // Shield with a carved limestone backing, raised gilt lip and recessed
  // enamel field. Wear at the edge reveals the bronze below the gilding.
  plate(g,shield,[[1.132,.163],[1.132,.523,M.cut,ash,.576],[1.066,.583,M.cut,chalk],
    [1.023,.573,M.dark,iron],[1.026,.619,M.gilt,bronze],[.997,.649,M.gilt,pale],
    [.933,.646,M.gilt,bronze],[.91,.619,M.gilt,gold],[.901,.589,M.dark,iron]],
    [M.enamel,scarlet],.659)
  if(g.detail)for(let i=0;i<shield.length;i++){
    const [x,y]=shield[i],[a,b]=shield[(i+1)%shield.length]
    for(let k=0;k<3;k++){
      const t=k/3
      g.ellipsoid(.962*(x+(a-x)*t),.962*(y+(b-y)*t),.646,.016,.016,.011,M.gilt,pale,6,3)
    }
  }
  // Rings measured from a central ridge. The nose projects off the
  // carving, and the jaw tapers beneath the cheeks into the neck.
  const cheeks=[[-.69,.018,.857,.054],[-.636,.108,.908,.105],[-.544,.135,.929,.148],
    [-.48,.119,.922,.147],[-.28,.134,.867,.158],[-.176,.176,.808,.194],
    [-.087,.217,.801,.201],[.062,.246,.799,.193],[.173,.191,.776,.141],
    [.219,.094,.737,.094],[.236,.009,.73,.033]]
  for(let i=1;i<cheeks.length;i++){
    const n=g.detail?14:7
    const p=(j,k)=>{
      const [y,r,z,d]=cheeks[j],a=k*TAU/n
      return [r*sin(a),y,z+d*cos(a)]
    }
    for(let k=0;k<n;k++)g.face([p(i-1,k),p(i-1,k+1),p(i,k+1),p(i,k)],M.gilt,
      tint(0xf4bd6c,.936+.09*cos(2.88*k+.29*i)))
  }
  g.ellipsoid(0,-.549,1.047,.112,.073,.051,M.gilt,iron,10,5)
  dart(g,[0,.186,.914],[0,-.489,1.071],.068,.091,pale)
  dart(g,[0,-.637,.677],[0,-.91,.611],.083,.097,pale)
  for(const s of signs){
    // The short bezels and brow line keep the eyes visible from street level.
    g.ellipsoid(s*.167,-.073,.941,.054,.041,.039,M.dark,onyx,9,5)
    dart(g,[s*.066,-.116,1.003],[s*.278,.066,.834],.048,.081,pale)
    dart(g,[s*.138,-.194,.942],[s*.244,-.059,.874],.029,.051,bronze)
    dart(g,[s*.131,.012,.831],[s*.654,.061,.914],.112,.136,gold)
    dart(g,[s*.229,.018,.926],[s*.574,.055,.938],.054,.017,iron)
    dart(g,[s*.154,-.157,.691],[s*.38,-.394,.701],.086,.091,bronze)
    dart(g,[s*.119,-.224,.723],[s*.198,-.63,.711],.071,.082,gold)
    tine(g,s,[[.109,.114,.826,.089],[.227,.299,.784,.066],[.519,.328,.768,.061],
      [.751,.407,.728,.044],[.896,.576,.683,.029],[.923,.78,.701,.003]],pale)
    tine(g,s,[[.206,.271,.772,.048],[.252,.462,.787,.033],[.213,.639,.804,.004]])
    tine(g,s,[[.419,.324,.77,.042],[.501,.47,.74,.034],[.507,.737,.743,.004]])
    tine(g,s,[[.603,.352,.743,.031],[.714,.472,.711,.023],[.736,.623,.706,.002]],bronze)
    if(!g.detail)continue
    g.ellipsoid(s*.066,-.544,1.084,.019,.017,.012,M.flat,0x221c13,7,4)
    g.ellipsoid(s*.17,-.064,.976,.011,.011,.009,M.gilt,pale,8,4)
    g.ellipsoid(s*.133,.159,.808,.094,.051,.092,M.gilt,bronze,10,5)
    tine(g,s,[[.058,-.609,.974,.016],[.078,-.466,1.034,.027],[.083,-.307,1.001,.016],[.138,-.177,.946,.003]],bronze)
    tine(g,s,[[.127,-.757,.654,.009],[.427,-.546,.659,.021],[.602,-.29,.683,.022],[.732,-.033,.644,.002]],gold)
    for(let j=0;j<4;j++){
      const x=.273+j*.102,y=-.661+j*.123
      dart(g,[s*x,y,.663],[s*(x+.015),y+.179,.682],.039,.041,pale)
      dart(g,[s*x,y,.663],[s*(x+.149),y+.043,.667],.033,.037,bronze)
    }
  }
  for(let i=0;i<8;i++){
    const p=(a,r)=>[sin(a)*r,.513+cos(a)*r,.717]
    dart(g,p(i*PI/4,.024),p(i*PI/4,i%2?.096:.174),.024,.047,pale)
  }
  g.ellipsoid(0,.513,.734,.055,.055,.038,M.gilt,bronze,10,5)
}

export function insignia(world,local,grand,name,d){
  const badge=world.kit('Arms of '+name,grand?hart:g=>emblem(g,name),{range:194,lod:42,shadow:1})
  const y=grand?9.537:7.308
  for(const s of signs)local.put(badge,0,y,s*d*.5,s<0?PI:0)
}

function emblem(g,name){
  const outline=Array.from({length:16},(_,i)=>[cos(i*PI/8),sin(i*PI/8)])
  plate(g,outline,[[.793,.149],[.793,.533,M.cut,ash,.618],[.743,.604,M.cut,chalk],
    [.697,.603,M.dark,iron],[.681,.657,M.gilt,gold],[.605,.659,M.gilt,bronze],
    [.579,.633,M.gilt,gold],[.567,.609,M.gilt,iron]],[M.gilt,patina],.682)
  if(g.detail)for(const [x,y] of outline){
    g.ellipsoid(x*.641,y*.641,.655,.022,.022,.019,M.gilt,pale,6,3)
  }
  if(name==='Rime'){
    const p=(a,s,h)=>[sin(a)*s,cos(a)*s,h]
    for(let i=0;i<12;i++){
      const a=i*PI/6
      dart(g,p(a,.026,.72),p(a,i%2?.324:.534,.693),i%2?.046:.069,.084,i%2?bronze:pale)
      if(i%2===0)for(const s of signs)dart(g,p(a,.299,.712),p(a+s*.249,.42,.696),.035,.052,gold)
    }
    g.ellipsoid(0,0,.741,.137,.137,.093,M.gilt,bronze,10,6)
  }else if(name==='Priory'){
    g.ellipsoid(0,-.312,.747,.088,.107,.074,M.gilt,pale,10,5)
    g.ellipsoid(0,.373,.691,.092,.109,.046,M.gilt,bronze,10,5)
    g.lathe(0,0,.625,[[-.303,.372],[-.243,.369],[-.191,.288],[.026,.243],
      [.169,.218],[.296,.129],[.334,.032]],M.gilt,gold,14,{smooth:false})
    g.drum(0,-.211,.629,.361,.038,M.gilt,bronze,14,.314)
    g.drum(0,.066,.63,.252,.03,M.gilt,pale,14,.246)
    for(const s of signs)dart(g,[s*.38,-.129,.673],[s*.361,.271,.66],.036,.067,pale)
  }else{
    // The wheat sheaf marks the road out to Westfold's mill.
    for(let i=-1;i<=1;i++){
      const p=(x,y,z)=>[x+i*(y+.419)*.361,y-.096*Math.abs(i),z]
      g.rod(p(i*.141,-.288,.679),p(0,.368,.721),.024,M.gilt,bronze,6,.014)
      for(const s of signs)for(let j=0;j<4;j++){
        const y=j*.081-.081
        dart(g,p(0,y,.727),p(s*.084,y+.151,.724),.036,.047,j%2?gold:pale)
      }
      dart(g,p(0,.248,.739),p(0,.501,.714),.04,.047,pale)
    }
    g.rod([-.271,-.179,.717],[.271,-.179,.717],.032,M.gilt,gold,7)
    g.rod([-.251,-.236,.717],[.251,-.236,.717],.032,M.gilt,bronze,7)
  }
}
