import {overhear} from './overheard.js'
import {remember,STARTLED,runsErrand,exchangeNews,WAITING,CARRIED} from './society.js'
import {PI,TAU,sin,cos,atan2,lerp,turn,wrap,smooth,clamp,random,dist,facing,damp} from '../math.js'
import {addresses,atThreshold,changeShift,resting} from './routine.js'
import {artisan,ringForge} from './smith.js'
import {guests} from './inn.js'
import {actor,move,separate,groundFeet,locomotion,walkable} from './motor.js'

const company=['Ysra','Watch','Mara','Aldren','Davia','Trader','Weaver','Maiden','Laundress','Scholar','Pilgrim','Porter','Hunter','Fowler','Courier','Miller','Hearth']
export const people=[...company,'Wolf','Knife','Orren','Merrin','Lio','Butcher','Farrier','Elowen']
const citizens=company.slice(5)
const shopStaff=['Mara','Aldren','Davia','Trader','Fowler','Miller','Weaver','Butcher','Maiden','Hunter','Hearth','Laundress']
const tints=[0xfff6dd,0xe2dec4,0xecf3ff,0xe7e5be,0xd4c4b8,0xe0bbb4,0xccd6db,0xecdfdf,0xffffff]

export function populate(game,captain){
  const {world,path,locals}=game
  const r=random(92722)
  const citizen=(model,x,z,yaw,flags={})=>{
    const man=actor(world.land,'villager',x,z,yaw,{
      home:{x,z,yaw},model,seed:r(0,238),phase:r(),wait:0,look:0,sprint:r(1.013,1.596),radius:.302,
      scale:model==='Watch'?r(.988,1.028):model==='Ysra'?.998:r(.873,1.038),tint:flags.unique?0xffffff:r.pick(tints),
      sentry:model==='Watch',brace:0,alarm:0,skipAside:0,wave:0,coatRain:0,watch:0,...flags
    })
    // Persistent identities belong to the post, seat or authored route slot.
    // Renderer indices and repeated Blender model names never key a memory.
    if(!man.uid){
      if(man.trade!=null)man.uid=['mara','aldren','davia','toven','edda','bran','irma','marek','tala','iven','orsa','anja'][man.trade]
      else if(man.seated)man.uid='bench-'+man.table+'-'+(man.side>0?'a':'b')
      else if(man.courtier)man.uid='court-'+model.toLowerCase()
      else if(man.sentry)man.uid=(man.warden?'ward':'post')+'-'+Math.round(x*10)+'-'+Math.round(z*10)
      else man.uid=model.toLowerCase()
    }
    locals.push(man)
    return man
  }
  game.ysra=citizen('Ysra',captain.x,captain.z,-2.71,{unique:true,captain:true})
  for(const {x,z,yaw,style} of world.stalls){
    const vendor=citizen(shopStaff[style],x,z,yaw,{vendor:true,trade:style,unique:style<3})
    vendor.scale=Math.max(vendor.scale,[1.016,1.071,.991,1.063,1.019,1.047,.986,1.034,1.027,1.06,1.038,.994][style])
  }
  for(const [x,z,yaw] of [[-2.71,38.766,-2.838],[2.71,38.766,2.753],[-2.683,30.441,-.553],[2.683,30.441,.554],
    [-3.186,74,2.764],[3.186,74,-2.668],[69.23,-8.56,.938],[75.71,-13.237,-1.976],[-84.106,-18.56,.869],[-81.663,-23.5,2.026],
    [-14.51,-93.45,-2.727],[1.31,-73.41,0],[53.716,-32.48,.427],[-9.11,-89.71,2.56]]){
    const q=world.collision.blocked(x,z,.36)?path.nearest({x,z}):{x,z}
    if(q)citizen('Watch',q.x,q.z,yaw)
  }
  // Compiled pedestrian routes include stops in front of customers and shrines.
  function circuit(block,count,visits,models=citizens){
    const route=[]
    const way=visits.map(([x,z,pause=0,face,trade])=>({x,z,pause,face,trade}))
    for(let j=0;j<way.length;j++){
      const a=way[j],b=way[(j+1)%way.length]
      const passage=path.find(a,b,6000)
      if(!passage.length)return
      for(let i=0;i<passage.length-1;i++){
        const {x,z}=passage[i]
        route.push({x,z,pause:i===0?a.pause:0,face:i===0?a.face:null,trade:i===0?a.trade:null})
      }
    }
    if(route.length<2)return
    let length=0
    for(let i=0;i<route.length;i++){
      const q=route[i],next=route[(i+1)%route.length]
      q.s=length
      length+=dist(q,next)
      q.end=length
    }
    for(let i=0;i<count;i++){
      const start=length*((i+.314+r(-.17,.17))/count)
      const j=route.findIndex(k=>k.end>=start)
      const index=(j+1)%route.length,a=route[j],b=route[index],t=(start-a.s)/(a.end-a.s)
      let x=lerp(a.x,b.x,t),z=lerp(a.z,b.z,t)
      const yaw=facing(a,b)
      for(let n=0;n<10;n++){
        if(!world.collision.blocked(x,z,.33)&&!locals.some(m=>dist(m,{x,z})<.937))break
        const dx=r(-1.863,1.863),dz=r(-1.863,1.863)
        x=lerp(a.x,b.x,t)+dx;z=lerp(a.z,b.z,t)+dz
      }
      if(world.collision.blocked(x,z,.31))continue
      citizen(r.pick(models),x,z,yaw,{uid:block+'-'+i,index,route,delay:r(.64,1.27),lane:r(-.48,.48),jam:0,detour:[]})
    }
  }
  const counter=(k,duration,side=0)=>{
    const s=world.stalls.find(q=>q.style===k)
    const a=s.yaw,c=cos(a),v=sin(a)
    return [s.x-v*2.38+c*side,s.z-c*2.38-v*side,duration,a+PI,k]
  }
  circuit('loaf',11,[[-3,23],[2,11],counter(0,3.67,-.371),counter(5,3.19,.452),[-3,-9],counter(1,2.383),[-12,8],[-4,11]])
  circuit('ribbons',8,[[2,17],[-5,9],counter(8,2.673),counter(2,3.11),counter(4,2.541,.417),[-12,-5],counter(6,2.946),[-3,0]])
  circuit('orchard',6,[[4,-7],counter(3,3.89),counter(7,2.94,.363),[1,21],[-2,8],[-5,1,1,1.24],[-5,-8],[2,-12]])
  circuit('bridge',8,[[1,23],[1,49],[-1,84],[-3,88,1],[-1,64],[-1,38],[-2,18]])
  circuit('river',6,[[2,4],[-3,-10],[12,-11],counter(10,2.73),counter(9,3.447),[42,-10],[49,-13],[27,-13],[7,-12],[0,-5]])
  circuit('east',4,[[56,-13],[87,-11],[83,-9],[48,-10],[39,-13]],['Watch','Porter','Miller','Courier'])
  circuit('fish',5,[[-5,-5],[-11,-17],[-12,-28],[-25,-22],counter(11,3.48),[-67,-20],[-41,-19],[-18,-20]])
  circuit('orchardlane',5,[[-24,19],[-43,18],[-53,19],[-58,16],[-59,-19],[-34,-19],[-31,-7],[-30,15]])
  circuit('north',4,[[-10,-38],[-9,-72],[-11,-97],[-14,-72],[-13,-37]])
  circuit('sheep',4,[[29,21],[46,18],[56,6],[54,-6],[29,-11],[26,3]])
  circuit('crown',5,[[4,139],[-5,102],[0,79],[2,86],[-3,100],[7,132],[2,148,4]],['Hunter','Porter','Pilgrim','Hearth','Courier','Weaver'])
  circuit('weir',3,[[76,98],[90,97],[119,87],[116,92],[81,100]])
  circuit('hay',3,[[-128,111],[-81,115],[-70,124],[-54,127],[-84,112]])
  circuit('west',3,[[-115,-20],[-149,-25],[-175,-68],[-160,-37],[-132,-23]])
  const hands=['Fowler','Miller','Pilgrim','Hearth','Porter','Weaver','Laundress']
  circuit('apple',4,[[135,126],[135,156],[144,155,2,3.05],[151,153,3,1.71],[160,150],[150,151],[135,148]],hands)
  circuit('croft',4,[[-122,-24],[-121,-35],[-130,-39,2.1,-1.43],[-137,-44],[-136,-31],[-129,-24]],hands)
  circuit('foxgate',3,[[-81,117],[-83,129],[-87,137,2.75,-1.227],[-94,142],[-94,151],[-83,138,4.3,.2]],hands)
  circuit('mill',4,[[48,105],[64,99],[69,103,1.9,1.41],[72,105],[81,100],[91,97],[71,96]],hands)
  circuit('courier',2,[[138,19],[132,45],[130,67],[121,90],[132,63],[132,21],[136,9]],['Watch','Courier','Hunter'])
  guests(game,citizen)
  game.farrier=citizen('Farrier',artisan.x,artisan.z,PI,{vendor:true,unique:true,smith:true,scale:1})
  game.regent=citizen('Elowen',32,-49.419,0,{regent:true,vendor:true,unique:true,scale:1})
  for(const s of [-1,1]){
    citizen('Watch',32+2.976*s,-69.907,s*.532,{warden:true})
    citizen('Watch',32+2.286*s,-58.86,s*1.149,{warden:true})
    citizen('Watch',32+1.83*s,-53.417,s*.486,{warden:true})
  }
  for(const [name,x,z,a] of [['Scholar',25.449,-56.241,-2.938],['Maiden',25.442,-54.867,.016],
     ['Trader',38.715,-54.142,.473],['Weaver',38.516,-55.437,-2.981],['Pilgrim',38.661,-62.151,.79],
     ['Courier',25.69,-60.414,2.686],['Hearth',25.076,-59.017,-.315]]){
    citizen(name,x,z,a,{courtier:true})
  }
  circuit('citadel',4,[[17.83,-77.237],[27.83,-76.763],[34.682,-78.497,3.21,.947],[42.776,-77.71],
    [42.611,-72.662],[38.381,-73.84,1.877,.324],[33.249,-75.21],[26.249,-72.58,3.41,3.07],[17.5,-72.5]],['Maiden','Scholar','Hunter','Courier'])
  circuit('garden',3,[[25.471,-41.153,3.782,2.948],[31.064,-42.416],[37.647,-42.213,2.931,.059],
    [42.693,-39.217],[36.419,-39.704,2.882,-2.319],[29.783,-41.142],[22.24,-39.173]],['Mayor','Weaver','Hunter'])
  for(let i=0;i<locals.length;i++)locals[i].id=i
  addresses(game)
  let turnIndex=0
  game.updateCrowd=(dt)=>{
    turnIndex=(turnIndex+1)%4
    ringForge(game,dt)
    if(!game.dialog?.voice&&(Math.abs(game.player.x)<84&&Math.abs(game.player.z)<52||game.bread.state===WAITING||game.bread.state===CARRIED))exchange(game,dt)
    let routed=false
    for(const m of locals){
      if(m.smith||m===game.dialog?.person)continue
      const range=dist(m,game.player)
      if(m.address){
        const night=resting(m.address,game.minutes)
        if(night!==m.returning&&!routed&&game.visualTime>=(m.retry||0)){
          changeShift(game,m,night)
          routed=true
        }
        if(m.asleep)continue
      }
      if(range>135&&!m.returning&&!m.threshold&&!runsErrand(game,m))continue
      const skip=range>51&&dt<.03
      if(skip&&m.id%4!==turnIndex)continue
      updateCitizen(game,m,skip?dt*4:dt,range)
    }
  }
}

const peal={x:-8.47,z:0}
function around(game,m,dt,distance){
  const {horse:h,player:p,world}=game
  const mounted=p.mounted||game.recall
  // Predict the centreline of the approaching mount. Get out of the
  // projected path before turning to look back at the rider.
  m.skipAside=Math.max(0,m.skipAside-dt)
  m.alarm=Math.max(0,m.alarm-dt)
  if(mounted&&h.speed>2.27&&distance<24&&Math.abs(h.y-m.y)<2.56){
    const x=m.x-h.x,z=m.z-h.z
    const c=cos(h.yaw),s=sin(h.yaw)
    const across=x*c-z*s,ahead=-x*s-z*c
    if(ahead>-.62&&ahead<1.71+h.speed*.721&&Math.abs(across)<1.473){
      const sign=across>.073?1:across<-.073?-1:m.id%2?1:-1
      m.evade=h.yaw-Math.PI*.5*sign
      if(p.mounted)remember(game,m,STARTLED)
      m.skipAside=.473
    }
  }
  if(distance<5.44&&!m.sentry){
    const panic=game.time-game.lastSwing<.42||game.inCombat
    if(panic&&Math.abs(p.y-m.y)<2.01){
      m.alarm=1.43+.392*sin(m.seed)
      m.escape=facing(m,p)+PI+.291*sin(m.seed)
    }
  }
  const hurry=m.skipAside>0||m.alarm>0
  m.brace=damp(m.brace,Number(hurry),9.57,dt)
  const age=game.visualTime-(game.ringTime??-99)-.63-.377*sin(m.seed)
  const cheers=!hurry&&age>0&&age<4.72&&dist(m,peal)<28
  m.wave=damp(m.wave,Number(cheers),6.94,dt)
  m.coatRain=damp(m.coatRain,!hurry&&!cheers&&m.route&&!m.sentry?game.rain:0,3.71,dt)
  m.watch=damp(m.watch,Number(!hurry&&distance<4.72||cheers),4.91,dt)
  if(!m.route)return false
  if(!hurry&&!cheers)return false
  if(hurry){
    const desired=m.skipAside?m.evade:m.escape
    const sign=(m.id%2?1:-1)
    let travel=0
    for(const k of [0,.61,-.61,1.214,-1.214,1.684,-1.684]){
      const a=desired+sign*k,c=cos(a),s=sin(a)
      const x=m.x-s*.713,z=m.z-c*.713
      if(!walkable(world.land,x,z)||world.collision.blocked(x,z,m.radius+.03,m.y,1.6))continue
      m.yaw=turn(m.yaw,a,11.4,dt)
      const speed=(m.skipAside?3.54:3.04)*clamp(.537+.49*cos(a-m.yaw),.355,1.)
      travel=move(world,m,-s*dt*speed,-c*dt*speed)
      break
    }
    m.wait=0;m.jam=0;m.vendor=false
    m.look=damp(m.look,clamp(wrap(facing(m,p)-m.yaw),-.791,.791),6.1,dt)
    locomotion(m,travel,dt)
  }else{
    m.yaw=turn(m.yaw,facing(m,peal),6.47,dt)
    m.look=damp(m.look,.11*sin(age+m.seed),6.,dt)
    locomotion(m,0.,dt)
  }
  separate(world,m,p,p.mounted?1.135:.759)
  separate(world,m,h,1.062)
  for(const n of game.locals)if(n!==m)separate(world,m,n,.58)
  groundFeet(world.land,m,dt,distance<24)
  return true
}

function updateCitizen(game,m,dt,range){
  const {world,player:p,locals,visualTime:time}=game
  if(around(game,m,dt,range))return
  if(!m.route){
    if(m.courtier){
      m.chat=.71*smooth(.079,.894,sin(1.657*time+3.79*m.id))
      if(range<2.24)m.chat=0
    }
    const subject=m.buyer&&range>3?m.buyer:range<4.23?p:null
    const yaw=subject?facing(m,subject):m.home.yaw
    m.look=damp(m.look,subject?clamp(wrap(yaw-m.yaw),m.regent?-.533:-.821,m.regent?.533:.821):.061*sin(time+m.seed),5,dt)
    if(m.captain)m.yaw=turn(m.yaw,yaw,4,dt)
    if(!m.vendor){
      m.x=damp(m.x,m.home.x,3,dt);m.z=damp(m.z,m.home.z,3,dt)
      if(p.mounted)separate(world,m,p,1.068)
      groundFeet(world.land,m,dt,range<18)
    }
    return
  }
  if(m.address&&(m.returning||m.threshold)&&atThreshold(game,m,dt,range))return
  const {route}=m
  const next=m.returning?m.address.door:route[m.index]
  const goal=m.detour[0]||next
  const d=dist(m,goal)
  let travel=0
  if(m.wait>0){
    m.wait-=dt
    if(m.gaze!=null)m.yaw=turn(m.yaw,m.gaze,5.9,dt)
    m.vendor=m.wait>.1
  }else if(d<(m.returning?.526:.694)){
    m.vendor=false
    if(m.detour.length)m.detour.shift()
    else{
      m.wait=next.pause*m.delay
      m.gaze=next.face
      m.browse=next.trade
      m.visit=m.wait
      m.paid=false
      m.index=(m.index+1)%route.length
    }
    m.jam=0
  }else{
    const aim=facing(m,goal)+Math.atan2(m.lane*smooth(.5,3,d),Math.max(.45,d))
    let dx=-sin(aim),dz=-cos(aim)
    let urgency=game.bread.state===CARRIED&&m.uid===game.bread.carrier?1.087:1
    // Steer before contact. Passing on the right breaks mirror-symmetric jams.
    const avoid=(other,clearance)=>{
      const x=m.x-other.x,z=m.z-other.z
      if(Math.abs(x)>2.65||Math.abs(z)>2.65)return
      const len=Math.sqrt(x*x+z*z)||.01
      if(len>clearance+.941)return
      const approach=-(x*dx+z*dz)/len
      const weight=smooth(clearance+.94,clearance-.239,len)*(.59+.41*approach)
      dx+=x*weight/len-cos(aim)*weight*.62
      dz+=z*weight/len+sin(aim)*weight*.62
      urgency=Math.min(urgency,1-weight*.41)
    }
    for(const n of locals)if(n!==m&&!n.vendor&&!n.asleep)avoid(n,.687)
    avoid(p,p.mounted?1.337:.933);avoid(game.horse,1.126)
    const yaw=atan2(-dx,-dz)
    m.yaw=turn(m.yaw,yaw,7.53,dt)
    const speed=m.sprint*(1+.45*m.coatRain)*urgency*clamp(cos(wrap(yaw-m.yaw)),.19,1)
    travel=move(world,m,-sin(m.yaw)*speed*dt,-cos(m.yaw)*speed*dt)
    if(dist(m,goal)>d-dt*.112)m.jam+=dt
    else m.jam=Math.max(0,m.jam-dt*.75)
    if(m.jam>1.42){
      m.lane*=-.58
      m.detour=game.path.find(m,next,750).slice(1,-1)
      m.jam=0
      if(!m.detour.length&&d<1.56&&!m.returning)m.index=(m.index+1)%route.length
    }
  }
  separate(world,m,p,p.mounted?1.048:.634)
  separate(world,m,game.horse,.986)
  for(const n of locals)if(n!==m)separate(world,m,n,.549)
  locomotion(m,travel,dt)
  groundFeet(world.land,m,dt,range<24)
  const glance=game.bread.state===CARRIED&&game.bread.carrier===m.uid&&m.browse===0&&m.paid
  const see=glance?game.traders.find(v=>v.trade===5):m.wait>0&&m.browse!=null?game.traders.find(v=>v.trade===m.browse):range<2.75?p:null
  m.look=damp(m.look,see?clamp(wrap(facing(m,see)-m.yaw),-.65,.65):.114*sin(time+m.seed),4.6,dt)
}

// Engage the closest customer at each occupied stall. The two people take
// turns speaking and reaching. A sale completes at most once per visit.
function exchange(game,dt){
  for(const seller of game.traders)seller.buyer=null
  for(const m of game.locals){
    if(m.browse==null)continue
    const seller=game.traders.find(v=>v.trade===m.browse)
    if(!seller||m.returning||m.asleep||m.wait<=0||m.alarm||m.skipAside||m.wave>.1||
      seller===game.dialog?.person||dist(m,seller)>3.77)continue
    if(!seller.buyer||dist(m,seller)<dist(seller.buyer,seller))seller.buyer=m
  }
  for(const m of game.locals){
    if(m.route){
      m.inspect=damp(m.inspect||0,0,6.8,dt)
      m.chat=damp(m.chat||0,0,5.61,dt)
    }
  }
  for(const seller of game.traders){
    const m=seller.buyer
    const u=m?1-m.wait/m.visit:0
    seller.selling=damp(seller.selling||0,m?1.:0.,8.13,dt)
    seller.chat=damp(seller.chat||0,m?smooth(.33,.42,u)*(1-smooth(.725,.813,u)):0,9.4,dt)
    if(!m)continue
    m.inspect=damp(m.inspect,smooth(.042,.177,u)*(1-smooth(.81,.96,u)),18,dt)
    m.chat=damp(m.chat,u<.316||u>.796?1:0,18.1,dt)
    if(u>.12&&u<.26)overhear(game,seller,m,u)
    if(u>.713&&!m.paid){
      m.paid=true
      exchangeNews(game,seller,m)
      if(dist(m,game.player)<13.7){
        game.emit('sale',{x:lerp(m.x,seller.x,.424),y:m.y,z:lerp(m.z,seller.z,.424)},{glass:[0,8,10].includes(seller.trade)})
      }
    }
  }
}
