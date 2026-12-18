// Shared by the offline field guide and local server. Wire values are small
// integers and a whitelisted resident ID. No prompt or free text crosses this API.
import atlas from '../world/atlas.json' with {type:'json'}
import {residents,runners,residentIds} from './people.js'

export const skies=['Fair','Mist','Rain','Storm','Flurries','Frost','Snowfall','Blizzard']
export const compass=['north','northeast','east','southeast','south','southwest','west','northwest']
export const places=atlas.places.map(([name])=>name)
export const interact=['','brief','take','finish','offer','horn','dismount','beacon','audience','rest','talk','trade','browse','loot','bell','gather','ride','whistle','retry']
const conditions=['','about to leave for home','serving a customer','watching a horse','taking shelter','sitting with friends','rushing to the bakery','on duty','keeping an eye on the knight']
const directions=['Talk to Captain Ysra beside the watch bell in Dawnmarket.',
  'Defeat the Ashen Hand raiders at the Shattered Priory on the east road.',
  'Take the bronze clapper from the altar at the Shattered Priory.',
  'Restore the clapper and ring the bell on the west side of Dawnmarket.',
  'The Silent Bell is complete. Ysra has an optional hunt in Dawnmarket.',
  'Sound the ward horn at Cinderfield, through the north gate.',
  'Defeat Ashwing in Cinderfield. Step away from the breath and parry the bite.',
  'The hunt is complete. Elowen has invited you to the Hall of the Hart. Take the climb behind the Gilded Stag. Enter on foot.',
  'Light the first beacon at the Old Stones, through the north gate.',
  'Light the second beacon on Mount Rime, west of the broken rampart.',
  'Light the third beacon at Whitewatch. Stock up on redwort.',
  'Break the White King’s oath in the court at Whitewatch. Roll into the ring of ice.',
  'Return Osric’s ring to Elowen in the Hall of the Hart. Enter on foot.',
  'All three chapters are complete. The pass is open. You are free to explore.']
export const destinations=['Captain Ysra','Shattered Priory','Priory altar','Bell of the Dawn','Captain Ysra','Ward horn','Ashwing','Hall of the Hart','Old Stones','Mount Rime','Whitewatch','White King','Lady Elowen','']
export function phase(g){
  return g.hunt===3?7+g.oath:g.step===4?4+g.hunt:g.step
}
const actionText=['','Speak to Ysra','Take the bronze clapper','Restore the watch bell','Ask Ysra about the hunt','Sound the horn','Dismount','Light the beacon','Speak to Elowen','Ask Merrin to rest','Talk to Ysra','Trade at this stall','Browse this stall','Search a chest','Ring the bell again','Gather redwort','Mount Rowan','Whistle for Rowan','Return to safety']
const kb={use:'E',ride:'H',drink:'R',track:'Tab then Enter',guard:'Q',roll:'Space',strike:'J',heavy:'F',lock:'V'}
const pad={use:'A',ride:'D-pad down',drink:'D-pad up',track:'Menu, Quest journal, then the tracking option',guard:'LB',roll:'B',strike:'X',heavy:'Y',lock:'LT'}
export const cloaks=['Crimson','Woad blue','Pine green','Mulberry','Raven black','Winter white','Sun Court']
const deaths=['','a raider','Ashwing','the White King','an unknown foe']
const count=(n,label)=>n+' '+label+(n===1?'':'s')
function orderStatus(s){
  const lines=['','Watch for a courier at Mara’s counter.','A courier is taking Mara’s message to Bran.',
    'Bran set aside a loaf for the night watch.','The couriers have gone home. Mara’s note will wait until morning.',
    'Mara has a favour to ask. Face her in Dawnmarket and '+(s.pad?'choose Speak to resident in the pause menu.':'press X.')]
  if(s.order>=6)return 'Follow '+residents[runners[s.order-6]].name+' to Bran’s bakery with Mara’s note.'
  return lines[s.order]
}
export function guideNotes(s){
  const k=s.pad?pad:kb,i=s.stage
  const chapter=i<4?'The Silent Bell':i<7?'Ash on the Wind':i===13?'Free roam':'The Third Fire'
  const offer=i===4||i===7
  const subject=['brief','','take','finish','offer','horn','','audience','beacon','beacon','beacon','','audience',''][i]
  const onTarget=!!subject&&interact[s.action]===subject
  const nearby=i!==13&&(onTarget||s.distance<(s.mounted?3:2))
  const next=(nearby&&[8,9,10].includes(i)?'You are at the '+destinations[i]+' beacon. Light it right here.':directions[i])+(i===1?' '+count(s.left,'raider')+' still standing.':'')
  const canLight=i>=8&&i<=10
  const interaction=s.action===0?'':actionText[s.action]
  const mustDismount=(canLight||[7,12].includes(i))&&s.mounted&&s.distance<12
  const action=interaction?'Press '+k.use+' to '+interaction.charAt(0).toLowerCase()+interaction.slice(1)+'.':''
  const prompt=mustDismount?'Dismount with '+k.ride+' first.'+(canLight&&nearby?' Then press '+k.use+' to light this beacon.':''):onTarget?action:''
  const pin=s.pin===-1?'':s.pin===-2?'a custom point':places[s.pin]
  const route=nearby?destinations[i]+' is right here. No travel needed.':destinations[i]?[destinations[i],s.distance+' m '+compass[s.direction]+' as the crow flies',s.turn<8?'path starts '+compass[s.turn]:''].filter(Boolean).join(' · '):''
  const tracker=pin?'Cyan pin on '+pin+' takes priority. '+(i<13?'Return to the story route with '+k.track+'.':'Clear it on the map.'):'No override pin.'
  const vitals=s.hp+'/'+s.maxHp+' health · '+s.stamina+'/'+s.maxStamina+' stamina · '+s.silver+' silver'
  const pack=count(s.flasks,'flask')+' · '+s.sprig+' loose sprig'+(s.sprig?'':'s')+' · '+(s.mounted?'riding Rowan':'on foot')
  const healing=s.hp===s.maxHp?'Health is full.':s.flasks?'Press '+k.drink+' to restore '+Math.min(50,s.maxHp-s.hp)+' health.':s.sprig?'Pick one more sprig of redwort.':'Gather two redwort sprigs or rest at the Gilded Stag for free.'
  const task=i===13?'Try the Gilded Stag, or ride back to Whitewatch.':prompt||(pin?tracker:offer?'Track this invitation with '+k.track+'.':s.combat?'You are in combat.':'Follow the gold quest route.')
  const state=i===0?'opening, talk to the captain':offer?'optional invitation, not accepted':i===13?'finished':'active'
  const harm=s.death?'Last fatal blow this session came from '+deaths[s.death]+'.':'No confirmed cause of death this session.'
  const errand=orderStatus(s)
  const horse=s.mounted?'Riding Rowan.':s.horseRange<4?'Rowan is beside you.':'Rowan is about '+s.horseRange+' m '+compass[s.horseBearing]+' of you.'
  const gear=cloaks[s.cloak]+' cloak · sword '+(s.stowed?'sheathed':'drawn')+' · lantern '+(s.lit?'lit':'off')
  const visited=places.filter((name,id)=>s.seen&(1<<id))
  const travel=visited.length+' of '+places.length+' places visited.'
  const time=String(Math.floor(s.minute/60)).padStart(2,'0')+':'+String(s.minute%60).padStart(2,'0')
  const recap=i===0?'You arrived on the Crown Road.':i===1?'Ysra asked you to retrieve the clapper.':i===2?'The raiders are down.':i===3?'You carry the bronze clapper.':i===4?'You restored the watch bell.':i<7?'You restored the watch bell and accepted the hunt.':i===7?'You slew Ashwing.':i===12?'You carry Osric’s ring.':i===13?'You returned Osric’s ring and opened the pass.':'You accepted Elowen’s commission. '+(i-8)+' of 3 beacons lit.'
  const facts=[
    'Private journal. Snapshot while the game is paused.',recap,chapter+' ('+state+'). '+next,prompt,
    action&&!prompt?'Nearby action, separate from your objective. '+action:'',route?'Quest destination '+route+'.':'',tracker,vitals+'. '+pack+'. '+healing,
    horse,gear+'. '+(s.tailor?'Change colours in Inventory.':'Irma has spare cloaks at her stall.'),
    'Valley time '+time+'. '+travel+' '+visited.join(', ')+'.',
    'Sword '+(i>=7?'Embersteel':'tempered steel')+'. Base light damage '+(31+6*s.edge+(i>=7?8:0))+', heavy '+(54+6*s.edge+(i>=7?8:0))+'. Blade upgrades '+s.edge+'/2. Harness '+((s.maxStamina-100)/15)+'/2.',
    i===13?'Perfect parries restore eight health.':'',s.combat?'In combat.':'Out of combat.',harm,
    'Active '+(s.pad?'controller':'keyboard')+' controls after closing. '+Object.entries(k).map(([key,v])=>key+' '+v).join(', ')+'.',
    i===4?'The watch bell has been restored. Claiming the hunt is optional.':i===7?'Ashwing fell. Elowen’s invitation is optional.':i>=8?'You slew Ashwing and restored the bell.':i>=5?'The bell has been restored.':'',
    'Mara charges six silver for a flask. Two sprigs fill one for free. Aldren hones swords for 22. Davia fits a harness for 18.',
    errand?'Optional errand. '+errand:''
  ]
  return {chapter,next,route,pin,vitals,pack,healing,task,tracker,prompt,errand,recap,travel,gear,horse,time,facts}
}

function testimony(m,s){
  const i=s.stage
  if(m.id==='ysra'){
    if(i===0)return 'The Ashen Hand stole the bronze clapper. Take the east road to the Shattered Priory, recover the clapper and ring the watch bell here. To accept, choose “I’ll bring it back”.'
    if(i===1||i===2)return 'I sent the knight for the bell’s stolen bronze clapper. My last report put raiders by the altar at the Shattered Priory. Take the east gate marked by a brass bell. I do not know how many still stand.'
    if(i===3)return 'You have the clapper. The watch bell is beside me. Ring it.'
    if(i===4)return 'The knight speaking to me restored the bell. I have a hunt to offer. Speak to me in the square about the drake.'
    if(i<7)return 'I gave you the hunt. The ward horn at Cinderfield lures Ashwing. Step aside from fire and parry the bite.'
    return 'You slew Ashwing. Elowen in the high hall has the next word.'
  }
  if(m.id==='elowen'){
    if(i<4)return 'I remain in the Hall of the Hart. Captain Ysra is in Dawnmarket. She needs a knight to restore the watch bell.'
    if(i<7)return 'I heard the bell. Help Ysra with the drake first.'
    if(i===7)return 'I have a commission. Speak with me in the hall to hear it.'
    if(i<11){
      const previous=i===8?'':i===9?'You lit the first beacon at the Old Stones. Next comes Mount Rime. ':'You lit the beacons at the Old Stones and Mount Rime. '
      return 'My brother Osric is bound to the pass. Bring his ring back to me. '+previous+directions[i]
    }
    return i===11?'The king is bound to fight. Parry and strike.':i===12?'I await the return of my brother’s ring.':'You returned my brother’s ring. The pass is open.'
  }
  return ''
}
export function orderLine(m,s){
  if(m.id==='mara'){
    return ['','I would like Bran to put aside a loaf for the night watch. You may choose to send word.','I’m waiting for a courier to take my note to Bran. I want him to save a loaf of bread for the night watch. No delivery yet.','A courier collected my bread order for Bran, a loaf for the night watch. I have no reply yet.','','I left the matter of a loaf for another day.','My note for Bran must wait until morning. The couriers have gone home. I want him to set a loaf aside for the watch.'][s.note]||''
  }
  if(m.id==='bran'&&s.note===4)return 'Mara ordered bread through a courier. Her message reached me. I set aside a loaf for the night watch. My regular rye is still two silver.'
  if(runners.includes(m.id)){
    if(s.note===3)return 'I am carrying Mara’s note to Bran the baker. I am still on my way. Bran has not received the note or saved a loaf yet. Mara wants the night watch to have the bread.'
    if(s.note===4)return 'I took Mara’s letter to Bran and saw him set aside the watch’s loaf.'
    return 'I have no message about bread. I know nothing of such an order.'
  }
  return ''
}

export function localNotes(s){
  const m=residents[s.who]
  const source=Number.isInteger(s.source)?residents[residentIds[s.source]].name:'a traveller'
  const news=s.bell===1?'I heard the watch bell ring again.':s.bell===2?'I heard from '+source+' that the watch bell rang.':''
  const routine=s.rise!=null?'I start out around '+Math.round(s.rise/60)+' in the morning and head home around '+(Math.round(s.retire/60)-12)+' in the evening.':''
  const note=orderLine(m,s),report=testimony(m,s)
  const memory=[s.met?'I remember speaking to this knight.':'',s.sale?'This knight bought from me before.':'',s.scare?'I had to jump aside for the knight’s horse.':''].filter(Boolean).join(' ')
  const greeting=note||report||(s.scare?'Go gently with that horse this time.':s.sale?'Back for more, knight?':s.met?'Our paths cross again. '+m.line:m.line)
  const facts=['You are '+m.name+', '+m.role+'.',m.route?'Your usual round covers '+m.route+'.':'',
    'Manner — '+m.mannerism+'. '+m.habit,'Your work — '+m.line,m.tie,routine,
    s.doing===6?'My delivery is pending. Speak of the loaf as a request for the future.':'',conditions[s.doing]?'Right now you are '+conditions[s.doing]+'.':'',memory,news,report,note]
  return {greeting,news,note,report,memory,routine,facts}
}

const shared={place:[-1,places.length-1],minute:1439,sky:skies.length-1}
const player={stage:13,left:3,pad:1,mounted:1,combat:1,hp:[1,120],maxHp:[100,120],stamina:130,maxStamina:[100,130],silver:1000000,flasks:10000,sprig:1,edge:2,pin:[-2,places.length-1],direction:7,distance:1500,turn:8,action:interact.length-1,death:4,order:7,seen:(1<<places.length)-1,lit:1,stowed:1,cloak:cloaks.length-1,tailor:1,horseRange:1500,horseBearing:7}
const privateView={met:1,sale:1,scare:1,bell:2,doing:conditions.length-1}
export function validate(s){
  if(!s||typeof s!=='object'||Array.isArray(s)||typeof s.who!=='string')throw Error('Missing speaker')
  const system=s.who==='system'
  if(!system&&!Object.hasOwn(residents,s.who))throw Error('Unknown speaker')
  const spec={...shared,...(system?player:privateView)}
  if(!system){
    if(s.bell===2&&s.source!=null){
      if(!Number.isInteger(s.source)||residentIds[s.source]===s.who)throw Error('Invalid witness')
      spec.source=residentIds.length-1
    }
    if(s.rise!=null){spec.rise=[290,380];spec.retire=[1150,1250]}
    if(['ysra','elowen'].includes(s.who))spec.stage=13
    if(['mara','bran',...runners].includes(s.who))spec.note=6
  }
  if(Object.keys(s).length!==1+Object.keys(spec).length)throw Error('Unexpected fields')
  for(const [field,range] of Object.entries(spec)){
    const [min,max]=Array.isArray(range)?range:[0,range]
    if(!Number.isSafeInteger(s[field])||s[field]<min||s[field]>max)throw Error('Invalid '+field)
  }
  if(system&&(s.hp>s.maxHp||s.stamina>s.maxStamina||![100,115,130].includes(s.maxStamina)||![100,120].includes(s.maxHp)))throw Error('Invalid status')
  return s
}
export function sceneFor(s){
  validate(s)
  const system=s.who==='system',notes=system?guideNotes(s):localNotes(s)
  const where=places[s.place]||'the valley of Valedorn'
  const hour=Math.floor(s.minute/60)
  const time=hour<5?'late night':hour<8?'dawn':hour<12?'morning':hour<17?'afternoon':hour<20?'dusk':'night'
  const context=['Valedorn. Location — '+where+'. '+time+', '+skies[s.sky].toLowerCase()+'.',...notes.facts].filter(Boolean).join('\n')
  if(context.length>4000)throw Error('Scene too long')
  return {profile:system?'system':residents[s.who].voice,context,notes}
}
