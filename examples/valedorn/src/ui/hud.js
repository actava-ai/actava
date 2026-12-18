import {Conversation} from '../voice/panel.js'
import {localWeather} from '../world/snowfall.js'
import {Photo} from './photo.js'
import {padHints,padKey,prompt} from './controller.js'
import {Vector3} from 'three'
import {PI,sin,cos,dist,facing,clamp,damp,lerp,wrap,V} from '../math.js'
import {OATH} from '../game/oath.js'
import {HUNT,horn} from '../game/drake.js'
import {QUEST,stages,captain,challenges,bell} from '../game/adventure.js'
import {icon,knot,mouse,crest} from './ornament.js'
import {vitals,hints} from './vitals.js'
import {Charts} from './chart.js'
import {Book} from './journal.js'
import './style.css'

const by=id=>document.getElementById(id)
const say=(node,text)=>{if(node.textContent!==text)node.textContent=text}
const html=(node,value)=>{if(node.innerHTML!==value)node.innerHTML=value}
const show=(node,visible)=>{if(node.hidden===!!visible)node.hidden=!visible}
const position=(element,x,y)=>element.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
const zero=V()
const key=t=>'<kbd>'+t+'</kbd>'
const textName=s=>s==='Fair'?'Clear':s==='Rain'?'Rainfall':s
const tutorial=[
  [['W A S D','Move'],['Shift','Sprint'],['M','Map'],['Tab','Journal']],
  [['J','Strike'],['Q','Guard'],['Space','Dodge'],['V','Lock on']],
  [['W A S D','Ride'],['Shift','Gallop'],['H','Dismount'],['M','Map']],
  [['H','Call Rowan'],['M','Map'],['Tab','Journal'],['/','Controls']]
]
const targets=['Approach','Engage','Recover','Restore','Completed']
import {timeText} from '../game/daylight.js'
export class HUD {
  constructor(opts){
    Object.assign(this,opts)
    const g=this.game
    this.hidden=false
    this.root=by('interface')
    this.root.innerHTML=`
      <div id="live">
        <div class="burn"></div>
        <div id="upper-left">
          <div id="vital-wrap">${vitals()}<div id="numbers"><span></span></div></div>
          <button id="quest" aria-label="Open quest log">${icon('quest')}<span><b></b><span class="goal"></span><small></small></span></button>
        </div>
        <button id="compass" aria-label="View map">
          <canvas id="minimap"></canvas>
          <span id="district"></span>
          <span id="conditions"></span>
        </button>
        <div id="guide"><div><i></i><span></span>${icon('quest')}</div></div>
        <div id="targets"></div>
        <div id="boss" hidden>
          <div>${icon('drake')}<b>Ashwing</b>${icon('drake')}</div>
          <div class="boss-vital"><i></i></div>
          <span></span>
        </div>
        <div id="area" class="announcement"></div>
        <div id="notice" role="status"></div>
        <div id="interact"><button>${key('E')}<span></span></button></div>
        <button id="quick" aria-label="View inventory">${hints()}</button>
        <div id="tips"></div>
        <div id="saves">${icon('knight')}<span>Saved</span></div>
      </div>
      <div id="watch" hidden><p><small>Osric</small><span></span></p><button></button></div>
      <div id="talk" hidden></div>
      <div id="fallen" hidden></div>
      <section id="book" role="dialog" aria-label="Valedorn" hidden></section>
      <div id="rest" aria-hidden="true"></div>
      <div id="stats" hidden></div>`
    this.parts=Object.fromEntries(['live','hp','st','numbers','quest','compass','minimap','district','conditions','guide','targets','area','boss','notice','interact','quick','tips','watch','talk','fallen','book','stats','saves'].map(k=>[k,by(k)]))
    const ui=this.parts
    ui.watch.querySelector('button').onclick=()=>this.input.tap('use')
    this.chart=new Charts(g,ui.minimap,this.paper)
    this.menu=new Book(this)
    this.photo=new Photo(this)
    this.voice=new Conversation(this)
    this.foes=g.enemies.map(e=>{
      const el=document.createElement('div')
      el.className='enemy';el.innerHTML='<div><i></i><span>'+e.name+'</span><div class="enemy-hp"><b></b></div></div>'
      el.hidden=true
      ui.targets.appendChild(el)
      return {e,el,bar:el.querySelector('b'),tag:el.querySelector('span')}
    })
    ui.quest.onclick=()=>this.menu.open('journal')
    ui.compass.onclick=()=>this.menu.open('map')
    ui.quick.onclick=()=>this.menu.open('pack')
    ui.interact.querySelector('button').onclick=()=>{this.audio?.wake();this.input.tap('use')}
    ui.tips.onclick=e=>{
      const hit=e.target.closest('button')
      if(hit)this.menu.open(hit.dataset.action)
    }
    this.fpsTimer=0
    this.values={}
    this.proj=new Vector3()
    this.hints=-1
    this.mark=null
    this.messages=[]
    this.questState=-1
    this.firstRegion=g.region
    this.wasDead=false
    this.cool=0
    this.toastAt=0
    this.since=0
    this.start=-1
    const resize=()=>{
      this.uiScale=clamp(Math.min(innerWidth/1400,innerHeight/788),.682,1.36)
      this.root.style.setProperty('--hud',this.uiScale)
    }
    addEventListener('resize',resize);resize()
    this.stats=false
    this.autoStats=[]
    this.quiet=-1
    this.menu.apply()
    this.render(.016,[])
  }
  shortcut(keys,dt){
    const g=this.game
    if(this.voice.active){this.voice.control(keys);return}
    if(this.padMode!==keys.usingPad){
      this.padMode=keys.usingPad
      this.root.classList.toggle('pad',this.padMode)
      this.hints=-1
      this.parts.interact.querySelector('kbd').outerHTML=prompt(keys,'E')
      this.parts.quick.querySelector('kbd').outerHTML=prompt(keys,'R')
      if(g.dialog)this.conversation=null
      if(g.player.dead)this.wasDead=false
      if(this.menu.page&&this.menu.padStyle!==this.padMode){
        const previous=this.menu.page
        const p=this.chart
        const zoom=p.zoom,center=p.center
        const pressed=new Set(keys.edges)
        this.menu.open(previous)
        if(previous==='map'){p.zoom=zoom;p.center=center;p.full()}
        for(const key of pressed)keys.tap(key)
      }
    }
    if(this.photo.active){this.photo.update(keys,dt);return}
    if(keys.hit('system')){this.voice.open(null);return}
    if(keys.hit('speak')){this.voice.openResident();return}
    if(keys.hit('photo')){this.photo.open();return}
    if(keys.hit('stats')){
      this.stats=!this.stats
      this.engine.timer.enabled=this.stats
    }
    if(keys.hit('mute')){
      this.menu.settings.muted=!this.menu.settings.muted
      this.menu.apply()
      this.notify(this.menu.settings.muted?'Sound off':'Sound on')
      if(this.menu.page==='settings')this.menu.open('settings')
    }
    if(!g.dialog&&!g.player.dead){
      if(keys.hit('hide'))this.hidden=!this.hidden
      for(const k of ['journal','map','pack','help','pause']){
        if(keys.hit(k)){
          if(this.menu.page===k)this.menu.close()
          else this.menu.open(k)
          return
        }
      }
      if(keys.hit('escape')){
        if(this.menu.page)this.menu.back()
        else this.menu.open('pause')
        return
      }
      if(this.menu.page)this.menu.control(keys,dt)
    }else if(g.dialog&&keys.hit('two')){
      keys.consume('two')
      g.choose(false)
    }else if(g.dialog&&keys.hit('one'))keys.tap('use')
  }
  notify(text,important=false){
    const el=this.parts.notice
    el.textContent=text
    el.classList.toggle('important',important)
    el.classList.add('shown')
    this.toastAt=this.game.time+(important?4.43:2.437)
  }
  announce(first,name,style=''){
    const el=this.parts.area
    el.innerHTML='<small>'+first+'</small><strong>'+name+'</strong>'+knot
    el.className='announcement '+style
    void el.offsetWidth
    el.classList.add('reveal')
    this.lastAnnounce=this.game.time
  }
  handle(e){
    const g=this.game
    if(e.type==='rest'){
      by('rest').animate([{opacity:0},{opacity:1,offset:.28},{opacity:1,offset:.49},{opacity:0}],{duration:1320,easing:'ease-in-out'})
    }
    if(e.type==='notice')this.notify(e.text,e.important)
    if(e.type==='hunt'||e.type==='slain'){
      const done=e.type==='slain'
      this.pending=[done?'Hunt complete':'Hunt accepted',HUNT]
      this.nextObjective=done?'Embersteel  ·  +8 sword damage   ·   85 silver':null
      if(done)this.invitation=g.time+6.19
      this.chart.routeAt=-20
    }
    if(e.type==='oath'){
      const done=e.stage===6
      this.pending=e.stage===4?null:e.stage===2||e.stage===3?['Beacon lit   ·   '+(e.stage-1)+' of 3',g.world.beacons[e.stage-2].name]:
        [done?'Quest complete':e.stage===1?'Quest accepted':'Quest updated',OATH]
      this.nextObjective=done?'Royal livery  ·  110 silver  ·  +8 health on parry':null
      this.chart.routeAt=-20
    }
    if(e.type==='horn'||e.type==='rising'){
      this.parts.area.classList.remove('reveal')
      this.pending=this.nextObjective=null
      this.toastAt=0
    }
    if(e.type==='retreat'){this.chart.routeAt=-20;this.pending=null}
    if(e.type==='progress'){
      this.pending=[e.step===4?'Quest complete':'Quest updated',QUEST]
      this.nextObjective=e.step===4?'Hart’s Favour  ·  +20 health   ·   50 silver   ·   2 redwort flasks':null
      this.chart.routeAt=-20
    }
    if(e.type==='place'&&!this.pending&&g.time-(this.lastAnnounce??-20)>5.6&&!g.inCombat){
      this.announce('Valedorn',e.name)
    }
    if(e.type==='parry')this.notify(e.gain>.01?'Parry  ·  +'+Math.ceil(e.gain)+' health':'Parry  ·  Strike now')
    if(e.type==='coin'&&g.inCombat)this.notify('+'+e.amount+' silver')
    if(e.type==='defeat'&&g.step===1&&g.remaining)this.notify(g.remaining+' of 3 raiders remain')
    if(e.type==='revive')this.notify('Returned to safety')
    if(e.type==='saved')this.savedAt=g.time
    if(e.type==='dialog'||e.type==='fallen'){
      this.input.unlock()
      this.input.clear()
    }
  }
  bar(id,value){
    value=clamp(value,0,1)
    if(value===this.values[id])return
    const width=id==='hp'?292:230
    this.parts[id].setAttribute('width',value*width)
    const lag=by(id+'-lag')
    lag.style.transition=value<this.values[id]?'width .56s .16s':'none'
    lag.setAttribute('width',value*width)
    this.values[id]=value
  }
  tracker(){
    const {game:g,parts:ui}=this,p=g.player
    const quest=g.quest
    const pin=g.waypoint
    const at=g.objective
    const relevant=g.step<4||g.hunt===1||g.oath>0&&g.oath<6&&g.oath!==4||pin
    show(ui.quest,!!relevant)
    if(!relevant){show(ui.guide,false);return}
    const other=g.step===1&&g.remaining<3?'  ·  '+(3-g.remaining)+' / 3':''
    const state=g.step+'-'+g.hunt+'-'+g.oath+':'+pin?.name+other
    if(this.questState!==state){
      this.questState=state
      ui.quest.classList.toggle('pin',!!pin)
      say(ui.quest.querySelector('b'),pin?'Waypoint':g.title)
      say(ui.quest.querySelector('.goal'),pin?pin.name:quest.title+other)
    }
    const d=Math.round(dist(p,at))
    const sub=ui.quest.querySelector('small')
    say(sub,d>=10?d+' m':'Nearby')
    const v=ui.guide
    const visible=this.menu.settings.guide&&(!g.inCombat||g.step!==1)
    show(v,visible&&d>2)
    if(!visible||d<=2)return
    const a=this.place(at,at===bell?5.33:at===captain?2.44:at===horn?3.12:2.24)
    const b=v.firstElementChild
    const text=b.querySelector('span')
    const width=innerWidth,height=innerHeight
    const clip=height*.15
    let x=a.x,y=a.y
    const behind=a.z>1||a.z<0
    let bearing=0
    if(behind||x<38||x>width-38||y<.083*height||y>height-114){
      const nx=(behind?-1:1)*(x-width*.5)
      const ny=behind?height*.45:clamp(y-height*.5,-height,height)
      bearing=Math.atan2(ny,nx)+Math.PI*.5
      const scale=Math.min((width*.5-41)/(Math.abs(nx)||1),(height*.5-clip)/(Math.abs(ny)||1))
      x=nx*scale+width*.5;y=ny*scale+height*.5
      if(y<height*.33&&x>width*.787)y=height*.354
      if(y<height*.23&&x<width*.28)y=height*.252
      b.classList.add('edge')
      b.style.setProperty('--angle',bearing+'rad')
    }else b.classList.remove('edge')
    v.classList.toggle('pin',!!pin)
    position(v,x,y)
    const dd=Math.round(dist(p,at))
    say(text,dd>7?dd+' m':'')
    b.classList.toggle('near',d<14)
  }
  place(at,h){
    const p=this.proj.set(at.x,(at.y??this.game.world.land.floor(at.x,at.z))+h,at.z).project(this.view)
    p.x=(p.x+1)*innerWidth*.5
    p.y=(1-p.y)*innerHeight*.5
    return p
  }
  enemyMarks(){
    const {game:g}=this,p=g.player
    const boss=this.parts.boss
    const king=g.oath===4&&g.king.visible&&!g.vision
    show(boss,g.hunt===2||king)
    if(g.hunt===2||king){
      const m=king?g.king:g.drake
      if(this.boss!==m){
        this.boss=m
        const sigil=icon(king?'crown':'drake')
        boss.firstElementChild.innerHTML=sigil+'<b>'+(king?'Osric · The White King':'Ashwing')+'</b>'+sigil
        boss.classList.toggle('king',king)
      }
      boss.querySelector('i').style.transform='scaleX('+clamp(m.hp/m.maxHp,0,1)+')'
      boss.classList.toggle('enraged',m.angry)
      boss.classList.toggle('exposed',m.state==='dazed'||m.state==='stagger')
      const speed=m.angry?1.136:1
      const near=king?m.windup:m.state==='bite'&&m.elapsed*speed>.464||m.state==='tail'&&m.elapsed*speed>.657
      boss.classList.toggle('urgent',near)
      const clash=king&&m.wave&&!m.wave.passed
      say(boss.lastElementChild,clash?'Roll through the ice':m.tell)
    }
    for(const {e,el,bar,tag} of this.foes){
      if(e.dead||dist(e,p)>19.4){
        show(el,false);continue
      }
      const a=this.place(e,(e.leader?2.358:2.19)*e.scale)
      const windup=e.action?.type==='cleave'&&!e.action.connected
      const visible=a.z>0&&a.z<1&&a.x>42&&a.x<innerWidth-42&&a.y>51&&a.y<innerHeight-3
      const incoming=windup&&!visible&&dist(e,p)<3.62
      show(el,visible||incoming)
      if(!visible&&!incoming)continue
      el.classList.toggle('away',incoming)
      el.classList.toggle('windup',windup)
      el.classList.toggle('urgent',windup&&e.action.contact*e.action.duration-e.action.t<.259)
      if(incoming){
        // Projection reverses when a foe crosses behind the eye. Use the
        // player's bearing instead and keep the chevron inside the frame.
        const azimuth=wrap(this.follow.currentYaw-facing(p,e))
        el.style.setProperty('--azimuth',azimuth+'rad')
        position(el,innerWidth*(.5+.376*sin(azimuth)),innerHeight*(.53-.329*cos(azimuth)))
        continue
      }
      position(el,a.x,a.y)
      bar.style.width=clamp(e.hp/e.maxHp*100,0,100)+'%'
      el.classList.toggle('leader',!!e.leader)
      el.classList.toggle('locked',g.target===e)
      show(tag,g.target===e||e.leader)
    }
  }
  controls(){
    const {game:g,parts:ui}=this,p=g.player
    const context=g.ctx
    const hint=g.inCombat?1:p.mounted?2:g.time<36?0:3
    const lock=hint===1&&g.target?(g.target.role==='raider'?2:1):0
    if(this.hints!==hint||this.lockHint!==lock){
      this.hints=hint
      this.lockHint=lock
      let rows=(this.padMode?padHints:tutorial)[hint]
      if(lock){
        rows=[...rows.slice(0,3),[this.padMode?'LT':'V','Release lock']]
        if(lock===2)rows.push([this.padMode?'RS ← →':'[ ]','Switch target'])
      }
      ui.tips.innerHTML=rows.map(([k,v])=>{
        const action=({'M':'map','Tab':'journal','/':'help'})[k]
        const label='<span>'+v+'</span> '+(this.padMode?padKey(k):k.includes(' ')?'<kbd class="keys">'+k+'</kbd>':key(k))
        return action?'<button data-action="'+action+'">'+label+'</button>':'<div>'+label+'</div>'
      }).join('')
    }
    ui.tips.classList.toggle('lean',g.time>21&&!g.inCombat)
    show(ui.tips,this.menu.settings.hints)
    if(context)say(ui.interact.querySelector('span'),context.label)
    show(ui.interact,!!context&&(!p.mounted||context.id!=='dismount')&&!p.dead)
    const doses=ui.quick.querySelector('.dose')
    say(doses,String(g.inventory.tonic))
    ui.quick.classList.toggle('empty',!g.inventory.tonic)
  }

  dialogue(){
    const {game:g,parts:ui}=this
    const shot=g.vision
    show(ui.watch,!!shot&&!this.hidden&&!this.menu.page&&!this.photo.active)
    if(shot){
      if(shot!==this.film||this.skipPad!==this.padMode){
        this.film=shot;this.skipPad=this.padMode
        const text=shot.mode==='rising'?'Nine winters. Whose hand carries the fire?':'Tell Elowen I kept the ring.'
        say(ui.watch.querySelector('span'),text)
        ui.watch.querySelector('button').innerHTML=prompt(this.input,'E')+' Skip'
      }
      ui.watch.classList.toggle('speak',shot.t>.809&&shot.t<shot.length-.439)
    }
    const d=g.dialog?.voice?null:g.dialog
    if(this.conversation!==d){
      this.conversation=d
      show(ui.talk,!!d)
      if(d){
        ui.talk.innerHTML='<div class="letters"><small>'+d.speaker+'</small><p>'+d.text+'</p>'+
          '<div class="options"><button class="gold" id="yes">'+prompt(this.input,'E')+d.accept+'</button>'+
          (d.decline?'<button id="no">'+prompt(this.input,'Esc')+d.decline+'</button>':'')+'</div></div>'
        by('yes').onclick=()=>{g.choose(true);this.input.clear()}
        if(by('no'))by('no').onclick=()=>{g.choose(false);this.input.clear()}
      }else if(!this.voice.active)this.input.canvas.focus({preventScroll:true})
    }
    if(g.player.dead!==this.wasDead){
      this.wasDead=g.player.dead
      show(ui.fallen,this.wasDead)
      if(this.wasDead){
        ui.fallen.innerHTML='<div>'+crest+'<h2>Fallen in battle</h2>'+knot+'<p>The watch will see you back to safety.</p><button class="gold">'+prompt(this.input,'E')+'Return to the road</button></div>'
        ui.fallen.querySelector('button').onclick=()=>g.respawn()
      }
    }
  }
  render(dt,times){
    const {game:g,parts:ui,engine:e}=this,p=g.player
    this.dialogue()
    const playing=!this.photo.active&&!this.hidden&&!this.menu.page&&!g.dialog&&!p.dead&&!g.vision
    show(ui.live,playing)
    show(ui.stats,this.stats&&!this.photo.active)
    if(this.stats&&times.length&&(this.fpsTimer-=dt)<0){
      this.fpsTimer=.33
      const data=times.slice(-90),fps=Math.round(data.length*1000/data.reduce((a,b)=>a+b,0))
      say(ui.stats,'WebGPU   '+fps+' fps   '+e.width+' × '+e.height+'   '+(e.stats.triangles/1e6).toFixed(2)+' M triangles'+(e.timer.last?'    GPU '+e.timer.last.span.toFixed(1)+' ms':''))
    }
    if(this.menu.page==='map'&&(this.chart.canvas.clientWidth!==this.chart.w||this.chart.canvas.clientHeight!==this.chart.h))this.chart.full()
    if(!playing)return
    if(!this.view.projectionMatrix?.elements[0])return
    this.bar('hp',p.hp/p.maxHp);this.bar('st',p.stamina/p.maxStamina)
    ui.st.classList.toggle('low',p.wind)
    say(ui.numbers.firstElementChild,Math.ceil(p.hp)+' / '+p.maxHp)
    show(ui.numbers,g.inCombat||p.hp<p.maxHp-.99)
    this.chart.compass(this.follow.currentYaw,dt)
    this.tracker()
    this.controls()
    this.voice.prompts()
    this.enemyMarks()
    const place=g.region
    say(ui.district,place)
    const snowy=localWeather(g.player,g.weather)
    const conditions=snowy||textName(g.weather)
    const label=conditions+Math.floor(g.minutes)
    if(label!==this.condition){
      this.condition=label
      ui.conditions.innerHTML=icon(snowy?'snow':g.rain>.14||['Storm','Rain'].includes(g.weather)?'rain':g.clock==='Moonrise'?'moon':'sun')+'<span>'+timeText(g.minutes)+'<i>·</i>'+conditions+'</span>'
    }
    if(this.invitation&&g.time>this.invitation){
      this.invitation=0
      if(!g.oath)this.notify('An invitation from Elowen  ·  Open the quest journal',true)
    }
    if(this.pending){
      this.announce(...this.pending)
      this.pending=null
      if(this.nextObjective){this.notify(this.nextObjective,true);this.nextObjective=null}
    }
    if(g.time>=this.toastAt)ui.notice.classList.remove('shown')
    const justSaved=this.savedAt!==undefined&&g.time-this.savedAt<1.37
    ui.saves.classList.toggle('saving',justSaved)
  }
}
