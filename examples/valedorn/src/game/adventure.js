import {wakeKing,beginWatch,resetWatch,advanceFilm,kingStep} from './whiteKing.js'
import {localWeather} from '../world/snowfall.js'
import {OATH,oathStages,oathPrompt,meetRegent,kindle,canKindle,tendSignal,syncGate} from './oath.js'
import {courtName,inNave,nearSteps} from '../court.js'
import {atCounter,browse,fabrics} from './stalls.js'
import {holdingPose} from './flight.js'
import {spawnDrake,updateDrake,acceptHunt,resetHunt,horn,contract,HUNT,summon} from './drake.js'
import {advanceHour,sunAt,watches} from './daylight.js'
import {inn,insideInn,hospitality,morning} from './inn.js'
import {discharge,flashCurve} from './lightning.js'
import { PI,TAU,V,random,cos,sin,max,min,hypot,lerp,damp,clamp,smooth,turn,wrap,dist,facing } from '../math.js'
import {beginTransfer,frameTransfer} from '../actors/saddle.js'
import {atlas} from '../world/land.js'
import {actor,move,locomotion,groundFeet,groundMount,movePlayer,walkable,separate} from './motor.js'
import {populate} from './crowd.js'
import {resetSociety,savedSociety,recordBell,remember,SALE,MET} from './society.js'
import {herds} from './herds.js'
import {RoutePlanner} from './path.js'
import {spawnRaiders,combatInput,raiders,closest} from './combat.js'

export const QUEST='The Silent Bell'
export const captain={name:'Captain Ysra',x:-4.41,z:5.53}
export const relic={name:'The bronze clapper',x:163,z:-56.2}
export const bell={name:'Bell of the Dawn',x:-8.47,z:.0}
export const stages=[
  {title:'Meet Captain Ysra in Dawnmarket',at:captain,story:'A rider brought word from Dawnmarket. The city’s watch bell has been silent for three nights, and the eastern watch has seen fires on the hill.'},
  {title:'Defeat the raiders at the Shattered Priory',at:{x:163,z:-46},story:'The Ashen Hand stole the bronze clapper that gives the watch bell its voice. Leave by the eastern gate and follow the track to the ruined priory. The raiders still guard the altar.'},
  {title:'Take the bell clapper from the altar',at:relic,story:'The last raider is down. A bronze weight wrapped in torn velvet glints among the stones beyond the broken nave.'},
  {title:'Ring the bell in Dawnmarket',at:bell,story:'Return to the square with the bronze clapper. Fit it to the watch bell and ring out the all-clear.'},
  {title:'Dawnmarket hears the bell again',at:null,story:'For the first time in three nights the watch has an answer. Ysra has granted you the Hart’s Favour. The roads of Valedorn are yours to explore.'}
]
export const merchants=[
  {name:'Mara • Apothecary',x:6.91,z:6.6,goods:'tonic',desc:'Redwort restores 50 health. Two sprigs from the roadside will fill a flask, or I can sell you one.',cost:6},
  {name:'Aldren • Swordsmith',x:-15.7,z:-4.3,goods:'edge',desc:'I can hone that edge for 6 more damage per strike.',cost:22},
  {name:'Davia • Saddler',x:-15.62,z:6.7,goods:'stamina',desc:'A lighter harness will add 15 to your stamina.',cost:18}
]
export const caches=[[-128,204],[2,-345],[258,-44],[-233,-153],[-198,-82],[155,152],[-30,-236],[41,-75],[76,99]]
export const SAVE='valedorn.watch.v1'
export const challenges=['The watch','The priory','The clapper','Homecoming','Completed']
const point=(a)=>({x:a[0],z:a[1]})
export class Adventure {
  constructor(world,options={}){
    const land=world.land
    this.world=world
    this.path=new RoutePlanner(world)
    this.time=0;this.idle=0;this.yaw=-.018
    this.events=[];this.emit=(type,at,info={})=>this.events.push({type,x:at?.x??0,y:at?.y??0,z:at?.z??0,...info})
    this.player=actor(land,'hero',...atlas.start,-.085,{maxHp:100,hp:100,maxStamina:100,stamina:100,guardTime:0,tapUntil:0,wind:false,sheath:0,stowed:false})
    this.horse=actor(land,'mount',2.34,157.94,-2.123,{first:true,pace:0})
    groundMount(land,this.horse,.1)
    groundFeet(land,this.player,.1)
    this.inventory={tonic:3,edge:0,stamina:0,coin:14}
    this.loot=new Set()
    this.picked=new Set()
    this.discoveries=new Set([0])
    this.current=0
    this.enemies=spawnRaiders(land)
    this.oath=0;this.vision=null;this.king=wakeKing(land)
    this.hunt=0;this.drake=spawnDrake(land)
    this.locals=[]
    populate(this,captain)
    resetSociety(this)
    this.traders=this.locals.filter(m=>m.trade!=null)
    this.tailored=false;this.player.dye=0
    herds(this)
    this.step=0;this.combo=0;this.lastSwing=-10
    this.damage=0;this.recovery=0;this.hitStop=0;this.cameraKick=0
    this.guard=0;this.inCombat=false;this.target=null;this.queued=null
    this.dialog=null;this.paused=false;this.recall=null
    this.waypoint=null
    this.voiceTime=0;this.mountCd=0
    this.weather='Fair';this.clock='Amber';this.minutes=watches.Amber;this.rain=0;this.wet=.846;this.storm=.1
    this.stormRng=random(9731);this.bolt=null
    this.weatherAt=91;this.flash=0;this.thunderAt=0;this.weatherIndex=0
    this.manualHour=false;this.manualWeather=false
    this.lantern=null;this.glow=0
    this.day=1;this.sun=V(-.554,.398,-.724).normalize();this.sunTarget=this.sun.clone()
    this.env={time:10,player:this.player,horse:this.horse}
    this.autoSave=options.save!==false
    syncGate(this)
    if(this.autoSave)this.restore()
    this.ctx=this.context()
  }
  get quest(){return this.oath?oathStages[this.oath]:this.hunt?contract[this.hunt]:stages[this.step]}
  get title(){return this.oath?OATH:this.hunt?HUNT:QUEST}
  get objective(){return this.waypoint||this.quest.at}
  get remaining(){return this.enemies.filter(e=>!e.dead&&e.camp===0).length}
  get lit(){return this.lantern??(this.day<.392)}
  // Let the village and weather effects keep moving during conversations.
  get visualTime(){return this.time+this.idle}
  get ready(){return !this.paused&&!this.dialog&&!this.player.dead&&!this.rest&&!this.vision}
  get region(){return inNave(this.player)?courtName:this.current<0?'Valedorn':atlas.places[this.current][0]}
  notice(text,important=false){this.emit('notice',this.player,{text,important})}
  exert(n){
    const p=this.player
    p.stamina=max(0,p.stamina-n)
    this.recovery=.64
    if(p.stamina<.25)p.wind=true
  }
  reward(n,m){
    this.inventory.coin+=n
    this.emit('coin',m,{amount:n})
  }
  spot(area,range,m=this.player){
    return dist(area,m)<range&&Math.abs(m.y-this.world.land.floor(area.x,area.z))<3.3
  }
  saddleClear(h=this.horse){
    const p=this.player,y=h.y??this.world.land.floor(h.x,h.z)
    return Math.abs(p.y-y)<1.67&&this.world.collision.cast(
      V(p.x,p.y+1.15,p.z),V(h.x,y+1.26,h.z),.106,false)>.96
  }
  context(){
    const p=this.player
    if(p.dead)return {id:'retry',label:'Return to safety'}
    if(this.transfer||this.rest||this.vision||p.kindling)return null
    if(this.step===0&&this.spot(captain,3.51))return {id:'brief',label:'Talk to Captain Ysra'}
    if(this.step===2&&this.spot(relic,3.71))return {id:'take',label:'Take the bell clapper'}
    if(this.step===3&&this.spot(bell,4.56))return {id:'finish',label:'Restore the watch bell'}
    if(this.step===4&&!this.hunt&&this.spot(captain,3.37))return {id:'offer',label:'Ask Ysra about the drake'}
    if(this.hunt===1&&this.spot(horn,3.54)&&!(this.drake.path?.lift&&this.drake.elapsed<this.drake.path.delay+.42))return {id:'horn',label:'Sound the ward horn'}
    if(p.mounted)return {id:'dismount',label:canKindle(this)?'Dismount to light the beacon':nearSteps(p)?'Dismount to enter':'Dismount'}
    if(!this.inCombat){
      const royal=oathPrompt(this)
      if(royal)return royal
      if(insideInn(p)&&this.spot(this.host,3.496))return {id:'rest',label:'Talk to Merrin'}
      if(this.spot(captain,2.74))return {id:'talk',label:'Talk to Captain Ysra'}
      for(const v of merchants)if(this.spot(v,2.9))return {id:'trade',vendor:v,label:v.name}
      const counter=atCounter(this)
      if(counter)return counter
      for(let i=0;i<caches.length;i++)if(!this.loot.has(i)&&this.spot(point(caches[i]),2.29))return {id:'loot',slot:i,label:'Search chest'}
      if(this.step===4&&this.spot(bell,3.76))return {id:'bell',label:'Ring the watch bell'}
      if(!p.action&&!p.reach&&p.shield<.1)for(const herb of this.world.redwort){
        if(Math.abs(p.x-herb.x)>1.77||this.picked.has(herb.slot)||dist(p,herb)>1.77||Math.abs(p.y-herb.y)>.87)continue
        const clear=this.world.collision.cast(V(p.x,p.y+1.21,p.z),V(herb.x,herb.y+.64,herb.z),.086,false)
        if(clear>.986)return {id:'gather',slot:herb.slot,label:'Gather redwort'}
      }
    }
    if(!inNave(p)&&!insideInn(p)&&this.spot(this.horse,3.95)){
      if(this.saddleClear())return {id:'ride',label:'Mount Rowan'}
      if(!this.recall)return {id:'whistle',label:'Call Rowan'}
    }
    return null
  }
  speak(speaker,text,accept='Continue',callback=null,decline=null,actor=null){
    const person=actor||(speaker===captain.name?this.ysra:this.locals.find(m=>m.vendor&&m.model===speaker.split(' ')[0]))
    this.dialog={speaker,text,accept,callback,decline,person,finish:this.step===4&&speaker===captain.name&&this.visualTime===this.ringTime,elapsed:0}
    if(person&&person.captain){person.yaw=facing(person,this.player);person.look=0}
    this.emit('dialog',this.player)
  }
  choose(yes=true){
    const d=this.dialog
    if(!d||d.voice)return
    remember(this,d.person,MET)
    this.dialog=null
    if(yes)d.callback?.()
    this.emit('dismiss',this.player)
    this.ctx=this.context()
  }
  progress(next) {
    this.step=next;this.waypoint=null
    this.emit('progress',this.player,{step:next})
    this.save()
  }
  acceptBrief(){
    if(this.step===0)this.progress(this.remaining?1:2)
  }
  interact(){
    const context=this.context()
    const {player:p,horse:h}=this
    if(this.transfer)return
    if(!context){this.notice('No one within reach');return}
    const id=context.id
    if(id==='whistle')this.call()
    if(id==='ride'){
      if(this.mountCd>0)return
      beginTransfer(this,true)
      p.mounted=true;p.action=null;p.shield=0;p.vx=p.vz=0
      this.target=null;this.recall=null;h.pace=0
      this.emit('mount',h)
    }
    if(id==='dismount')this.dismount()
    if(id==='brief'){
      if(this.openBrief?.(this.ysra))return
      this.speak('Captain Ysra','The Ashen Hand stole our bell’s bronze clapper. Without it, the farms get no warning when raiders ride in. Follow the east road to the Shattered Priory. Bring it home and ring the bell yourself.', 'I’ll bring it back',()=>this.acceptBrief(),'Not yet')
    }
    if(id==='offer'){
      this.speak(captain.name,'That shadow over the belfry was Ashwing. We found a wagon burned to its axles beyond the north gate. Sound the old ward horn at Cinderfield and the drake will come to you.', 'Take the hunt',()=>acceptHunt(this),'Perhaps later')
    }
    if(id==='horn')summon(this)
    if(id==='beacon')kindle(this)
    if(id==='audience')meetRegent(this)
    if(id==='rest')hospitality(this)
    if(id==='talk'){
      this.speak('Captain Ysra',this.hunt===3?'The wind used to send the children running for cover. This morning they flew kites in the field. Lady Elowen is waiting for you up at the citadel.':this.hunt?'Mind the tail. Step out of its fire. Catch its teeth on your guard at the last instant and strike when it drops its head.':this.step===4?'Even the shepherds on Mount Rime heard you. My watch owes you its thanks.':this.step===3?'You have it! The bell is beside me. Let the whole valley hear.':'Take the east gate, then the old pilgrim road. Their captain favours an overhead cut. Step aside or parry before it falls.')
    }
    if(id==='take'){
      this.progress(3);this.emit('treasure',p)
    }
    if(id==='finish'){
      this.player.maxHp+=20;this.player.hp=this.player.maxHp
      this.inventory.tonic+=2;this.inventory.coin+=50
      recordBell(this)
      this.progress(4)
      this.ringTime=this.visualTime
      this.emit('bell',bell)
      this.speak('Captain Ysra','Listen. The farms are answering us. Take this silver, and the Hart’s Favour. So long as that bell sounds, there’s a place here for you. Mara has a favour to ask. Come find me if you’re ready to hunt a drake.', 'Ride on')
    }
    if(id==='bell'){this.ringTime=this.visualTime;this.emit('bell',bell)}
    if(id==='loot'){
      this.loot.add(context.slot);this.reward(18,p)
      this.inventory.tonic++;this.emit('treasure',p);this.notice('Found 18 silver and a redwort flask',true);this.save()
    }
    if(id==='gather'){
      const plant=this.world.redwort[context.slot]
      this.picked.add(plant.slot)
      p.reach={t:0,slot:plant.slot,yaw:facing(p,plant)-.211,offset:plant.y-p.y,distance:dist(p,plant)}
      if(this.picked.size%2)this.notice('Redwort gathered   ·   One more sprig fills a flask')
      else{this.inventory.tonic++;this.notice('Two sprigs brewed   ·   Redwort flask added',true)}
      this.emit('gather',plant,{filled:this.picked.size%2===0})
      this.save()
    }
    if(id==='browse')browse(this,context)
    if(id==='trade'){
      const v=context.vendor,key=v.goods
      const sold=key!=='tonic'&&this.inventory[key]>=2
      const cost=v.cost
      const afford=this.inventory.coin>=cost
      this.speak(v.name,sold?'You’re already wearing my finest work.':v.desc+' You have '+this.inventory.coin+' silver.',
        sold?'Farewell':afford?'Buy for '+cost+' silver':'Not enough silver',()=>{
          if(!afford||sold)return
          remember(this,this.traders.find(m=>m.trade===merchants.indexOf(v)),SALE)
        this.inventory.coin-=cost;this.inventory[key]++
          if(key==='stamina'){p.maxStamina+=15;p.stamina=p.maxStamina}
          this.emit('treasure',p)
          this.notice(key==='edge'?'Blade honed':key==='tonic'?'Redwort flask added':'Maximum stamina increased')
          this.save()
        },!sold&&afford?'Leave':null)
    }
    if(id==='retry')this.respawn()
  }
  dismount(){
    if(this.mountCd>0)return
    const {player:p,horse:h,world}=this
    for(const side of [-1,1])for(const a of [0,-.46,.46,-.91,.91]){
      const x=h.x+side*cos(h.yaw+a)*1.337,z=h.z-side*sin(h.yaw+a)*1.337
      if(!walkable(world.land,x,z)||world.collision.blocked(x,z,.416)||Math.abs(world.land.floor(x,z)-h.y)>1.21)continue
      p.x=x;p.z=z;p.mounted=false;p.pitch=p.roll=0;p.vx=p.vz=0;p.speed=0;p.action=null
      beginTransfer(this,false)
      h.pace=h.speed=0
      groundFeet(world.land,p,.1)
      if(nearSteps(h)&&Math.abs(h.x-32)<1.92&&h.z< -69.8){
        // Once the rider is on the ground, walk to the opposite rail.
        // Don't leave the horse blocking the only way out.
        const side=p.x<h.x?1:-1
        const goal={x:32+side*3.18,z:-72.68}
        this.recall={hitch:true,goal,stall:0,route:[{x:h.x+side*1.28,z:-72.11},goal]}
      }
      this.emit('dismount',p)
      return
    }
    this.notice('Ride into an open space to dismount')
  }
  call(){
    const {player:p,horse:h}=this
    if(insideInn(p)||inNave(p)){this.notice('Rowan waits outside');return}
    if(p.mounted){this.dismount();return}
    this.emit('whistle',p)
    if(dist(h,p)<2.76&&this.saddleClear()){this.emit('neigh',h);return}
    // Reserve a side of the saddle the knight can actually reach. In
    // particular, avoid stopping with a lamp or hitching post between them.
    let goal
    for(const a of [1.11,-1.11,0,2,-2,3.14,.53,-.53,1.59,-1.59,2.644,-2.644]){
      const x=p.x+sin(this.yaw+a)*2.16,z=p.z+cos(this.yaw+a)*2.16
      const candidate={x,z}
      if(walkable(this.world.land,x,z)&&!this.world.collision.blocked(x,z,.84)&&
        !inNave(candidate)&&!insideInn(candidate)&&this.saddleClear(candidate)){
        goal=candidate;break
      }
    }
    if(!goal){this.notice('Step into the open to call Rowan');return}
    let route=dist(p,h)>78?[]:this.path.find(h,goal,27000)
    if(!route.length){
      // Bring a distant mount back onto a reachable stretch beyond the camera.
      let start=goal
      for(const angle of [0,1.04,-1.04,1.57,-1.57,2.197,-2.197,3.14]){
        const a=this.yaw+angle
        const q=this.path.find(goal,{x:p.x+sin(a)*16,z:p.z+cos(a)*16},5000)
        const far=q.at(-1)
        if(!far||dist(p,far)<8.36||inNave(far)||insideInn(far)||this.world.collision.blocked(far.x,far.z,h.radius))continue
        route=q.reverse();start=far;break
      }
      h.x=start.x;h.z=start.z;h.first=true;h.y=this.world.land.floor(h.x,h.z)
    }
    const approach=route.slice(1)
    if(!approach.length||dist(approach.at(-1),goal)>.127)approach.push(goal)
    this.recall={route:approach,x:h.x,z:h.z,stall:0,goal}
  }
  tendHorse(dt){
    const {horse:h,player:p,world}=this
    let travel=0
    if(this.recall&&!this.transfer) {
      const v=this.recall
      if(v.route.length&&dist(v.route[0],h)<(v.hitch||v.route.length===1?.236:.939))v.route.shift()
      if(!v.route.length||!v.hitch&&dist(h,p)<1.89&&this.saddleClear()||v.stall>1.13) {
        if(!v.hitch&&v.stall>1.13&&(dist(h,p)>4.1||!this.saddleClear())){
          h.x=v.goal.x;h.z=v.goal.z;h.first=true
        }
        this.recall=null;this.emit('neigh',h)
      }else{
        const a=facing(h,v.route[0])
        h.yaw=turn(h.yaw,a,v.hitch?6.86:8.41,dt)
        const speed=v.hitch?2.02*smooth(-.13,.861,cos(a-h.yaw)):min(10,dist(p,h)*1.46)
        travel=move(world,h,-sin(a)*dt*speed,-cos(a)*dt*speed)
        if(travel<.021*dt)v.stall+=dt
        else v.stall=0
      }
    }
    locomotion(h,travel,dt)
    groundMount(world.land,h,dt,this.emit)
  }
  useTonic(){
    const p=this.player
    if(p.hp>=p.maxHp){this.notice('Health is full');return}
    if(!this.inventory.tonic){this.notice('Gather two wild sprigs or visit Mara');return}
    if(this.time<this.voiceTime)return
    this.voiceTime=this.time+1.19
    p.hp=min(p.maxHp,p.hp+50)
    this.inventory.tonic--;this.emit('drink',p);this.notice('Redwort restored your health')
  }
  discover(){
    let best=-1,near=Infinity
    for(let i=0;i<atlas.places.length;i++){
      const [,x,z,,r]=atlas.places[i]
      if(atlas.places[i][0]===courtName)continue
      const d=hypot(x-this.player.x,z-this.player.z)/r
      if(d<=1&&d<near){best=i;near=d}
    }
    if(insideInn(this.player))best=atlas.places.findIndex(([name])=>name===inn.name)
    if(inNave(this.player))best=atlas.places.findIndex(([name])=>name===courtName)
    this.current=best
    if(best>=0&&!this.discoveries.has(best)){
      this.discoveries.add(best)
      this.emit('place',this.player,{name:this.region})
      this.save()
    }
    if(this.waypoint&&dist(this.player,this.waypoint)<3.5){this.waypoint=null;this.notice('Waypoint reached')}
  }
  changeWeather(value,manual=true){
    this.manualWeather=manual
    this.weather=value;this.weatherAt=this.time+66
    this.emit('weather',this.player,{name:value})
    if(manual)this.notice(localWeather(this.player,value)||({Fair:'Clear skies',Mist:'Valley mist',Rain:'Rainfall',Storm:'Thunderstorm'})[value])
  }
  resumeCycle(){
    this.manualWeather=false
    this.manualHour=false
    this.weatherIndex=['Fair','Mist','Rain','Storm'].indexOf(this.weather)
    this.weatherAt=this.time+26
  }
  changeHour(hour,manual=true){
    this.clock=hour
    this.manualHour=manual
    this.minutes=watches[hour]
    sunAt(this.minutes,this.sunTarget)
    if(manual)this.notice(hour==='Amber'?'Late afternoon':hour)
  }
  atmosphere(dt){
    if(!this.manualWeather&&this.time>=this.weatherAt){
      this.weatherIndex=(this.weatherIndex+1)%5
      this.changeWeather(['Fair','Mist','Rain','Storm','Fair'][this.weatherIndex],false)
    }
    const wind={Fair:.037,Mist:.51,Rain:.737,Storm:.99}[this.weather]
    const drops={Fair:0,Mist:.017,Rain:.653,Storm:1}[this.weather]
    const k=this.manualWeather?1.715:.19
    this.storm=damp(this.storm,wind,k,dt)
    this.rain=damp(this.rain,drops,k,dt)
    this.wet=damp(this.wet,drops>.2?.986:.539,drops>.2?.084:.00331,dt)
    if(this.storm>.85&&this.time>this.thunderAt)discharge(this)
    this.flash=this.bolt?flashCurve(this.time-this.bolt.start):0
    this.env.bolt=this.bolt?.target
    const targetDay=advanceHour(this,dt)
    this.sun.lerp(this.sunTarget,1-Math.exp(-dt*2.16)).normalize()
    this.day=damp(this.day,targetDay,2.77,dt)
    if(this.lantern===(this.day<.392))this.lantern=null
    this.glow=damp(this.glow,this.lit?1:0,8.31,dt)
    Object.assign(this.env,{rain:this.rain,wet:this.wet,storm:this.storm,day:this.day,flash:this.flash,sun:this.sun,
      time:this.visualTime+10,damage:this.damage,exposure:1.034+.19*this.storm+.36*(1-this.day)})
  }
  tick(input,dt,yaw){
    this.yaw=yaw
    if(this.dialog){
      this.dialog.elapsed+=dt
      this.idle+=dt
      this.env.time=this.visualTime+10
      // The scene sent to a caller stays true until the dialogue closes.
      // Faces, cloth, breathing and rain still use visualTime.
      if(this.dialog.voice)return
      updateDrake(this,dt)
      this.updateCrowd(dt)
      this.updateHerds(dt)
      if(input.hit('escape'))this.choose(!this.dialog.decline)
      else if(input.hit('enter')||input.hit('use')||input.hit('dodge'))this.choose()
      return
    }
    if(this.paused)return
    this.time+=dt
    if(this.rest){morning(this,dt);return}
    this.atmosphere(dt)
    if(this.oath>=5)syncGate(this)
    const p=this.player
    if(this.hitStop>0){
      this.hitStop-=dt
      dt*=.173
    }
    this.mountCd=max(0,this.mountCd-dt)
    this.damage=damp(this.damage,0,3.88,dt)
    if(p.dead){
      p.deadTime+=dt
      if(p.deadTime>.44&&(input.hit('enter')||input.hit('use')))this.respawn()
      return
    }
    if(advanceFilm(this,input,dt)){
      if(!p.mounted)this.tendHorse(dt)
      this.updateCrowd(dt);this.updateHerds(dt)
      return
    }
    if(input.hit('lantern')){
      this.lantern=!this.lit
      this.emit('lamp',p)
      this.notice(this.lit?'Lantern lit':'Lantern out')
    }
    if(input.hit('weather')){
      const states=['Fair','Mist','Rain','Storm']
      this.changeWeather(states[(states.indexOf(this.weather)+1)%4])
    }
    if(input.hit('hour')){
      const hours=['Amber','Dusk','Moonrise','Noon']
      this.changeHour(this.clock==='Dawn'?'Noon':hours[(hours.indexOf(this.clock)+1)%4])
    }
    if(!p.kindling&&(input.hit('use')||input.hit('enter')))this.interact()
    if(this.dialog)return
    if(tendSignal(this,dt)){
      if(!p.kindling&&this.oath===4&&!this.king.visible)beginWatch(this)
      this.tendHorse(dt)
      this.updateCrowd(dt);this.updateHerds(dt)
      return
    }
    if(input.hit('call'))this.call()
    if(input.hit('tonic'))this.useTonic()
    combatInput(this,input,dt)
    if(this.vision)return
    this.weapon(input,dt)
    movePlayer(this,input,dt)
    if(p.reach){
      const reach=p.reach
      const patch=this.world.redwort[reach.slot]
      if(reach.t<.324&&reach.t+dt>=.324)this.emit('petals',patch)
      reach.t+=dt
      reach.distance=dist(p,patch)
      reach.offset=patch.y-p.y
      if(p.action||p.mounted||p.shield>.12||reach.t>.721)p.reach=null
      else if(reach.t<.41&&!input.down('forward')&&!input.down('back')&&!input.down('left')&&!input.down('right'))p.yaw=turn(p.yaw,reach.yaw,15,dt)
    }
    if(!p.mounted)this.tendHorse(dt)
    if(this.transfer)frameTransfer(this,dt)
    raiders(this,dt)
    updateDrake(this,dt)
    kingStep(this,dt)
    this.updateCrowd(dt)
    this.updateHerds(dt)
    if(this.step===1&&!this.remaining)this.progress(2)
    this.recovery=max(0,this.recovery-dt)
    if(this.recovery===0)p.stamina=min(p.maxStamina,p.stamina+dt*(p.shield>.2?9.4:23.4))
    if(p.stamina>19)p.wind=false
    if(!this.inCombat&&p.hp>0&&this.damage<.01)p.hp=min(p.maxHp,p.hp+dt*.89)
    this.discover()
    this.ctx=this.context()
  }
  weapon(input,dt){
    const p=this.player
    const danger=p.action?.type==='strike'||p.action?.type==='heavy'||input.down('guard')||this.inCombat
    const hall=insideInn(p)||inNave(p)
    const toggle=input.hit('sheathe')&&!p.action&&!this.transfer
    const prev=p.stowed
    if(danger)p.stowed=false
    else if(toggle)p.stowed=!p.stowed
    else if(hall&&!this.inHall&&this.time-this.lastSwing>3)p.stowed=true
    if(prev!==p.stowed)this.emit('sword',p,{draw:!p.stowed})
    this.inHall=hall
    p.sheath=clamp(p.sheath+dt*(p.stowed?1.276:danger?-7.61:-1.577),0,1)
  }
  warp(x,z,yaw=0,horseNearby=true) {
    const {world,player:p,horse:h}=this
    p.x=x;p.z=z;p.yaw=yaw;p.speed=0;p.vx=p.vz=p.moving=0
    p.mounted=false;p.action=p.reach=p.kindling=null;this.target=null;this.recall=null;this.queued=null
    this.mountCd=0;this.transfer=null
    p.guardTime=p.tapUntil=p.shield=0
    groundFeet(world.land,p,1.)
    if(horseNearby){
      for(const [dx,dz] of [[2.44,-1.99],[-2.48,-1.47],[2.35,1.66],[-1.65,2.41],[-3,0],[0,3]]){
        const a=x+dx,b=z+dz
        if(!walkable(world.land,a,b)||world.collision.blocked(a,b,.78))continue
        h.x=a;h.z=b;h.yaw=yaw-.82;h.pace=0;h.first=true
        groundMount(world.land,h,.1);break
      }
    }
    this.emit('warp',p)
    this.ctx=this.context()
  }
  respawn(){
    const p=this.player
    if(this.oath===4)resetWatch(this,true)
    else if(this.hunt===2){
      resetHunt(this)
      this.warp(29.1,-124.05,-.41)
    }else this.warp(this.step===1?129:-2,this.step===1?-22:16,this.step===1?-1.:0)
    p.hp=p.maxHp;p.stamina=p.maxStamina;p.dead=false;p.deadTime=0;p.wind=false;p.shield=0
    this.damage=0;this.inCombat=false;this.inventory.tonic=Math.max(1,this.inventory.tonic)
    for(const e of this.enemies)if(!e.dead){e.hp=e.maxHp;e.action=null;e.x=e.home.x;e.z=e.home.z;e.pursuit=0}
    this.ctx=this.context()
    this.emit('revive',p)
    this.save()
  }
  save(){
    if(!this.autoSave||this.player.dead)return false
    const p=this.player
    const data={society:savedSociety(this),step:this.step,oath:this.oath===4?3:this.oath,hunt:this.hunt===2?1:this.hunt,inventory:this.inventory,picked:[...this.picked],loot:[...this.loot],discovered:[...this.discoveries],
      dead:this.enemies.filter(e=>e.dead).map(e=>e.id),at:[p.x,p.z,p.yaw],horse:[this.horse.x,this.horse.z,this.horse.yaw],
      dye:this.tailored?p.dye:null,mounted:p.mounted,stowed:p.stowed,lantern:this.lantern,vital:[p.hp,p.stamina],waypoint:this.waypoint,
      sky:{hour:this.clock,minutes:this.minutes,weather:this.weather,hourFixed:this.manualHour,weatherFixed:this.manualWeather,
        next:this.weatherAt-this.time,index:this.weatherIndex,rain:this.rain,wet:this.wet,storm:this.storm}}
    try{localStorage.setItem(SAVE,JSON.stringify(data));this.emit('saved',p);return true}catch{return false}
  }
  restore(){
    let data
    try{data=JSON.parse(localStorage.getItem(SAVE))}catch{return}
    // Validate the whole record first. A damaged save must not partially
    // mutate the starting inventory, the combat encounters or the camera.
    const int=(n,limit)=>Number.isSafeInteger(n)&&n>=0&&n<=limit
    const ids=(list,n)=>Array.isArray(list)&&list.length<=n&&list.every(i=>int(i,n-1))
    const coord=n=>Number.isFinite(n)&&Math.abs(n)<=443
    const pose=a=>Array.isArray(a)&&a.length===3&&coord(a[0])&&coord(a[1])&&Number.isFinite(a[2])
    const inv=data?.inventory
    if(!data||!int(data.step,stages.length-1)||!inv||!int(inv.edge,2)||!int(inv.stamina,2)||
       !int(inv.coin,1e6)||!int(inv.tonic,1e4)||!pose(data.at)||!pose(data.horse)||
       !ids(data.picked??[],this.world.redwort.length)||!ids(data.loot,caches.length)||!ids(data.dead,this.enemies.length)||!ids(data.discovered,atlas.places.length))return
    const {world,player:p,horse:h}=this
    const occupy=([x,z,yaw],radius)=>{
      const open=walkable(world.land,x,z)&&!world.collision.blocked(x,z,radius)
      const loc=open?{x,z}:this.path.nearest({x,z},18)
      return loc&&{...loc,yaw:wrap(yaw)}
    }
    const mounted=data.mounted===true
    const hunt=data.step===4&&[1,3].includes(data.hunt)?data.hunt:0
    const chapter=hunt===3&&[1,2,3,5,6].includes(data.oath)?data.oath:0
    // A traveller can save directly beneath the open gate.
    syncGate(this,chapter)
    const at=occupy(data.at,mounted?.64:.32)
    if(!at){syncGate(this);return}
    const mount=mounted?at:occupy(data.horse,.64)
    this.step=data.step
    this.hunt=hunt;this.oath=chapter
    resetSociety(this,data.society)
    this.tailored=int(data.dye,fabrics(this).length-1)
    p.dye=this.tailored?data.dye:0
    if(this.hunt===1)holdingPose(this.drake,-.533)
    if(this.hunt===3)Object.assign(this.drake,{hp:0,dead:true,deadTime:90,state:'dead'})
    this.inventory={tonic:inv.tonic,edge:inv.edge,stamina:inv.stamina,coin:inv.coin}
    this.picked=new Set(data.picked||[])
    this.loot=new Set(data.loot);this.discoveries=new Set(data.discovered)
    p.maxHp=this.step===4?120:100
    p.maxStamina=100+this.inventory.stamina*15
    const value=(v,fallback,lo=0,hi=1)=>Number.isFinite(v)?clamp(v,lo,hi):fallback
    p.hp=value(data.vital?.[0],p.maxHp,1,p.maxHp)
    p.stamina=value(data.vital?.[1],p.maxStamina,0,p.maxStamina)
    p.wind=p.stamina<1
    for(const e of this.enemies)if(data.dead.includes(e.id)){e.dead=true;e.hp=0;e.deadTime=90}
    const mark=data.waypoint
    if(mark&&coord(mark.x)&&coord(mark.z)){
      const name=atlas.places.find(([s])=>s===mark.name)?.[0]||'Custom marker'
      this.waypoint={x:mark.x,z:mark.z,name}
    }
    const sky=data.sky
    if(sky&&['Amber','Dusk','Moonrise','Noon','Dawn'].includes(sky.hour)&&['Fair','Mist','Rain','Storm'].includes(sky.weather)){
      this.changeHour(sky.hour,false);this.manualHour=!!sky.hourFixed
      this.weather=sky.weather;this.manualWeather=!!sky.weatherFixed
      this.weatherIndex=int(sky.index,4)?sky.index:0
      this.weatherAt=value(sky.next,66,1,91)
      this.rain=value(sky.rain,0);this.wet=value(sky.wet,.846);this.storm=value(sky.storm,.1)
      this.minutes=value(sky.minutes,watches[this.clock],0,1439.99999)
      this.day=sunAt(this.minutes,this.sunTarget)
      this.sun.copy(this.sunTarget)
      this.thunderAt=7.1
    }
    const opening=dist(at,{x:atlas.start[0],z:atlas.start[1]})<.08&&!this.step&&!mounted
    if(!opening)this.warp(at.x,at.z,at.yaw,!mount)
    if(mount){
      h.x=mount.x;h.z=mount.z;h.yaw=mount.yaw
      groundMount(world.land,h,1)
    }
    p.mounted=mounted
    this.lantern=typeof data.lantern==='boolean'?data.lantern:null
    this.glow=Number(this.lit)
    p.stowed=data.stowed===true
    p.sheath=Number(p.stowed)
    if(!opening){
      this.yaw=at.yaw
      this.resumed=true
    }
  }
}
