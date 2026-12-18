import {roster} from './roster.js'

// Home, trade and testimony stay separate. Shared speech profiles never own memory.
export const runners=['loaf-7','loaf-10']
const leads={
  ysra:['Captain of the Watch','I keep the eastern road and the bell here in Dawnmarket. A few more pairs of eyes would do us good.','ysra'],
  elowen:['Lady Regent','The door of the Hall of the Hart stands open so we can hear the bell in the square.','regent'],
  merrin:['Innkeeper','A bed by the chimney costs a friend of the watch nothing. Rest here until dawn to recover fully.','merrin'],
  lio:['Minstrel','Merrin lets me sit by the hearth at the Gilded Stag. In return I keep the old songs alive.','folkM'],
  farrier:['Farrier','I fit shoes to horses here. For a sharper sword you want Aldren at the market.','folkM'],
  mara:['Apothecary','A flask of redwort costs six silver and restores up to 50 health. Two roadside sprigs fill a flask for free.','mara'],
  bran:['Baker','Two silver for warm buttered rye with honey. It restores up to 21 health straight away.','bran'],
  aldren:['Swordsmith','I charge 22 silver to hone a sword. Each honing adds six damage. Twice is the limit.','folkM'],
  davia:['Saddler','I lighten a harness for 18 silver per fitting. Each adds 15 maximum stamina. Two fittings cost 36 silver in all, and two is my limit.','folkF'],
  toven:['Orchard keeper','One silver buys an apple, worth up to 13 health. Best before the first frost.','folkM'],
  edda:['Greengrocer','Sweet root stew is three silver a bowl. Restores up to 28 health.','folkF'],
  irma:['Dyer','The watch paid for the cloaks last spring. Choose your colour at my stall for free. I have nothing else to sell.','folkF'],
  marek:['Butcher','Smoked ham costs four silver and restores up to 38 health. Two nights over the fire.','folkM'],
  tala:['Chandler','My last porter left a chest of tapers on Mount Rime. Ask me at my stall to mark the tower.','folkF'],
  iven:['Fletcher','East past the priory I found a hunting camp with stolen silver. Ask me at my stall to mark the King’s Hunt.','folkM'],
  orsa:['Potter','A man hid something by the arch at Widow’s Cairn. I can mark the place at my stall.','folkF'],
  anja:['Fishmonger','Five silver for a trout fillet with onion and sorrel, worth up to 49 health.','folkF'],
  'loaf-7':['Market courier','I carry letters between Mara, Bran and Aldren. I count every handoff. Three busy counters and barely a moment to eat.','courier'],
  'loaf-10':['Market courier','I carry letters between Mara, Bran and Aldren. I hope to apprentice with Aldren. I can tell a blade by its ring.','courier']
}

const jobs={
  Watch:['Watchman','I serve under Captain Ysra. I count every horse that comes past.'],
  Miller:['Miller','Wet grain will ruin the stones. I keep a spare sack for when the clouds gather.'],
  Scholar:['Scholar','I copy the old valley maps. Those marks beside the rivers used to be ferry crossings.'],
  Pilgrim:['Pilgrim','I came to light a candle at Saint Orra’s. It took me two pairs of shoes to get here.'],
  Hearth:['Cook','A spoonful of honey from Bran’s counter goes into every pot of onions I make.'],
  Maiden:['Florist','I gather the small white flowers before the bees wake. Irma uses them in her dye.'],
  Laundress:['Laundress','I warn every rider about red clay. The stains on a white cloak last a lifetime.'],
  Hunter:['Hunter','I watch the grass for the paths deer take. They know the quiet crossings better than we do.'],
  Trader:['Trader','The Gilded Stag is where I hear which wagons have come in. Merrin keeps a good fire.'],
  Weaver:['Weaver','We weave the wool tight here. A loose thread lets the whole mountain wind through.'],
  Courier:['Courier','I carry sealed letters. My trade depends on knowing when to keep quiet.'],
  Porter:['Porter','Pack the heaviest goods against your back. A load that swings will tire you twice as fast.'],
  Fowler:['Fowler','When birds roost in the lower branches, I find somewhere dry to sleep.']
}
const routes={
  loaf:'the apothecary, bakery and swordsmith',ribbons:'the chandler, saddler and dyer',orchard:'the fruit and butcher stalls',
  bridge:'King’s Span and the stag gate',river:'the potter and fletcher',east:'the eastern road',fish:'the fish stall and west road',
  orchardlane:'the west quarter',north:'the north road',sheep:'the eastern lanes',crown:'the Crown Road',weir:'the mill road',
  hay:'the western farms',west:'the Westfold',apple:'the south orchards',croft:'the farm on the west road',
  foxgate:'the farm near the stream',mill:'Wren’s Mill',courier:'the eastern fields',citadel:'the high walls',
  garden:'the citadel garden',bench:'the tables at the Gilded Stag',court:'the Hall of the Hart',ward:'the Hall of the Hart'
}
function post(id){
  const [,x,z]=id.match(/^post-(-?\d+)-(-?\d+)$/)
  if(+z>700)return 'King’s Span'
  if(+z>360)return 'the stag gate'
  if(+z>250)return 'the market entrance'
  if(+x>620)return 'the east gate'
  if(+x < -630)return 'the west gate'
  if(+x>400)return 'the citadel climb'
  if(+z > -790)return 'the road to the north gate'
  return 'the north gate'
}
const manner=['laconic, counts things','careful and observant','fond of a dry joke','curious about travellers','brisk, always in a hurry','a little superstitious','chatty about work','proud of the valley','speaks softly, remembers details','sceptical of strangers']
const focus=['Save for a better pair of boots.','Get home before the lamps go out.','Find a dry place for tomorrow’s washing.','Hear a tune from Lio.','Take a loaf back to the family.','Listen for news of the east road.','Stay clear of galloping horses.','Get a good look at the banners.','Find a gift for a younger sister.','Pay back a small debt to Merrin.','Get through a shift without another soaking.']
export const residents=Object.fromEntries(Object.entries(roster).map(([id,[name,model]])=>{
  const block=id.split('-')[0]
  const [role,line,lead]=leads[id]||jobs[model]
  const voice=lead||(model==='Watch'?'watch':model==='Courier'?'courier':['Maiden','Laundress','Fowler','Weaver','Hearth'].includes(model)?'folkF':'folkM')
  const route=block==='post'?post(id):routes[block]
  let n=0
  for(const ch of id)n=(n*31+ch.charCodeAt(0))>>>0
  const mannerism=runners.includes(id)?id===runners[0]?'quick, short phrases, counts deliveries':'wistful, admires metalwork':manner[n%manner.length]
  const habit=lead&&!(voice==='folkF'||voice==='folkM')?'':focus[(n>>>3)%focus.length]
  return [id,{id,name,model,role:block==='ward'?'Household guard':role,voice,route,line,mannerism,habit}]
}))

// Personal ties are authored by place or by the people who actually share
// a table or round. A tie conveys familiarity, never private knowledge.
export const residentIds=Object.keys(residents)
const ties={
  mara:'I grind redwort while Bran bakes. His counter is just along from mine. My sister keeps sheep outside the walls. The watch bell is the only warning the farms get when raiders come.',
  'post-692--86':'Taran stands watch here too. When the watch bell fell silent I counted three Ashen Hand raiders riding east through this gate toward the Shattered Priory. I stayed at my post. I have no news of the fighting.',
  bran:'Mara’s redwort stains worse than any berry. I keep it away from my flour.',
  merrin:'Lio has a seat by the fire as long as there’s a song left in him.',
  lio:'Merrin knows the second verse of every song I sing.',
  elowen:'I rely on Captain Ysra to keep the streets below the hall.',
  ysra:'Merrin keeps a bed at the Gilded Stag for friends of the watch.',
  aldren:'Perrin stops to listen whenever a blade rings true.',
  davia:'I fit harnesses. For horseshoes, try the farrier.',
  'loaf-7':'Perrin would stop all day to listen to the smith. I count deliveries instead.',
  'loaf-10':'Nello counts every delivery. I count the strokes of Aldren’s hammer.'
}
const groups=new Map()
for(const id of residentIds){
  const group=id.startsWith('bench-')?id.slice(0,-2):residents[id].route
  if(!group)continue
  if(!groups.has(group))groups.set(group,[])
  groups.get(group).push(id)
}
for(const ids of groups.values())if(ids.length>1)ids.forEach((id,i)=>{
  const other=residents[ids[(i+1)%ids.length]].name
  ties[id]??=id.startsWith('bench-')?'I share a table with '+other+'.':
    id.startsWith('post-')||id.startsWith('ward-')?other+' stands watch here too.':'I often cross paths with '+other+' on my round.'
})
for(const m of Object.values(residents))m.tie=ties[m.id]||''
