import {PI,TAU,sin,cos,tint} from '../math.js'
import {M} from './builder.js'
import {tread,shoulders} from './steps.js'
import {pennant,lancet,banner,crenels} from './masonry.js'
import {lantern} from './furnishings.js'

const pale=0xfff0d3,ash=0xc9bfae,white=0xfff1de,gilt=0xf3bb59,rust=0x7d6352,iron=0x514948
const crown=28.5
function stairs(g,grade){
  for(const [x0,x1] of shoulders){
    const mid=(x0+x1)/2,w=x1-x0
    const side=Math.sign(mid-1)
    if(g.detail){
      for(let i=0;i<144;i++){
        const z=-30.75-(i+.5)*tread,y=grade(z-tread/2)+.019
        g.block(mid,y-.13,z,w,.26,tread-.001,M.lime,tint(ash,1.+.054*sin(i*2.477)),{bottom:false,foot:.683})
        g.block(mid,y-.023,z+tread*.418,w+.016,.062,.079,M.cut,pale)
      }
    }
    const n=g.detail?30:13
    const kerb=1+side*2.846
    for(let k=0;k<n;k++){
      const a=-30.75-k*45/n,b=-30.75-(k+1)*45/n
      g.beam([kerb,grade(a),a],[kerb,grade(b),b],.369,.168,M.cut,pale)
      if(!g.detail)g.beam([mid,grade(a),a],[mid,grade(b),b],.236,w,M.lime,ash)
    }
    if(g.detail)for(let i=0;i<=15;i++){
      const z=-30.75-3*i
      g.block(kerb,grade(z)+.193,z,.154,.036,.101,M.gilt,gilt)
    }
  }
}

// Retaining wall with a continuous mortar bond. The two parapets follow
// the actual terrain samples, even through the easing arcs at both ends.
function retaining(g,grade,x,w,end){
  const dx=w/2
  const start=-30
  const N=Math.round((-end+start)/.75)
  for(let i=0;i<N;i++){
    const a=start-i*.75,b=a-.75
    const ya=grade(a)+.867,yb=grade(b)+.867
    for(const sign of [-1,1]){
      const X=x+sign*dx
      const side=(z,y)=>[X,y,z]
      let faces=[side(a,5.87),side(b,5.87),side(b,yb),side(a,ya)]
      if(sign<0)faces.reverse()
      g.face(faces,M.stone,ash,{uv:faces.map(([,h,z])=>[-z/4.6,h/4.6]),ao:faces.map(([,h])=>h<7?.56:1)})
    }
    if(!i||i===N-1){
      const u=!i?a:b,h=!i?ya:yb
      g.block(x,(h+5.87)/2,u,w,h-5.87,.08,M.lime,pale,{foot:.51})
    }
    g.beam([x,ya,a],[x,yb,b],.242,w+.15,M.lime,pale)
    if(g.detail)g.beam([x,ya-.176,a],[x,yb-.176,b],.126,w+.076,M.cut,ash)
  }
  const n=Math.floor(N/7)
  for(let i=0;i<=n;i++){
    const z=start-i*5.25
    const h=grade(z)
    g.block(x,h+.723,z,w+.128,1.345,.826,M.stone,white,{foot:.68})
    g.block(x,h+1.39,z,w+.21,.234,.957,M.lime,pale)
    g.block(x,h+1.51,z,w+.096,.108,.819,M.cut,ash)
    if(g.detail){
      for(const s of [-1,1])g.at(x+s*(w*.5+.077),h,z,s*PI/2,()=>{
        g.arch(0,1.116,.017,.111,.114,.041,.061,M.gilt,gilt,10,0,TAU,0)
        g.ellipsoid(0,1.118,.027,.063,.064,.041,M.dark,rust,7,4)
      })
    }
  }
}

function blindArcade(g,w,spring,rise,k){
  const n=g.detail?19:9
  const half=w*.5-.38,rim=.385
  g.arch(0,spring,.314,half,rise,rim,.818,M.lime,pale,n,0,PI,.0091)
  if(g.detail){
    g.arch(0,spring,.552,half-.073,rise-.076,.096,.456,M.cut,ash,n,0,PI,0)
    g.arch(0,spring,.592,half+rim-.048,rise+rim-.048,.096,.453,M.cut,white,n,0,PI,0)
    g.block(0,spring+rise+.146,.73,.31,.62,.274,M.lime,white)
  }
  for(const sign of [-1,1]){
    const x=sign*(w*.5-.185)
    g.block(x,(spring-.39)*.5,.336,.37,spring+.39,.833,M.lime,ash,{foot:.47})
    g.block(x,.385,.44,.533,.921,.991,M.stone,pale)
    g.block(x,.826,.42,.58,.139,1.063,M.lime,white)
    g.block(x,spring,.41,.493,.271,1.053,M.cut,white)
    if(g.detail&&spring>1.7){
      const xx=x-sign*.177
      g.drum(xx,(spring+.841)*.5,.756,.116,spring-.811,M.lime,white,9)
      for(const y of [spring-.262,1.048])g.drum(xx,y,.756,.164,.148,M.cut,pale,8)
    }
  }
  if(!g.detail)return
  if(k%3===0)lancet(g,0,1.81,.086,1.38,2.73,1)
  else if(k%3===1){
    for(const s of [-1,1])lancet(g,s*.72,1.844,.077,.786,2.33,0)
  }else{
    const d=2.22
    g.block(0,1.602,.064,d,3.317,.162,M.planks,0x644937,{vertical:true})
    g.block(0,1.609,.153,.044,3.236,.111,M.dark,iron)
    for(const sign of [-1,1]){
      g.block(sign*(d*.5+.118),1.652,.129,.267,3.506,.321,M.lime,ash)
      g.arch(sign*.152,1.331,.254,.084,.084,.027,.051,M.gilt,gilt,11,0,TAU,0)
    }
    g.block(0,3.353,.181,d+.731,.342,.497,M.cut,pale)
    for(const h of [.379,1.891,2.842]){
      for(const sign of [-1,1]){
        g.block(.723*sign,h,.18,.79,.142,.043,M.dark,iron)
        for(let i=0;i<4;i++)g.ellipsoid(sign*(.378+.174*i),h,.211,.029,.032,.018,M.gilt,rust,6,3)
      }
    }
  }
  if(k%3!==2)g.block(0,.663,.094,w-.621,1.52,.232,M.stone,ash,{foot:.474})
}

function arcade(g,grade) {
  const bay=5.25
  for(let i=0;i<7;i++){
    const z=-48.375-i*bay
    const clear=grade(z+bay/2)-7
    const r=Math.min(3.472,clear*.44)
    const h=clear-r-.64
    g.at(-5.084,7,z,-PI/2,()=>{
      blindArcade(g,bay,h,r,i)
      if(h>7){
        g.block(0,5.13,.142,4.461,.262,.413,M.lime,pale)
        if(i%2===0)banner(g,0,h+1.431,.643,1.79,Math.min(5.91,h-4.28),i)
        else if(g.detail){
          lancet(g,0,h-1.077,.071,1.091,2.69,2)
          for(const side of [-1,1])lancet(g,side*1.289,h-1.076,.071,.621,1.86,2)
        }
      }
      if(g.detail&&i%2===1){
        g.panel(-1.14,h+r-.487,.837,2.773,3.644,M.ivy,0x92a553,{wind:[.13,.13,0,0]})
        g.panel(-1.553,h+r-2.871,.839,1.833,3.29,M.ivy,0x81974c,{wind:[.093,.093,0,0]})
      }
    })
  }
}

function landing(g){
  const end=15.876,x=3.063,z=-85.103
  g.block(x,-10.694,z,end,22.34,1.977,M.stone,ash,{bottom:false,foot:.54})
  for(const [h,d,t] of [[.302,2.12,.28],[.531,1.992,.194],[.98,1.091,.16]]){
    g.block(x,h,z+.116,end,t,d,M.lime,pale)
  }
  const count=g.detail?32:16
  for(let i=0;i<count;i++){
    const u=x+end*((i+.5)/count-.5)
    g.lathe(u,.504,z+.138,[[0,.196],[.191,.106],[.267,.134],[.427,.173]],M.lime,
      pale,g.detail?7:5,{caps:false})
  }
  for(let i=0;i<4;i++){
    const u=x-7.138+i*4.706
    g.block(u,.734,z+.083,.769,1.454,1.563,M.lime,pale)
    g.block(u,1.401,z+.083,.91,.178,1.76,M.cut,white)
    g.block(u,-9.76,z-.949,.956,21.32,.685,M.stone,pale,{foot:.462})
    if(i===0||i===3)pennant(g,u,1.414,z,4.133,3.102)
    else g.lathe(u,1.437,z,[[0,.304],[.146,.291],[.263,.126],[.396,.262],[.719,.044]],M.gilt,gilt,8)
    if(g.detail&&i){
      g.at(u-2.353,-21.5,z-.993,PI,()=>{
        blindArcade(g,4.706,10.733,4.34,i)
        banner(g,0,19.841,.404,1.599,4.021,i)
      })
    }
  }
}

function screen(g){
  const radius=3.318,spring=3.588,height=7.693,depth=2.862
  // Two archivolts with a real open soffit, viewed from either side.
  const edge=(a,z)=>[radius*cos(a),spring+radius*sin(a),z]
  const n=g.detail?23:11
  for(let i=0;i<n;i++){
    const a=PI*i/n,b=PI*(i+1)/n
    const u=depth*.5
    g.face([edge(a,u),edge(b,u),edge(b,-u),edge(a,-u)],M.lime,ash,{ao:.668})
    for(const sign of [-1,1]){
      const p=edge(a,sign*u),q=edge(b,sign*u)
      const v=[p,[p[0],height,p[2]],[q[0],height,q[2]],q]
      if(sign<0)v.reverse()
      g.face(v,M.stone,pale,{uv:v.map(([x,y])=>[x/4.6,y/4.6])})
    }
  }
  for(const i of [-1,1]){
    g.block(i*(radius+1.36),height/2-.23,0,2.728,height+.46,depth,M.stone,pale,{foot:.526})
    const x=i*5.002
    g.block(x,height/2-.173,0,1.719,height+.548,depth+1.036,M.lime,ash)
    g.block(x,.511,0,2.113,1.276,depth+1.3,M.lime,pale)
    g.block(x,1.136,0,2.244,.224,depth+1.5,M.cut,white)
    g.block(x,spring,0,2.061,.334,depth+1.439,M.cut,white)
    g.block(x,height+.135,0,2.038,.58,depth+1.419,M.cut,pale)
    g.lathe(x,height+.348,0,[[0,.73],[.2,.831],[.412,.656],[.461,.598],[2.727,.067]],M.tile,0x798793,8,{smooth:false})
    g.lathe(x,height+2.91,0,[[0,.087],[.116,.156],[.357,.136],[.842,.011]],M.gilt,gilt,8)
    for(const j of [-1,1])g.at(0,0,j*depth*.5,j===1?0:PI,()=>{
      banner(g,x,height-.512,.879,1.397,3.021,i*j)
      g.drum(i*(radius+.276),spring*.5,.01,.303,spring,M.lime,pale,12)
      g.block(i*(radius+.277),spring,.096,.947,.339,.963,M.cut,white)
      if(g.detail){
        for(const h of [.227,.418,3.193]){
          g.drum(i*(radius+.276),h,0,.361,.124,M.cut,pale,9)
        }
        g.block(x,2.997,.684,.241,.312,.291,M.dark,iron)
        g.rod([x,3.046,.633],[x,3.046,1.242],.044,M.dark,rust,6)
        g.rod([x,2.706,.616],[x,3.046,1.157],.033,M.dark,iron,6)
        lantern(g,x,2.486,1.161,1.328)
      }
    })
  }
  for(const sign of [-1,1]){
    const z=sign*depth*.5
    g.arch(0,spring,z,radius,radius,.526,.772,M.lime,pale,n)
    if(g.detail){
      g.arch(0,spring,z,radius-.089,radius-.089,.115,.915,M.cut,white,n,0,PI,0)
      g.arch(0,spring,z,radius+.51,radius+.51,.116,.954,M.cut,white,n,0,PI,0)
      for(let i=-7;i<=7;i++){
        const a=PI*.5+i*.171
        g.ellipsoid((radius+.267)*cos(a),spring+(radius+.267)*sin(a),z+sign*.37,.067,.067,.091,M.gilt,gilt,9,6)
      }
      g.at(0,0,z+sign*.611,sign===1?0:PI,()=>{
        g.block(0,7.45,0,1.27,1.472,.414,M.dark,0x3b4547)
        g.panel(0,7.45,.221,1.164,1.327,M.trim,0xffffff)
        for(const i of [-1,1])g.block(i*.63,7.45,.213,.046,1.46,.044,M.gilt,gilt)
      })
    }
    crenels(g,0,height+.49,z,8.44,.716,5,pale,.826)
  }
  g.block(0,height+.174,0,11.41,.556,depth+.646,M.lime,pale)
  g.block(0,height+.473,0,11.13,.111,depth+.886,M.cut,white)
  pennant(g,0,height+.509,0,4.454,3.683)
}

export function ascent(w){
  const grade=z=>w.land.raw(1,z)
  const {collision:c,furnish:f}=w
  const path=w.kit('Palace steps',g=>stairs(g,grade),{lod:59,range:224})
  w.put(path,0,0,0)
  for(const [name,x,width,end] of [['West',-4.107,1.96,-85.5],['East',5.871,1.531,-72]]){
    w.put(w.kit(name+' retaining wall',g=>retaining(g,grade,x,width,end),{lod:94}),0,0,0)
    for(let i=0;i<(-end-30)/.75;i+=2){
      const z=-30.75-.75*i
      c.rect(x,z,width+.178,1.516,0,5.79,grade(Math.max(end,z-.75))-4.55,'ramp')
    }
    const sign=x<0?-1:1
    for(let i=0;i<=8;i++){
      const z=-30-i*5.25
      if(i%2===0){
        const y=grade(z)+1.522
        if(!i||i===8)f.put('brazier',x,z,0,.982,y,0xffffff,false)
        else f.put('standard',x,z,sign>0?PI:0,.742,y,0xffffff,false)
      }else f.put('vase',x,z,i,1.051,grade(z)+1.543,0xffffff,false)
    }
  }
  w.put(w.kit('West arcade',g=>arcade(g,grade),{cut:true,lod:86,range:208}),0,0,0)
  c.rect(-5.496,-64.047,1.108,37.419,0,6.51,19.6,'arcade')
  w.put(w.kit('Overlook',landing,{cut:true,lod:84}),0,crown,0)
  c.rect(3.061,-85.101,15.883,2.152,0,6.472,23.327,'overlook')
  const l=w.local(8.53,crown,-78.436,-PI/2)
  l.put(w.kit('The antler gate',screen,{cut:true,lod:88}),0,0,0)
  for(const s of [-1,1]){
    l.rect(s*4.734,-1.14,0,3.003,10.307,4.161)
    for(const q of [-1,1])f.light(l.pt(s*5.002,2.486,q*2.68),7.56,5.743)
  }
  l.arch(0,3.588,0,6.493,3.22,5.22,3.744)
  // A coped curtain joins the last eastern post to the gate house.
  const returnWall=w.kit('Return curtain',g=>{
    g.block(0,.764,0,4.686,2.078,1.403,M.stone,ash)
    g.block(0,1.85,0,4.911,.267,1.688,M.lime,pale)
    crenels(g,0,1.91,.016,4.61,.836,2)
  })
  w.put(returnWall,7.741,crown,-72.241)
  c.rect(7.741,-72.241,4.97,1.76,0,crown-2,4.963)
}
