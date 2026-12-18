import {nearbyWords} from '../game/overheard.js'
import {focusedResident,scenePacket,decideBread,remember,MET,CARRIED} from '../game/society.js'
import {residents,runners} from './people.js'
import {sceneFor} from './scene.js'
import {facing,dist,V} from '../math.js'
import {knot} from '../ui/ornament.js'
import './voice.css'

const mic='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></g></svg>'
const sigil='<svg viewBox="0 0 80 80" aria-hidden="true"><g fill="none" stroke="currentColor"><path d="M40 1 79 40 40 79 1 40Z M40 7 73 40 40 73 7 40Z"/><circle cx="40" cy="40" r="19"/><path d="M40 10v60M10 40h60" opacity=".45"/><path d="M23 23 57 57M23 57 57 23" opacity=".3"/></g><path fill="currentColor" d="m40 12 4 23 16 5-16 5-4 23-4-23-16-5 16-5Z"/><path fill="#3a270f" d="m40 31 4 9-4 9-4-9Z"/></svg>'
const offline=typeof __VALE_OFFLINE__!=='undefined'&&__VALE_OFFLINE__
const show=(node,yes)=>{if(node.hidden===!!yes)node.hidden=!yes}
const text=(node,str)=>{if(node.textContent!==str)node.textContent=str}
const fmt=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const mainGuide='Ask the System'

export class Conversation {
  constructor(hud){
    this.hud=hud
    this.game=hud.game
    this.game.openBrief=actor=>this.open(actor,true)
    this.revision=0
    this.nextScan=0
    const ui=hud.parts
    ui.quest.insertAdjacentHTML('afterend','<button id="ask-system" aria-label="Ask the System">'+mic+'<span>'+mainGuide+'</span><kbd>Y</kbd></button>')
    this.guide=document.getElementById('ask-system')
    this.guide.onclick=()=>this.open(null)
    this.couriers=this.game.locals.filter(m=>runners.includes(m.uid))
    this.mark=document.createElement('div')
    this.mark.id='letter-mark'
    this.mark.hidden=true
    this.mark.innerHTML='<span></span><svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true"><rect x="1" y="1" width="24" height="16" rx="2" fill="#25211c"/><path fill="none" d="m2 2 11 8L24 2M2 16l8-8m6 0 8 8"/><circle cx="13" cy="10" r="2.6" fill="#962f25"/></svg>'
    this.head=V()
    ui.targets.append(this.mark)
    this.captionBox=document.createElement('div')
    this.captionBox.id='market-voices'
    this.captionBox.hidden=true
    this.captionBox.innerHTML='<b></b><span></span>'
    ui.live.append(this.captionBox)
    ui.interact.insertAdjacentHTML('afterend','<button id="ask-person">'+mic+'<span></span><kbd>X</kbd></button>')
    this.ask=document.getElementById('ask-person')
    this.ask.onclick=()=>this.openResident()
    const el=this.node=document.createElement('section')
    el.id='speech'
    el.hidden=true
    el.setAttribute('aria-labelledby','speech-name')
    el.setAttribute('role','dialog')
    el.setAttribute('aria-modal','true')
    el.innerHTML='<div class="speech-sheet"><header>'+sigil+'<div><small data-el="role"></small><h2 id="speech-name" data-el="name"></h2></div></header>'+knot+
      '<div class="speech-content"><small data-el="heading"></small><div data-el="words" aria-live="polite"></div>'+
      '<div data-el="aux"></div><div data-el="answers"></div><div data-el="brief" hidden><small>The Silent Bell</small><p>Recover the stolen clapper from the Shattered Priory and ring the watch bell.</p><div><button data-go="accept">I’ll bring it back</button><button data-go="later">Not yet</button></div></div><div data-el="decision" hidden><small>A loaf for the watch</small><p>Ask a courier to take Mara’s note to Bran?</p><div><button data-go="send">Send word</button><button data-go="decline">Leave it</button></div></div></div>'+
      '<footer><div class="voice-state"><span data-el="bars" aria-hidden="true">'+Array.from({length:13},(_,i)=>'<i style="--a:'+(i%5+1)+'"></i>').join('')+'</span><span data-el="status" role="status"></span><time data-el="time"></time></div>'+
      '<div data-el="actions"><button data-go="mute" hidden>Mute mic</button><button data-go="sound" hidden>Enable audio</button><button data-go="stop" hidden>End voice</button><button data-go="close"><kbd>Esc</kbd> Back</button></div>'+
      '<p data-el="privacy"></p></footer></div>'
    hud.root.append(el)
    this.ui=Object.fromEntries([...el.querySelectorAll('[data-go],[data-el]')].map(node=>[node.dataset.go||node.dataset.el,node]))
    el.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if(!b||b.disabled)return
      const what=b.dataset.go
      if(what==='accept'||what==='later')this.chooseBrief(what==='accept')
      if(what==='close')this.close()
      if(what==='stop')this.finishCall('Voice ended.')
      if(what==='mute')this.toggle()
      if(what==='sound')void this.call?.resume()
      if(what==='send'||what==='decline')this.decide(what==='send')
      if(b.dataset.topic)this.topic(Number(b.dataset.topic))
    })
    const exit=()=>{if(this.active)this.close(true)}
    window.addEventListener('blur',exit)
    window.addEventListener('pagehide',exit)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)exit()})
    window.addEventListener('keydown',e=>{
      if(!this.active)return
      const key=e.code
      if(key==='Space'&&this.call?.connected){
        e.preventDefault()
        e.stopImmediatePropagation()
        if(!e.repeat&&this.call.muted)this.call.microphone(true,true)
      }else if(key==='Tab'){
        e.preventDefault();e.stopImmediatePropagation()
        if(!e.repeat)this.cycle(e.shiftKey?-1:1)
      }
    },true)
    window.addEventListener('keyup',e=>{
      if(e.code==='Space'&&this.call?.held)this.call.microphone(true,false)
    },true)
  }
  find(){return focusedResident(this.game,this.hud.follow.currentYaw)}
  courierMark(){
    const {game:g,hud:h,mark}=this
    const m=g.bread.state===CARRIED&&this.couriers.find(m=>m.uid===g.bread.carrier)
    if(!m||m.asleep||m.threshold||g.inCombat||dist(g.player,m)>32)return show(mark,false)
    const q=h.place(m,2.21*m.scale)
    if(q.z<=0||q.z>=1||q.x<40||q.x>innerWidth-40||q.y<65||q.y>innerHeight-13)return show(mark,false)
    if(g.world.collision.cast(h.view.position,this.head.set(m.x,m.y+1.68*m.scale,m.z),.025,false)<.97)return show(mark,false)
    show(mark,true)
    text(mark.firstElementChild,residents[m.uid].name)
    mark.style.transform='translate3d('+Math.round(q.x)+'px,'+Math.round(q.y)+'px,0)'
  }
  prompts(){
    const {input,parts}=this.hud
    this.courierMark()
    const phrase=this.hud.menu.settings.hints&&!parts.notice.classList.contains('shown')&&nearbyWords(this.game)
    show(this.captionBox,!!phrase)
    if(phrase){
      text(this.captionBox.firstElementChild,phrase.speaker)
      text(this.captionBox.lastElementChild,phrase.line)
    }
    show(this.guide,!input.usingPad&&!this.game.transfer&&!this.game.player.kindling)
    if(this.game.time<this.nextScan&&this.nextScan-this.game.time<.11)return
    this.nextScan=this.game.time+.087
    const m=this.find()
    show(this.ask,!!m&&!input.usingPad)
    parts.live.classList.toggle('two-prompts',!!m&&!input.usingPad&&!parts.interact.hidden)
    if(!m)return
    text(this.ask.querySelector('span'),'Speak with '+residents[m.uid].name)
    this.ask.classList.toggle('paired',!parts.interact.hidden)
  }
  openResident(){
    const m=this.find()
    if(m)this.open(m)
    else this.hud.notify(this.game.inCombat?'Leave combat before speaking.':this.game.player.mounted?'Dismount before speaking.':'Face someone nearby to talk.')
  }
  chooseBrief(accept){
    if(!this.active||!this.brief)return
    this.close()
    if(accept)this.game.acceptBrief()
    this.game.ctx=this.game.context()
  }
  open(actor,fromQuest=false){
    const g=this.game,h=this.hud
    if(this.active||h.photo.active||g.rest||g.transfer||g.vision||g.player.kindling||g.player.dead||g.dialog?.finish)return
    if(actor&&(!actor.uid||actor.asleep||(!fromQuest&&(actor.alarm||g.inCombat||g.player.mounted))))return
    this.brief=actor?.uid==='ysra'&&g.step===0&&!g.dialog
    this.previousPage=h.menu.page
    if(h.menu.page)h.menu.close()
    this.previous=g.dialog
    this.actor=actor
    this.active=true
    this.revision++
    h.input.clear()
    h.input.unlock()
    h.audio.wake()
    if(actor){
      this.priorYaw=actor.yaw
      if(!actor.seated&&!actor.regent&&!actor.smith&&!actor.bard&&actor.trade==null)actor.yaw=facing(actor,g.player)
    }
    g.dialog=this.dialog={person:actor,voice:true,elapsed:0,amplitude:0,text:'',connected:false}
    h.engine.history=false
    this.node.hidden=false
    this.node.classList.toggle('private',!actor)
    this.refresh()
    this.availability()
    return true
  }
  refresh(){
    const {game:g,actor,ui}=this
    const person=actor?residents[actor.uid]:null
    const s=this.packet=scenePacket(g,actor,this.hud.input.usingPad)
    const {profile,notes:n}=sceneFor(s)
    this.profile=profile
    text(ui.name,person?(actor.captain?'Captain ':actor.regent?'Lady ':'')+person.name:'The System')
    text(ui.role,person?person.role:'Private guide')
    const errand=n.errand
    const area=person?(person.route?'You’ll find me around '+person.route+'.':person.line):''
    this.topics=person?[
      ['Work',n.greeting,n.memory&&n.greeting!==n.memory?n.memory:''],
      ['Whereabouts',area,n.routine||(person.route?person.line:'')],
      ...(person.tie?[['Neighbours',person.tie,'']]:[]),
      ['News',n.note||n.report||n.news||'I’ve heard no fresh news.',n.news&&(n.note||n.report)?n.news:'']
    ]:[
      ['Quest',n.next,n.task],
      ['Route',n.route||'Explore the valley at your leisure.',n.tracker],
      ['Supplies',n.vitals,n.pack+'\n'+n.healing],
      ['Journey',n.recap,n.horse+' '+n.travel+'\n'+n.gear]
    ]
    if(!person&&errand)this.topics.push(['Errand',errand,'A loaf for the watch · Dawnmarket'])
    ui.answers.replaceChildren()
    for(const [i,[label]] of this.topics.entries()){
      const b=document.createElement('button')
      b.dataset.topic=String(i);b.textContent=label;ui.answers.append(b)
    }
    this.showDecision=actor?.uid==='mara'&&s.note===1
    text(ui.heading,person?g.region:n.chapter)
    this.topic(0)
  }
  topic(index){
    if(this.busy||!this.topics[index])return
    const {ui}=this
    const [,line,extra]=this.topics[index]
    text(ui.words,line)
    ui.words.scrollTop=0
    text(ui.aux,extra)
    show(ui.aux,!!extra)
    for(const b of ui.answers.children)b.setAttribute('aria-pressed',String(Number(b.dataset.topic)===index))
    if(this.actor){
      this.dialog.text=line
      this.dialog.phrases=null
      this.dialog.saidAt=this.dialog.elapsed
    }
  }
  status(line){text(this.ui.status,line)}
  privacy(){
    const muted=this.hud.audio.settings?.muted||this.hud.audio.settings?.master===0
    text(this.ui.privacy,this.busy?'ACTAVA receives your mic and scene. Transcripts may be stored. M mutes. Hold Space while muted to talk.':
      this.available?(muted?'Game audio muted. ':'')+'Reopen to talk again. Voice sessions last up to two minutes.':
      offline&&location.protocol!=='file:'?'Choose a topic above to continue the conversation.':
      offline?'The offline edition includes written conversations. Start the local game server for voice.':'Voice is unavailable. Choose a topic above or reopen this conversation to retry.')
  }
  async availability(){
    const rev=this.revision
    this.available=false
    this.needAudio(false)
    this.buttons()
    this.status(offline?'Offline dialogue':'Checking voice…')
    if(!offline&&['http:','https:'].includes(location.protocol)){
      try{
        const res=await fetch('/api/voice/status',{signal:AbortSignal.timeout(8000),cache:'no-store'})
        const info=res.ok?await res.json():{}
        if(this.revision!==rev)return
        this.hosted=!!info.hosted
        this.available=!!info.profiles?.includes(this.profile)
      }catch{}
    }
    if(this.revision!==rev)return
    if(this.available)return this.connect()
    this.status('Written dialogue')
    this.buttons()
    this.focus(this.ui.answers.firstChild)
  }
  buttons(){
    const {ui}=this
    show(ui.brief,this.brief)
    show(ui.mute,!!this.call?.connected)
    show(ui.stop,!!this.busy)
    show(ui.answers,!this.busy)
    show(ui.decision,this.showDecision)
    show(ui.bars,!!this.busy)
    show(ui.time,!!this.call?.connected)
    text(ui.stop,this.call?.connected?'End voice':'Cancel')
    text(ui.close.firstChild,this.hud.input.usingPad?'B':'Esc')
    this.privacy()
  }
  focus(b){b?.focus({preventScroll:true})}
  cycle(delta){
    const buttons=[...this.node.querySelectorAll('button')].filter(b=>!b.disabled&&!b.closest('[hidden]'))
    const i=buttons.indexOf(document.activeElement)
    const b=buttons[(Math.max(i,0)+delta+buttons.length)%buttons.length]
    this.focus(b)
    b?.scrollIntoView({block:'nearest'})
  }
  async connect(){
    if(offline||!this.available||this.busy||!this.active)return
    this.hud.audio.wake()
    this.busy=true
    const rev=++this.revision
    this.dialog.connected=true
    this.status('Waiting for your microphone…')
    this.buttons()
    this.focus(this.ui.stop)
    show(this.ui.aux,false)
    try{
      if(!__VALE_OFFLINE__){
        const {VoiceCall}=await import('./call.js')
        if(this.revision!==rev)return
        this.call=new VoiceCall(this)
        await this.call.start()
      }
    }catch{
      if(this.revision===rev)this.finishCall('Voice could not start. Try again later.')
    }
  }
  joined(){
    this.node.classList.add('connected')
    this.status('Listening')
    this.buttons()
    this.focus(this.ui.mute)
    text(this.ui.mute,'Mute mic')
    this.ui.mute.setAttribute('aria-pressed','false')
    this.caption('…')
  }
  caption(line){
    const d=this.dialog
    if(!d||line===d.text)return
    if(!line.startsWith(d.text)||!d.text)d.saidAt=d.elapsed
    d.text=line
    d.phrases=null
    text(this.ui.words,line)
    this.ui.words.scrollTop=this.ui.words.scrollHeight
  }
  needAudio(on=true){show(this.ui.sound,on)}
  toggle(){
    if(!this.call?.connected)return
    const m=!this.call.muted
    this.call.microphone(m,false)
    text(this.ui.mute,m?'Unmute mic':'Mute mic')
    this.ui.mute.setAttribute('aria-pressed',String(m))
  }
  finishCall(message){
    ++this.revision
    this.call?.stop()
    this.call=null
    this.busy=false
    this.dialog.connected=false
    this.dialog.amplitude=0
    this.node.classList.remove('connected','talking')
    this.needAudio(false)
    this.status(message)
    this.buttons()
    this.topic(0)
    this.focus(this.ui.answers.firstChild)
  }
  decide(send){
    if(!this.active||!this.showDecision)return
    if(this.busy)this.finishCall('Voice ended.')
    ++this.revision
    if(!decideBread(this.game,send))return
    this.refresh()
    this.buttons()
    this.focus(this.ui.close)
  }
  close(away=false){
    if(!this.active)return
    this.active=false
    ++this.revision
    this.call?.stop()
    this.call=null
    this.busy=false
    this.node.classList.remove('connected','talking')
    this.node.hidden=true
    this.ui.words.textContent=''
    const g=this.game,h=this.hud
    if(g.dialog===this.dialog)g.dialog=this.previous
    if(this.actor){
      this.actor.yaw=this.priorYaw
      if(!away&&!(g.memories[this.actor.uid]&MET)){
        remember(g,this.actor,MET)
        g.save()
      }
    }
    this.dialog=null
    this.actor=null
    this.previous=null
    this.nextScan=0
    h.engine.history=false
    h.input.clear()
    if(!g.dialog){
      if(away||this.previousPage)h.menu.open(this.previousPage||'pause')
      else h.input.canvas.focus({preventScroll:true})
    }
  }
  control(keys){
    if(this.game.dialog!==this.dialog){this.close();return}
    if(keys.hit('escape')||keys.hit('pause')||keys.hit(this.actor?'speak':'system')){this.close();return}
    if(this.brief&&keys.hit('use')&&!keys.hit('select')){this.chooseBrief(true);return}
    if(keys.hit('map')&&this.call?.connected)this.toggle()
    if(keys.hit('mute')){
      this.hud.menu.settings.muted=!this.hud.menu.settings.muted
      this.hud.menu.apply();this.privacy()
    }
    const move=Number(keys.hit('east')||keys.hit('down')||keys.hit('lookDown')||keys.hit('lookRight'))-Number(keys.hit('west')||keys.hit('up')||keys.hit('lookLeft')||keys.hit('lookUp'))
    if(move)this.cycle(move)
    if(keys.hit('select')||keys.hit('enter')){
      if(this.node.contains(document.activeElement))document.activeElement.click()
      else this.focus(this.ui.close)
      if(!this.active)return
    }
    for(const [i,key] of ['one','two','three','four','five'].entries())if(keys.hit(key))this.topic(i)
    const c=this.call
    if(!c)return
    const level=c.update()
    this.dialog.amplitude=level
    this.node.classList.toggle('talking',level>.04)
    this.ui.bars.style.setProperty('--power',level.toFixed(2))
    if(!c.connected)return
    const remaining=Math.max(0,Math.ceil(120-(performance.now()-c.connected)/1000))
    text(this.ui.time,fmt(remaining))
    this.ui.time.classList.toggle('last',remaining<=15)
    this.status(c.muted&&!c.held?'Mic muted':level>.05?'Speaking':c.held?'Mic on · release to mute':'Listening')
  }
}
