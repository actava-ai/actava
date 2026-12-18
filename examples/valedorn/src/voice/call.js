// This module (and LiveKit) loads only after the player asks for voice.
import {Room,RoomEvent,Track,createLocalAudioTrack} from 'livekit-client'

function post(method,data,options={}){
  return fetch('/api/voice/'+method,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
    cache:'no-store',redirect:'error',...options
  })
}
export class VoiceCall {
  constructor(panel){
    this.panel=panel
    this.audio=panel.hud.audio
    this.id=crypto.randomUUID()
    this.room=new Room({adaptiveStream:false,videoCaptureDefaults:undefined})
    this.controller=new AbortController()
    this.started=performance.now()
    this.tracks=new Map()
    this.peers=new Set()
    this.lastActivity=this.started
    this.muted=false
    this.held=false
    this.speech=0
  }
  fail(text){
    if(!this.closed)this.panel.finishCall(text)
  }
  async start(){
    const room=this.room
    this.deadline=setTimeout(()=>this.fail('Voice took too long to connect. You can try again.'),36000)
    try{
      if(!navigator.mediaDevices?.getUserMedia)return this.fail('A microphone is required for voice.')
      const mic=await createLocalAudioTrack({echoCancellation:true,noiseSuppression:true,autoGainControl:true})
      if(this.closed){mic.stop();return}
      this.mic=mic
      mic.mediaStreamTrack.addEventListener('ended',()=>this.fail('The microphone disconnected.'))
      this.panel.status('Opening the voice channel…')
      this.requested=true
      const response=await post('start',{id:this.id,scene:this.panel.packet},{signal:this.panel.hosted?AbortSignal.timeout(30000):this.controller.signal})
      if(!response.ok)return this.fail(response.status===409?'Another voice session is open. Try again shortly.':
        response.status===429?'Too many starts. Wait a minute to try again.':'Voice is unavailable. You can still use the local dialogue.')
      const {url,token,receipt}=await response.json()
      this.receipt=receipt
      if(this.closed){this.release();return}
      room.on(RoomEvent.Disconnected,()=>this.fail('Conversation ended.'))
      room.on(RoomEvent.ParticipantDisconnected,p=>{
        if(this.peers.delete(p)&&!this.peers.size)this.fail('Conversation ended.')
      })
      room.on(RoomEvent.TrackSubscribed,(track,_,p)=>{
        if(this.closed||track.kind!==Track.Kind.Audio)return
        this.peers.add(p)
        this.attach(track,p)
      })
      room.on(RoomEvent.TrackUnsubscribed,t=>this.detach(t))
      room.on(RoomEvent.TranscriptionReceived,(segments,p)=>{
        if(p&&p!==room.localParticipant)this.caption(segments.map(s=>s.text).join(' '))
      })
      room.registerTextStreamHandler('lk.transcription',async(reader,sender)=>{
        if(sender.identity===room.localParticipant.identity)return
        let text=''
        try{
          for await(const chunk of reader){
            if(this.closed)return
            text=(text+chunk).slice(-600)
            this.caption(text)
          }
        }catch{} // closing a room can end a stream mid-word
      })
      await room.connect(url,token,{autoSubscribe:true})
      if(this.closed)return void room.disconnect().catch(()=>{})
      await room.localParticipant.publishTrack(mic,{source:Track.Source.Microphone})
      if(this.closed){mic.stop();void room.disconnect().catch(()=>{});return}
      this.connected=performance.now()
      this.lastActivity=this.connected
      clearTimeout(this.deadline)
      this.deadline=setTimeout(()=>this.fail('Two minutes have passed. You may start another conversation.'),120000)
      this.silence=setInterval(()=>{
        if(!this.firstAudio&&performance.now()-this.connected>20000)this.fail('No voice arrived. Check your connection and try again.')
        else if(performance.now()-this.lastActivity>39000)this.fail('The voice channel closed after a quiet moment.')
      },1000)
      this.panel.joined()
    }catch(e){
      this.fail(e.name==='NotAllowedError'?'Microphone access denied. Allow it in your browser to try again.':
        e.name==='NotFoundError'?'No microphone found. Check your input device.':
        'Could not connect. Your local dialogue is still available.')
    }
  }
  caption(text){
    if(this.closed||!text.trim())return
    this.lastActivity=performance.now()
    this.panel.caption(text.slice(-520))
  }
  attach(track,participant){
    if(this.tracks.has(track))return
    const a=this.audio,ctx=a.context,actor=this.panel.actor
    const el=track.attach()
    el.hidden=true
    this.panel.node.append(el)
    const chain=[]
    const nodes={el,chain,participant}
    this.tracks.set(track,nodes)
    // Keep the RTC sink alive in Chromium. Web Audio is the only audible path
    // when it is available, preserving master volume, ducking and spatial cues.
    try{
      const source=ctx.createMediaStreamSource(new MediaStream([track.mediaStreamTrack]))
      const analyser=ctx.createAnalyser()
      analyser.fftSize=512
      nodes.samples=new Float32Array(analyser.fftSize)
      nodes.analyser=analyser
      const gain=a.gain(1.22,a.master)
      chain.push(source,analyser,gain)
      source.connect(analyser)
      if(actor){
        const panner=a.panner({x:actor.x,y:actor.y+(actor.seated?1.15:1.56)*actor.scale,z:actor.z},3.2,true)
        chain.push(panner)
        analyser.connect(panner);panner.connect(gain)
      }else analyser.connect(gain)
      el.muted=true
      a.dry.gain.setTargetAtTime(.39,ctx.currentTime,.065)
    }catch{
      for(const n of chain)n.disconnect()
      nodes.analyser=null
      el.muted=false
      el.volume=a.settings.muted?0:a.settings.master/100
    }
    el.play().catch(()=>{if(!this.closed)this.panel.needAudio()})
  }
  detach(track){
    const nodes=this.tracks.get(track)
    if(!nodes)return
    this.tracks.delete(track)
    for(const n of nodes.chain)n.disconnect()
    track.detach(nodes.el)
    nodes.el.remove()
  }
  async resume(){
    try{
      await this.audio.context?.resume()
      await this.room.startAudio()
      for(const {el} of this.tracks.values())await el.play()
      if(!this.closed)this.panel.needAudio(false)
    }catch{if(!this.closed)this.panel.needAudio()}
  }
  microphone(muted,held){
    if(!this.connected||this.closed)return
    this.muted=muted
    this.held=held
    // Hardware capture is released on close. Disable the actual track while
    // muted so the very first muted frame is silent, including during PTT.
    this.mic.mediaStreamTrack.enabled=!muted||held
  }
  update(){
    const t=performance.now()
    let level=0
    // A room can publish both the main voice and a quiet secondary track.
    // Meter each independently so arrival order never picks the wrong mouth.
    let speaking=false
    for(const {analyser,samples,participant} of this.tracks.values()){
      if(participant?.isSpeaking)speaking=true
      if(!analyser){
        level=Math.max(level,participant?.audioLevel||0)
        continue
      }
      analyser.getFloatTimeDomainData(samples)
      let sum=0
      for(const v of samples)sum+=v*v
      level=Math.max(level,Math.sqrt(sum/samples.length))
    }
    if(level>.006){
      this.firstAudio??=t
      this.lastActivity=t
    }
    if(this.room.localParticipant.isSpeaking||speaking)this.lastActivity=t
    const amount=Math.min(1,Math.max(0,level-.005)*15)
    this.speech+=(amount-this.speech)*(this.speech<amount?.7:.37)
    return this.speech
  }
  release(){
    if(!this.requested||(this.panel.hosted&&!this.receipt))return
    this.requested=false
    void post('stop',{id:this.id,receipt:this.receipt},{keepalive:true}).catch(()=>{})
  }
  stop(){
    if(this.closed)return
    this.closed=true
    clearInterval(this.silence)
    clearTimeout(this.deadline)
    this.controller.abort()
    this.mic?.stop()
    for(const track of this.tracks.keys())this.detach(track)
    this.peers.clear()
    this.room.removeAllListeners()
    void this.room.disconnect().catch(()=>{})
    const ctx=this.audio.context
    if(ctx)this.audio.dry.gain.setTargetAtTime(1.39,ctx.currentTime,.125)
    this.release()
  }
}
