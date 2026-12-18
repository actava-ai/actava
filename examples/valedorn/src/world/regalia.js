import {court as c,dais,pedestal} from '../court.js'
import {PI,TAU,cos,sin,lerp,tint} from '../math.js'
import {M,sub,unit,cross} from './builder.js'
import {candle} from './tavern.js'

const moon=0xfff2d2,pale=0xeedfbf,gold=0xffcc6f,brass=0xce9145,bronze=0x936b46
const black=0x524541,ox=0x6e1719,cherry=0xab1e27,blue=0x263751
const signs=[-1,1]

function platform(g){
  const y=c.polish,d=dais,w=d.half,end=10.517
  for(let i=0;i<d.count;i++){
    const k=i*d.run,start=d.start+k,x=w-k,h=y+(i+1)*d.rise
    const length=end-start,mid=(start+end)*.5
    g.block(0,h-.078,mid,2*x,.156,length,M.ivory,i%2?moon:pale,{scale:3.422,foot:.747,bottom:false})
    for(const sign of signs)g.block(x*sign,h-.04,mid,.027,.034,length,M.gilt,brass)
    g.block(0,h-.062,start-.009,2*x+.057,.026,.025,M.gilt,gold)
    if(g.detail){
      for(const sign of signs)g.block(x*sign,h-.108,mid,.021,.021,length,M.marble,pale)
      g.block(0,h-.115,start-.007,2*x+.047,.018,.025,M.marble,pale)
    }
  }
  // A single piece of cloth folded over all six treads.
  let seam=0
  const strip=(a,y,b,h)=>{
    const wide=1.186
    const next=seam+Math.hypot(a-b,y-h)/3.52
    g.face([[-wide,y,a],[-wide,h,b],[wide,h,b],[wide,y,a]],M.runner,moon,
      {uv:[[0,seam],[0,next],[1,next],[1,seam]]})
    seam=next
  }
  const excess=.029
  strip(-9.713,y+excess,d.start-.028,y+excess)
  for(let k=0;k<d.count;k++){
    const a=d.start+k*d.run-.028,b=k===d.count-1?9.126:a+d.run
    const base=y+excess+k*d.rise
    strip(a,base,a,base+d.rise)
    strip(a,base+d.rise,b,base+d.rise)
    if(g.detail)g.rod([-1.246,base+.027,a-.031],[1.246,base+.027,a-.031],.022,M.gilt,gold,8)
  }
  for(const side of signs){
    const x=side*3.747
    g.block(x,5.136,9.941,.751,10.272,.746,M.ivory,pale)
    for(const y of [.34,1.136,8.469,9.913]){
      g.block(x,y,9.825,.952,.184,.931,M.marble,moon)
      g.block(x,y+.11,9.825,.978,.041,.936,M.gilt,gold)
    }
    g.drum(x,5.096,9.472,.32,8.144,M.ivory,moon,12)
    g.drum(x,8.917,9.472,.476,.493,M.ivory,moon,10,.26)
    g.drum(x,8.709,9.472,.493,.17,M.gilt,brass,10)
    for(let j=0;j<2;j++){
      g.drum(side*(1.356+j*.108),5.113,10.103,.082,8.613,M.gilt,j?gold:bronze,7)
    }
  }
  g.block(0,9.697,9.922,8.026,.977,.798,M.ivory,pale)
  for(const y of [9.214,10.19])g.block(0,y,9.881,8.19,.141,.834,M.gilt,gold)
  if(g.detail)for(let i=-10;i<=10;i++){
    g.ellipsoid(i*.369,9.761,9.492,.096,.142,.063,M.gilt,brass,8,5)
  }
  // The antler tapestry, hung against the south wall.
  g.rod([-2.32,9.201,9.897],[2.32,9.201,9.897],.062,M.gilt,gold)
  g.at(0,0,9.782,PI,()=>g.hanging(0,9.18,.014,3.921,7.811,M.arras,0xffffff,0,69))
  g.rod([-3.93,9.04,9.012],[3.93,9.04,9.012],.077,M.gilt,brass,9)
}

function drapery(g){
  const grid=(n,m,point,c)=>{
    for(let k=0;k<=m;k++)for(let i=0;i<=n;i++){
      const u=i/n,v=k/m,p=point(u,v)
      const right=sub(point(u+.001,v),point(u-.001,v))
      const down=sub(point(u,v+.001),point(u,v-.001))
      const normal=unit(cross(right,down))
      const ao=.816+.149*sin(u*36.1+v*.927)
      const ix=g.vertex(p,normal,[u,v],M.brocade,c,ao)
      if(k*i)g.quad(ix-n-2,ix-n-1,ix,ix-1)
    }
  }
  const n=g.detail?56:18
  for(const s of signs){
    const curve=(u,v)=>{
      const draw=Math.exp(-((v-.683)**2)*9.22),fall=1.-draw
      const x=2.091+draw*.858+(u-.5)*(2.547*fall+.671)
      const t=2.31+v*2.36+u*42.17
      const fold=(.061+.133*fall)*(sin(t+.561*sin(2*v+u*7))+.331*sin(1.62*t))
      const z=8.906-.437*draw+.127*cos(7.81*v)+fold
      const y=9.143-8.119*v+v*(.093*sin(t)+.06*cos(u*7.63))
      return [s*x,y,z]
    }
    grid(n,g.detail?31:11,curve,moon)
    const p=curve(.5,.683)
    for(const o of [0,.096]){
      const points=Array.from({length:25},(_,j)=>curve(j/24,.689+.008*sin(j*.191)))
      for(let k=1;k<points.length;k++){
        const a=points[k-1],b=points[k]
        g.rod([a[0],a[1]+o,a[2]-.094],[b[0],b[1]+o,b[2]-.094],.032,M.gilt,gold,6)
      }
    }
    g.ellipsoid(p[0],p[1],p[2]-.22,.118,.161,.071,M.gilt,gold,9,5)
    for(const t of signs){
      const x=p[0]+s*t*.102
      g.rod([p[0],p[1],p[2]-.24],[x,p[1]-.392,p[2]-.298],.024,M.gilt,gold,6)
      g.lathe(x,p[1]-.41,p[2]-.298,[[-.311,.097],[-.119,.052],[-.053,.076],[0,.047]],M.linen,gold,9)
    }
    const sweep=(u,v)=>{
      const drape=sin(u*PI)
      const left=s*(u*3.78-.139)
      const top=9.279-1.293*drape-.061*sin(u*32)
      const z=8.534-.227*drape-.109*sin(26*v+6*drape)-.173*sin(PI*v)
      return [left,top-v*(1.18+drape*.141),z]
    }
    grid(n,g.detail?16:6,sweep,pale)
  }
}

function base(g){
  g.block(0,.153,0,1.657,.267,2.116,M.marble,pale,{scale:2.21})
  g.block(0,.302,0,1.547,.107,2.042,M.gilt,brass)
  g.block(0,.689,0,1.344,.73,1.82,M.ivory,moon)
  for(const s of signs)for(const t of signs){
    g.drum(.639*s,.686,.841*t,.133,.778,M.marble,moon,8)
  }
  g.block(0,1.033,0,1.488,.063,2.03,M.gilt,gold)
  g.block(0,1.159,0,1.631,.164,2.111,M.marble,moon)
  g.block(0,1.237,0,1.516,.071,2.074,M.gilt,brass)
  for(const sign of signs)g.at(0,0,sign*.911,sign<0?PI:0,()=>{
    g.block(0,.694,.013,.894,.511,.079,M.gilt,brass)
    g.panel(0,.694,.057,.833,.451,M.trim,0xffffff)
  })
}

function torchiere(g){
  const n=g.detail?14:7
  g.lathe(0,0,0,[[.014,.366],[.119,.341],[.184,.269],[.211,.161],[.313,.1],
    [.553,.069],[.812,.091],[.937,.203],[1.093,.09],[1.631,.064],[1.712,.157],[1.861,.166]],
    M.gilt,bronze,n)
  if(g.detail)for(const y of [.171,.271,.891,1.142,1.663,1.79]){
    g.drum(0,y,0,y<.19?.274:.149,.047,M.gilt,gold,10)
  }
  candle(g,0,1.833,0,.317)
  for(let i=0;i<4;i++){
    const a=i*PI*.5
    g.at(0,0,0,a,()=>{
      const arm=[[0,1.276,0],[.224,1.209,0],[.317,1.327,0],[.317,1.571,0]]
      for(let j=1;j<arm.length;j++)g.rod(arm[j-1],arm[j],.033,M.gilt,brass,7)
      g.drum(.317,1.521,0,.046,.118,M.gilt,gold,8,.126)
      candle(g,.317,1.58,0,.264+.034*cos(i*7))
    })
  }
}

function chandelier(g){
  const n=g.detail?24:12
  for(const [r,y] of [[1.876,0],[1.172,1.016]]){
    const point=(a,h,r0=r)=>[r0*cos(a),y+h,r0*sin(a)]
    for(let i=0;i<n;i++){
      const a=TAU*i/n,b=TAU*(i+1)/n
      g.beam(point(a,0),point(b,0),.176,.159,M.dark,black)
      for(const s of signs)g.rod(point(a,s*.083),point(b,s*.083),.039,M.gilt,gold,6)
      if(i%2===0){
        const [x,Y,z]=point(a,.111)
        candle(g,x,Y,z,.191+sin(i*18.19)*.041)
        if(g.detail){
          const socket=point(a,.07,r*.896)
          g.rod(point(a,.058),socket,.046,M.gilt,bronze,7)
          g.drum(socket[0],y+.061,socket[2],.04,.093,M.gilt,gold,7,.102)
          candle(g,socket[0],Y,socket[2],.287)
        }
        g.drum(x,y-.24,z,.011,.369,M.gilt,gold,6,.106)
        if(i%6===0)g.rod([x,Y,z],[0,4.172,0],.031,M.dark,bronze,6)
      }
      if(g.detail)g.ellipsoid(...point(a,0,r+.081),.062,.067,.062,M.gilt,gold,7,4)
    }
  }
  g.lathe(0,0,0,[[.216,.084],[.589,.267],[1.051,.314],[1.114,.127],[3.886,.068],[4.103,.329],[4.24,.117],[4.481,.039]],M.gilt,brass,11)
  g.drum(0,8.43,0,.034,8.868,M.dark,black,7)
}

export function audience(world,l,library){
  const kit=(name,build,lod=31,range=71)=>world.kit(name,build,{lod,range,cut:true,shadow:1})
  const regalia=key=>world.stage.batch(library[key].geo,{far:library[key+'Far'].geo,range:61,lod:key==='Throne'?23:19,shadow:1})
  l.put(kit('Stepped dais',platform,44),0,0,0)
  l.put(kit('Swags and curtains',drapery,33),0,0,0)
  l.put(regalia('Throne'),0,pedestal,7.708)
  l.rect(0,pedestal,7.521,1.448,3.46,1.516,0,'seat')
  l.rect(0,0,9.469,7.519,9.696,2.139,0,'arras')
  const stag=regalia('GiltHart')
  const block=kit('Bronze plinth',base)
  const arm=kit('Throne lights',torchiere,27,57)
  const lamp=kit('Candle wheels',chandelier,37,71)
  const warm=(x,y,z,power,r)=>world.stage.light(...l.pt(x,y,z),0xffac58,power,r)
  for(const z of [-4.52,4.52]){
    l.put(lamp,0,6.386,z)
    warm(0,6.36,z,32.7,11.477)
  }
  for(const s of signs){
    const a=s*.628
    const x=3.181*s,z=3.016
    l.put(block,x,0,z)
    l.rect(x,0,z,1.582,1.296,2.179)
    l.put(stag,x,1.262,z,a,0xffffff,1.257)
    l.round(x,1.12,z,.682,3.184)
    for(const [u,v,k,scale] of [[1.97,pedestal,6.949,1.297],[3.786,.038,-6.681,1.19],[3.886,.038,-1.784,1.131]]){
      const p=l.put(arm,s*u,v,k,0,0xffffff,scale)
      world.foreground(p,l.round(u*s,v,k,.361*scale,2.107*scale,'candelabrum'))
      warm(s*u,v+1.994*scale,k,10.854*scale,6.6*scale)
    }
    for(const z of [1.236,5.985,-4.6])warm(s*6.943,3.697,z,6.39,5.41)
    world.stage.light(...l.pt(s*6.44,7.828,-.546),0x809eff,33,10.77,false)
    // Tapestries above the shoulders of each sentry.
    l.put(kit('Hall pennon',g=>{
      g.rod([-1.61,0,0],[1.61,0,0],.06,M.gilt,gold,8)
      g.hanging(0,-.026,0,2.33,5.88,M.arras,moon,0.,3)
    }),s*5.619,9.17,-9.851)
  }
  world.stage.light(...l.pt(0,4.669,4.631),0xffd39d,14.71,7.3,false)
  return {stag,block}
}
