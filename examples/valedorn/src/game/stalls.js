import {remember,SALE} from './society.js'
import {dist,cos,sin} from '../math.js'
import {atlas} from '../world/land.js'

// Values are relative to the brightness of the crimson wool. Do not tint the
// figure of the hart, bullion threads, steel or leather from the same outfit.
export const liveries=[
  ['Crimson','#b12638',1,.168,.234],
  ['Woad blue','#3969aa',.214,.526,.901],
  ['Pine green','#33856b',.174,.658,.476],
  ['Mulberry','#994e91',.708,.283,.679],
  ['Raven black','#4b4d5a',.271,.266,.317],
  ['Winter white','#efe0be',1.391,1.299,1.197]
]
export const royalDye=liveries.length
export const regalia=[...liveries,['Sun Court','#264a68',.183,.357,.528]]
export const fabrics=g=>g.oath===6?regalia:liveries
const meals={
  3:['Toven • Orchard keeper','That apple came off the tree before the frost this morning. Try one.',1,13],
  4:['Edda • Greengrocer','I keep the sweet roots for my stew. There’s a bowl here if you’re hungry.',3,28],
  5:['Bran • Baker','Butter on warm rye. You’ll smell the honey when you break it open.',2,21],
  7:['Marek • Butcher','The smokehouse burned for two nights to cure this ham. Have a slice for the road.',4,38],
  11:['Anja • Fishmonger','The trout run silver under the spillway. I’ve a fillet on the coals with onion and sorrel.',5,49]
}
const leads={
  8:['Tala • Chandler','I send a chest of tapers up to the old tower on Mount Rime each winter. My last porter left it there, coins and all. Can you use a map?',16],
  9:['Iven • Fletcher','I lost a bowstring riding east past the priory. There’s a hunting camp out there, with a chest of silver they didn’t earn.',14],
  10:['Orsa • Potter','There’s a stone arch down at Widow’s Cairn. A man in a torn red cloak hid something there. I can mark the spot for you.',15]
}
const dyer='Irma • Dyer'

export function atCounter(g){
  const p=g.player
  if(Math.abs(p.x)>52||Math.abs(p.z)>20)return null
  let best=3.145,match=null
  for(const m of g.traders){
    const k=m.trade
    if(k<3||Math.abs(m.y-p.y)>1.124)continue
    const d=dist(m,p)
    if(d>best)continue
    const along=(m.x-p.x)*sin(m.yaw)+(m.z-p.z)*cos(m.yaw)
    if(along<1.188||along/d<.616)continue
    match={id:'browse',label:k===6?dyer:(meals[k]||leads[k])[0],person:m}
    best=d
  }
  return match
}
export function changeLivery(g,index){
  if(!g.tailored||!fabrics(g)[index])return false
  g.player.dye=index
  g.emit('gear',g.player)
  g.save()
  return true
}
export function browse(g,{person:m,label}){
  const k=m.trade,p=g.player
  const speak=(text,ok='Farewell',callback=null,decline=null)=>g.speak(label,text,ok,callback,decline,m)
  if(k===6){
    if(g.tailored){
      const liveries=fabrics(g)
      const next=((p.dye||0)+1)%liveries.length
      speak('That gold thread will catch the light over any colour. Shall I try the '+liveries[next][0].toLowerCase()+' under it?', 'Wear '+liveries[next][0].toLowerCase(),()=>changeLivery(g,next),'Keep this one')
    }else{
      speak('The watch paid for a set of cloaks last spring and yours are still here. I’ll pack the lot. You can change colours in your inventory.', 'Take the cloaks',()=>{
        g.tailored=true
        changeLivery(g,1)
        g.notice('Cloaks collected   ·   Change colours in Inventory',true)
      },'Later')
    }
    return
  }
  if(meals[k]){
    const [,story,cost,heal]=meals[k]
    if(p.hp>=p.maxHp){speak(story+' Come back when you need a little health.');return}
    const afford=cost<=g.inventory.coin
    const amount=Math.min(Math.ceil(p.maxHp-p.hp),heal)
    speak(story+' Restores '+amount+' health. You have '+g.inventory.coin+' silver.',
      afford?'Eat for '+cost+' silver':'Not enough silver',()=>{
        if(!afford||p.hp>=p.maxHp)return
        remember(g,m,SALE)
        g.inventory.coin-=cost
        p.hp=Math.min(p.hp+heal,p.maxHp)
        g.emit('drink',p)
        g.notice('Health restored   ·   +'+amount)
        g.save()
      },afford?'Leave':null)
    return
  }
  const [,rumour,site]=leads[k]
  const [name,x,z]=atlas.places[site]
  speak(rumour,'Mark '+name,()=>{
    const point=g.path.nearest({x,z},15)
    if(!point){g.notice('No safe route');return}
    g.waypoint={...point,name}
    g.notice(name+'   ·   Marked on your map')
    g.save()
  },'Leave')
}
