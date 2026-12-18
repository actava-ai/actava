import {PI,TAU,sin,cos,random,tint} from '../math.js'
import {M} from './builder.js'
import {gable} from './citadel.js'
import {bottle} from './wares.js'
import {cask,crate,lantern,band,oak,pitch,walnut,gold} from './furnishings.js'

// North side of Dawnmarket. The local +Z axis looks out over the square.
import {inn} from '../game/inn.js'
const umber=0x725445,chestnut=0xa47650,pale=0xe2cfaf,ash=0x948779,soot=0x3c3333,brick=0xb89579,blue=0x23494a
const signs=[-1,1]
function windowFrame(g,x,y,z,w,h,inner=false){
  g.panel(x,y,z,w+.104,h+.144,M.flat,soot)
  const variant=Math.abs(Math.round(3117*x+1711*y+119*z))
  if(inner)g.panel(x,y,z+.024,w,h,M.trellis,0xfedca6)
  else g.panel(x,y,z+.024,w,h,M.casement,((variant&65535)<<8)|255)
  for(const s of signs){
    g.block(x+s*(w+.139)*.5,y,z+.062,.143,h+.124,.175,M.timber,umber,{vertical:true})
    g.block(x,y+s*(h+.124)*.5,z+.055,w+.417,.133,.218,M.timber,chestnut)
  }
  if(!g.detail)return
  g.block(x,y,z+.091,.061,h,.086,M.timber,walnut,{vertical:true})
  g.block(x,y+h*.167,z+.099,w,.05,.096,M.timber,walnut)
  if(!inner)for(const s of signs){
    g.block(x+s*.879*w,y,z+.038,w*.435,h,.071,M.planks,blue,{vertical:true,scale:1.39})
    for(const k of signs)g.block(x+s*.879*w,y+k*.34*h,z+.118,w*.465,.096,.064,M.timber,blue)
  }
}
function antlers(g,y,z,scale){
  const p=(x,v,w)=>[x*scale,y+scale*v,z+w*scale]
  const gold=0xffce78
  g.ellipsoid(...p(0,-.154,.096),.183*scale,.267*scale,.157*scale,M.gilt,gold,9,6)
  g.rod(p(0,-.171,.12),p(0,-.326,.39),.142*scale,M.gilt,gold,8,.078*scale)
  g.ellipsoid(...p(0,-.305,.388),.079*scale,.052*scale,.061*scale,M.dark,soot,7,4)
  for(const s of signs){
    g.ellipsoid(...p(s*.13,-.096,.221),.032*scale,.031*scale,.026*scale,M.glass,0x25180d,7,4)
    g.rod(p(s*.093,-.05,.0),p(s*.419,.092,.049),.096*scale,M.gilt,gold,7,.013*scale)
    let last=p(s*.113,.01,.084)
    for(let k=0;k<7;k++){
      const a=(k/6)*1.771-.301
      const pt=p(s*(.226+.497*sin(a)),.143+.582*(1.-cos(a))+.041*k,.158*cos(a))
      g.rod(last,pt,(.053-k*.005)*scale,M.gilt,gold,6,(.048-k*.005)*scale)
      if(k>1&&k<6)g.rod(pt,p(s*(.112+.49*sin(a)),.33+.562*(1.-cos(a))+.059*k,.153+.086*sin(k)),.028*scale,M.gilt,gold,5,.005*scale)
      last=pt
    }
  }
}
function frontage(g){
  // Sawn beams join the projecting upper storeys.
  for(const side of signs){
    g.at(0,0,0,side===1?0:PI,()=>{
      const z=5.19
      for(const x of [-5.29,-3.97,-2.64,-1.33,0,1.33,2.64,3.97,5.29]){
        g.block(x,6.962,z,.183,5.94,.217,M.timber,umber,{vertical:true})
        g.block(x,3.925,z-.137,.214,.241,.891,M.timber,oak)
        g.beam([x,3.17,z-.486],[x,3.896,z+.061],.157,.154,M.timber,chestnut)
      }
      for(const y of [4.16,6.87,9.81]){
        g.block(0,y,z,10.93,.264,.224,M.timber,umber)
        if(g.detail)g.block(0,y+.167,z+.072,10.98,.082,.145,M.timber,chestnut)
      }
      for(const y of [5.531,8.39]){
        for(const x of [-3.99,-1.33,1.33,3.99]){
          windowFrame(g,x,y,z+.128,.986,1.24)
          if(g.detail)for(const k of signs)g.beam([x,y-.821,z+.086],[x+k*1.254,y-1.208,z+.086],.117,.11,M.timber,walnut)
        }
      }
      for(const s of signs){
        g.beam([0,14.313,z],[s*5.391,9.751,z],.212,.226,M.timber,umber)
        g.beam([s*.117,10.019,z],[s*2.421,12.14,z],.193,.212,M.timber,umber)
        g.block(s*1.58,11.389,z,.192,3.131,.242,M.timber,umber,{vertical:true})
        g.block(s*3.366,10.64,z,.184,1.62,.243,M.timber,umber,{vertical:true})
      }
      g.block(0,12.09,z,.263,4.322,.244,M.timber,umber,{vertical:true})
      windowFrame(g,0,11.363,z+.155,1.46,1.757)
      if(side>0){
        g.block(0,6.843,z+.525,9.615,.208,1.331,M.planks,walnut)
        for(let i=-12;i<=12;i++){
          const x=9.427*i/24
          g.block(x,7.366,z+1.129,.096,.997,.132,M.timber,chestnut,{vertical:true})
          if(i%4===0)g.beam([x,5.991,z],[x,6.772,z+1.013],.132,.116,M.timber,walnut)
        }
        g.block(0,7.893,z+1.13,9.688,.14,.186,M.timber,chestnut)
        for(const s of signs){
          g.block(s*4.744,7.893,z+.507,.16,.14,1.207,M.timber,chestnut)
          g.hanging(s*3.135,7.93,z+1.226,1.422,1.933,M.flag,0xf6c889,.53,s)
        }
      }
    })
    g.at(0,0,0,side*PI/2,()=>{
      const z=5.462
      for(const y of [4.16,6.87,9.81])g.block(0,y,z,10.65,.277,.216,M.timber,umber)
      for(const x of [-5.074,-2.537,0,2.537,5.074])g.block(x,6.966,z,.215,5.952,.232,M.timber,umber,{vertical:true})
      for(const y of [5.531,8.39])for(const x of [-3.805,-1.269,1.269,3.805])windowFrame(g,x,y,z+.14,.916,1.267)
    })
  }
}
function innShell(g){
  g.block(0,6.998,0,10.88,5.92,10.366,M.plaster,0xe5b774)
  gable(g,10.88,0,9.912,10.366,4.465,0x9cabad,M.plaster,0xe9c080,.627)
  frontage(g)
  // Separate floor, ceiling and walls leave the room fully accessible.
  g.block(0,1.684,-4.67,10.46,4.817,.464,M.stone,pale,{foot:.46})
  g.block(0,4.036,0,10.46,.162,9.8,M.planks,oak)
  g.block(0,-.074,0,10.15,.194,9.61,M.planks,0x937156,{scale:3.33})
  for(const s of signs){
    g.block(s*5.,1.684,0,.461,4.817,9.8,M.stone,pale,{foot:.46})
    g.block(s*3.254,1.684,4.67,3.955,4.817,.461,M.stone,pale,{foot:.46})
    g.block(s*3.323,.214,4.907,3.789,.457,.214,M.limestone,ash)
    windowFrame(g,s*3.391,1.916,4.913,1.171,1.468)
    g.at(0,0,0,PI,()=>windowFrame(g,s*3.391,1.916,-4.432,1.171,1.468,true))
    for(const j of signs){
      const x=5.022*s,z=4.731*j
      for(let k=0;k<8;k++)g.block(x,.237+.514*k,z,k%2?.635:.791,.488,k%2?.747:.479,M.limestone,tint(brick,.98+.12*sin(k*2)))
    }
    g.block(s*1.397,1.126,4.67,.314,2.266,.746,M.cut,brick)
    g.block(s*1.397,1.992,4.67,.394,.183,.89,M.limestone,pale)
    g.block(s*1.397,.21,4.67,.477,.425,.89,M.limestone,pale)
    g.at(s*1.244,.031,4.462,s*(PI*.5+.126),()=>{
      g.block(s*.592,1.102,0,1.17,2.217,.101,M.planks,chestnut,{vertical:true,scale:1.9})
      for(const k of [-1,1])for(const y of [.209,1.92]){
        g.block(s*.593,y,.067*k,1.169,.116,.05,M.dark,band)
        for(const x of [.14,.52,1.037])g.ellipsoid(s*x,y,.087*k,.033,.033,.021,M.iron,ash,5,3)
      }
      g.arch(s*.99,1.05,s*.101,.074,.094,.017,.027,M.gilt,gold,10,0,TAU,0)
    })
    lantern(g,s*1.863,2.153,5.295,.889)
    g.beam([s*1.863,2.538,4.917],[s*1.863,2.538,5.377],.081,.099,M.dark,soot)
  }
  g.block(0,3.613,4.669,2.633,.974,.462,M.stone,pale)
  // Infill the spandrels so the arch casts a continuous shadow.
  for(let i=0;i<18;i++){
    const a=i*PI/18,b=(i+1)*PI/18
    const L=1.303*cos(b),R=1.303*cos(a),bottom=2.033+.973*Math.min(sin(a),sin(b))
    g.block((L+R)/2,(3.19+bottom)*.5,4.673,R-L+.004,3.19-bottom,.465,M.stone,pale)
  }
  g.arch(0,2.053,4.676,1.226,.945,.31,.727,M.limestone,brick,17,0,PI,.012)
  g.arch(0,2.053,4.721,1.189,.893,.062,.766,M.timber,walnut,17,0,PI,0)
  g.block(0,.01,4.68,2.519,.051,.937,M.cut,pale)
  g.block(0,3.635,5.228,4.27,.624,.22,M.planks,0x633e29)
  for(const y of [3.34,3.93])g.block(0,y,5.355,4.36,.051,.109,M.gilt,gold)
  antlers(g,3.64,5.417,.801)
  g.block(4.43,8.232,-.296,1.226,8.522,1.405,M.stone,pale)
  for(const y of [12.471,12.719])g.block(4.43,y,-.296,1.352,.199,1.529,M.cut,brick)
  for(const j of signs)g.drum(4.43,13.102,-.296+j*.352,.238,.586,M.limestone,brick,9,.2)
}

const beers=[0x4c6743,0x723324,0x375456,0x744834,0x36513a]
function tankard(g,x,y,z,a=0){
  g.at(x,y,z,a,()=>{
    const n=g.detail?10:6
    g.drum(0,.087,0,.077,.174,M.planks,0xd1a570,n,.071,{scale:.39,smooth:false})
    g.drum(0,.175,0,.064,.003,M.enamel,0xa16623,n)
    if(!g.detail)return
    for(const h of [.018,.147,.172])g.drum(0,h,0,.078-h*.028,.011,M.iron,0x997f67,n)
    g.arch(.069,.089,0,.045,.054,.014,.023,M.dark,band,9,-PI*.5,PI*.5,0)
  })
}
export function candle(g,x,y,z,h=.185){
  g.drum(x,y+.017,z,.082,.032,M.gilt,0xbc8a44,9,.096)
  g.drum(x,y+h*.5,z,.036,h,M.linen,0xffdb8f,8)
  if(g.detail)g.drum(x+.027,y+h*.615,z-.018,.012,h*.668,M.flat,0xffe9bc,5)
  g.drum(x,y+h+.033,z,.019,.07,M.fire,0xffb339,6,.002)
  g.ellipsoid(x,y+h+.021,z,.021,.029,.021,M.fire,0xffef89,6,3)
}
function platter(g,x,y,z){
  g.lathe(x,y,z,[[0,.132],[.035,.21],[.044,.21],[.044,.184],[.021,.136]],M.timber,oak,12,{caps:false})
  g.ellipsoid(x,y+.089,z,.153,.109,.121,M.plaster,0xd79143,11,6)
  if(g.detail)for(const k of [-1,0,1]){
    const dx=.056*k
    g.rod([x+dx-.029,y+.193-Math.abs(k)*.015,z-.048],[x+dx+.017,y+.193-Math.abs(k)*.015,z+.05],.008,M.lime,0xf8bd78,5)
  }
}
function kegRack(g){
  const wood=0x986644
  const base=1.041
  g.block(0,.52,-2.721,5.682,1,.689,M.planks,wood,{vertical:true,foot:.29,scale:2.35})
  g.block(0,base,-2.721,5.922,.121,.883,M.timber,oak)
  for(const y of [.164,.888])g.block(0,y,-2.358,5.694,.106,.096,M.timber,chestnut)
  for(let j=-4;j<=4;j++){
    const x=j*.68
    g.block(x,.552,-2.331,.071,.827,.099,M.timber,chestnut)
    if(g.detail)g.drum(x,.832,-2.27,.019,.055,M.gilt,gold,5)
  }
  // Uprights and the fitted bottle shelves.
  const r=random(9531)
  const backs=[-2.62,-.944,.944,2.62]
  for(const x of backs)g.block(x,1.592,-4.17,.129,3.156,.42,M.timber,chestnut,{vertical:true})
  for(const y of [.949,1.463,1.99,2.539,3.058]){
    g.block(0,y,-4.17,5.348,.081,.451,M.timber,oak)
    if(!g.detail)continue
    for(let i=0;i<23;i++){
      const x=(i-11)*.223
      if(backs.some(p=>Math.abs(x-p)<.173)||r.chance(.19))continue
      const z=r(-4.24,-4.062)
      if(r.chance(.16))tankard(g,x,y+.041,z,r(0,PI))
      else bottle(g,x,y+.043,z,r(.636,1.43),r.pick(beers),r.chance(.24))
    }
  }
  for(const s of signs){
    for(const y of [0,.926]){
      cask(g,s*4.184,y+.027,-3.767,.387,.93)
      if(!y)cask(g,s*3.449,y+.027,-3.832,.34,.884)
    }
    candle(g,s*2.611,1.102,-2.554,.23)
    candle(g,s*2.471,1.102,-2.76,.143)
    for(let i=0;i<4;i++){
      const x=s*(2.23-i*.423)
      if(i%2)tankard(g,x,1.102,-2.52,r(-2,1))
      else bottle(g,x,1.102,-2.85,i===2?.877:1.339,r.pick(beers),true)
    }
    g.hanging(s*3.629,3.517,-4.317,1.212,1.761,M.flag,0xffe9c8,.002,s)
    g.block(s*3.629,3.531,-4.317,1.456,.057,.064,M.gilt,gold)
  }
  g.block(0,1.125,-2.552,.73,.044,.411,M.planks,0x896747)
  if(g.detail){
    g.block(0,1.16,-2.552,.694,.037,.372,M.linen,0xffe5a3)
    for(let j=0;j<8;j++)for(const k of signs)g.block(k*.169,1.18,-2.67+j*.034,.24+.026*sin(j*4),.004,.009,M.flat,walnut)
  }
  g.hanging(-1.823,1.119,-2.277,.965,.901,M.rug,0xe68f72,0.,3)
}
function hearth(g){
  g.block(0,.14,.327,2.741,.258,1.62,M.limestone,ash)
  g.block(0,.972,-.283,2.28,1.662,.173,M.stone,soot)
  for(const s of signs){
    g.block(1.119*s,.782,.157,.367,1.336,1.124,M.stone,brick)
    g.block(1.119*s,1.303,.15,.432,.163,1.161,M.lime,ash)
  }
  g.arch(0,1.347,.177,.932,.371,.314,1.162,M.limestone,ash,13,0,PI,.018)
  g.block(0,2.799,.041,2.471,2.258,.949,M.stone,0xb3997d)
  g.block(0,2.087,.215,2.973,.203,1.235,M.timber,oak)
  for(const s of signs){
    candle(g,s*1.139,2.19,.603,.197)
    bottle(g,s*.853,2.19,.538,1.07,beers[s+1])
  }
  g.block(0,2.811,.571,1.134,1.164,.192,M.planks,walnut,{vertical:true})
  antlers(g,2.881,.709,1.097)
  const ember=random(371)
  g.block(0,.273,.317,1.612,.061,.887,M.rock,0x473b33)
  if(g.detail)for(let j=0;j<113;j++){
    const x=ember(-.788,.788),z=ember(-.11,.78),r=ember(.033,.112)
    const warm=ember.chance(.428)&&Math.abs(x)<.65
    g.ellipsoid(x,.3+r*.196,z,r,r*ember(.486,.964),r*.782,warm?M.fire:M.rock,warm?ember.pick([0xb6380b,0x9d2307,0x591a12,0xe55215]):0x554943,5,3)
  }
  for(let i=0;i<6;i++){
    const z=.088+i*.09,y=.365+i*.033
    g.rod([-.749,y,.619-z],[.697,y+.041,z],.072,M.bark,i%2?0x542b1a:0x45321e,7)
    if(g.detail)for(let j=0;j<9;j++){
      const u=ember(.08,.93),x=-.749+1.446*u
      const v=(.619-z)*(1.-u)+z*u
      g.rod([x,y+.041*u+.053,v+.045],[x+ember(.031,.127),y+.049*u+.048,v+.062],.007,M.fire,0xf27124,4,.002)
    }
  }
  g.rod([0,1.821,.356],[0,1.184,.356],.017,M.iron,band,7)
  g.arch(0,1.068,.356,.222,.186,.022,.025,M.iron,band,10,0,PI,0)
  g.lathe(0,.724,.356,[[0,.159],[.106,.249],[.239,.247],[.325,.206],[.34,.236],[.365,.231]],M.dark,0x524236,12)
}
function plankTable(g){
  for(const s of signs){
    g.block(0,.823,s*.22,2.113,.132,.432,M.timber,oak)
    g.block(s*.827,.433,0,.096,.821,.647,M.planks,walnut,{vertical:true,scale:1.478,foot:.45})
    g.block(s*.827,.117,0,.207,.17,.766,M.timber,oak)
    g.block(0,.484,s*.847,2.018,.089,.372,M.timber,chestnut)
    for(const j of signs)g.block(j*.792,.245,s*.847,.087,.487,.314,M.timber,walnut)
  }
  g.block(0,.325,0,1.955,.128,.149,M.timber,oak)
  platter(g,-.413,.891,-.035)
  bottle(g,.411,.891,-.159,1.326,0x557453)
  candle(g,.113,.891,.024,.132)
  if(!g.detail)return
  for(const s of signs){
    g.lathe(s*.267,.892,s*.256,[[0,.089],[.089,.122],[.09,.116],[.037,.099]],M.lime,0xba7049,9)
    g.drum(s*.267,.955,s*.256,.102,.009,M.enamel,0xa55526,9)
  }
}

function rafters(g){
  for(const z of [-4.23,-2.3,.0,2.11,4.28]){
    g.block(0,3.747,z,9.803,.412,.291,M.timber,0xa88252)
    for(const s of signs){
      g.block(s*4.689,1.923,z,.198,3.831,.276,M.timber,chestnut,{vertical:true})
      g.beam([4.691*s,2.311,z],[s*3.24,3.692,z],.171,.219,M.timber,chestnut)
    }
  }
  for(let i=-5;i<=5;i++)g.block(i*.813,3.869,0,.149,.203,9.811,M.timber,chestnut)
  g.at(-4.741,0,0,PI/2,()=>{
    for(const z of [-1.164,1.077,3.191])windowFrame(g,z,1.957,0,1.248,1.441,true)
  })
  g.at(4.758,0,0,-PI/2,()=>{
    for(const z of [2.851,-2.84])g.hanging(z,3.372,.061,1.31,1.895,M.flag,0xffedcc,.04,6)
  })
  g.drum(0,2.857,0,.917,.101,M.dark,0xa6885e,24,.927,{caps:false})
  for(let j=0;j<10;j++){
    const a=j*TAU/10,x=.908*sin(a),z=.908*cos(a)
    if(j%2===0)g.rod([x,2.88,z],[0,3.817,0],.016,M.dark,0x725947,6)
    candle(g,x,2.899,z,.148+.063*sin(j*32))
    g.rod([x,2.916,z],[x,2.677,z],.041,M.gilt,gold,6,.013)
  }
}
const tables=[[-3.375,2.325],[3.171,2.31],[-3.41,-.463]]
export function tavern(w){
  const l=w.local(inn.x,inn.y,inn.z,0)
  l.put(w.kit('The Gilded Stag',innShell,{cut:true,lod:49}),0,0,0)
  l.put(w.kit('Tavern hall',g=>{
    rafters(g)
    kegRack(g)
    g.at(4.386,0,-.296,-PI/2,()=>hearth(g))
    crate(g,4.22,.029,-2.414)
    cask(g,-4.212,.024,-2.544)
  },{lod:19,range:43,cut:true,shadow:1}),0,0,0)
  const cup=w.kit('Pewter and oak',g=>tankard(g,0,0,0),{lod:14,range:28,shadow:0})
  const table=w.kit('Tavern boards',plankTable,{lod:12,range:31,shadow:0})
  for(const [x,z] of tables){
    l.put(table,x,0,z)
    l.rect(x,0,z,2.116,.916,.791,0,'table')
    for(const s of signs)l.rect(x,0,z+s*.847,2.044,.536,.407,0,'bench')
    w.furnish.light(l.pt(x+.113,1.078,z+.024),.51,1.947)
  }
  for(const s of signs){
    l.rect(s*5.,-2,0,.521,6,9.811)
    l.rect(s*3.254,-2,4.669,4.082,6,.627)
    l.rect(s*1.231,0,3.866,.182,2.293,1.281,0,'door')
    l.rect(s*3.954,0,-3.794,1.579,1.862,1.033,0,'barrel')
    l.rect(s*4.214,0,-2.441,.812,.954,.886,0,'barrel')
    w.furnish.light(l.pt(s*1.863,2.167,5.296),5.431,5.12)
    w.furnish.light(l.pt(s*2.438,1.565,-2.508),2.06,3.169)
  }
  l.rect(0,-2,-4.67,10.481,6,.478)
  l.rect(0,2.648,4.67,2.445,1.37,.591,0,'lintel')
  l.rect(0,3.49,0,10.904,10.928,10.39,0,'loft')
  l.rect(0,0,-2.721,5.97,1.119,.889,0,'bar')
  l.rect(0,0,-4.17,5.35,3.325,.443,0,'bottles')
  l.rect(4.069,0,-.296,1.511,3.652,2.792,0,'hearth')
  l.put(w.furnish.shapes.cloth,0,.033,.988,0,0xf4c8ae,1.541,1,1.511)
  const point=l.pt(4.064,.543,-.296)
  w.fires.push({p:point,size:.802,covered:true})
  w.furnish.light(l.pt(3.486,.986,-.296),14.761,6.173)
  w.furnish.light(l.pt(.02,2.782,.053),7.121,5.668)
  w.stage.light(...l.pt(0,2.322,-3.346),0xffba73,4.321,4.072,false)
  w.smoke.push(l.pt(4.43,13.237,-.296))
  w.inn={...inn,tables,cup,host:{x:inn.x+.672,z:inn.z-3.493},counter:{x:inn.x,z:inn.z-1.633}}
}
