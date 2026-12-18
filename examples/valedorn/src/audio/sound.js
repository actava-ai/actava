import {synthesize,bank,Hz} from './synthesis.js'
import {warmth,insideInn} from '../game/inn.js'
import {resonance,inNave} from '../court.js'
import {winter} from '../world/snowfall.js'
import {Score} from './music.js'
import {clamp,damp,lerp,sin,cos,smooth,random,dist,V} from '../math.js'

const point=(list)=>({x:list[0],y:list[1],z:list[2]})
const front=V(),up=V()
function setPoint(node,x,y,z,t){
  if(node.positionX){
    node.positionX.setTargetAtTime(x,t,.024)
    node.positionY.setTargetAtTime(y,t,.024)
    node.positionZ.setTargetAtTime(z,t,.024)
  }else node.setPosition(x,y,z)
}
export class Sound {
  constructor(game){
    this.game=game
    this.buffers=new Map()
    this.sourceData=new Map()
    this.beds={}
    this.playing=new Set()
    this.context=null
    this.r=random(72056)
    this.ambienceAt=0;this.birdAt=1.1;this.horseAt=5
    this.score=new Score(this)
    this.sounds=0
    this.ready=false
    this.cover=0
    const receive=({name,layers,done})=>{
      if(done){
        this.ready=true
        this.worker?.terminate()
        this.worker=null
        return
      }
      this.sourceData.set(name,layers)
      if(this.context)this.decode(name)
    }
    const backup=()=>{
      let i=0
      function advance(){
        const name=bank[i++]
        if(!name){receive({done:true});return}
        receive({name,layers:[synthesize(name)]})
        setTimeout(advance,18)
      }
      advance()
    }
    try{
      this.worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
      this.worker.onmessage=e=>receive(e.data)
      this.worker.onerror=()=>{this.worker.terminate();this.worker=null;backup()}
    }catch{backup()}
    document.addEventListener('visibilitychange',()=>{
      if(!this.context)return
      if(document.hidden)this.context.suspend().catch(()=>{})
      else this.context.resume().catch(()=>{})
    })
  }
  configure(s){
    this.settings=s
    if(!this.context)return
    const t=this.context.currentTime
    this.master.gain.setTargetAtTime(s.muted?0:s.master/100,t,.032)
    this.scoreBus.gain.setTargetAtTime(s.music/100,t,.052)
  }
  gain(volume,destination){
    const g=this.context.createGain()
    g.gain.value=volume
    g.connect(destination)
    return g
  }
  wake(){
    if(this.context){
      if(this.context.state==='suspended')this.context.resume().catch(()=>{})
      return
    }
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    const c=this.context=new Audio({latencyHint:'interactive'})
    c.resume().catch(()=>{})
    this.master=this.gain(0,c.destination)
    this.meter=c.createAnalyser()
    this.meter.fftSize=1024
    this.master.connect(this.meter)
    const compressor=c.createDynamicsCompressor()
    compressor.threshold.value=-13;compressor.ratio.value=3.8
    compressor.attack.value=.003;compressor.release.value=.23
    compressor.knee.value=13
    compressor.connect(this.master)
    this.dry=this.gain(1.39,compressor)
    this.scoreBus=this.gain(.42,this.dry)
    this.windBus=this.gain(.78,this.dry)
    this.impact=this.gain(1,this.dry)
    this.reflections=c.createConvolver()
    this.reflections.connect(this.gain(.247,this.dry))
    this.returns=this.gain(.45,this.reflections)
    this.impact.connect(this.returns)
    this.scoreBus.connect(this.gain(.51,this.reflections))
    this.vault=c.createConvolver()
    this.vault.connect(this.gain(.349,this.dry))
    this.gallery=this.gain(0,this.vault)
    this.impact.connect(this.gallery)
    this.scoreBus.connect(this.gain(.642,this.gallery))
    this.configure(this.settings)
    for(const [name] of this.sourceData)this.decode(name)
    this.updateEnvironment(c.currentTime)
  }
  decode(name){
    const tracks=this.sourceData.get(name)
    // ConvolverNode requires a response at exactly the device's sample rate.
    const rate=name==='impulse'||name==='vault'?this.context.sampleRate:Hz
    const buffer=this.context.createBuffer(tracks.length,Math.round(tracks[0].length*rate/Hz),rate)
    tracks.forEach((a,i)=>{
      if(rate===Hz){buffer.copyToChannel(a,i);return}
      const b=buffer.getChannelData(i)
      for(let j=0;j<b.length;j++){
        const x=j*Hz/rate,k=Math.floor(x)
        b[j]=a[k]+((a[k+1]??0)-a[k])*(x-k)
      }
    })
    this.buffers.set(name,buffer)
    this.sourceData.delete(name)
    if(name==='impulse')this.reflections.buffer=buffer
    if(name==='vault')this.vault.buffer=buffer
  }
  panner(position,range=3.76,precise=false){
    const t=this.context.currentTime
    const n=this.context.createPanner()
    n.panningModel=precise?'HRTF':'equalpower'
    n.distanceModel='inverse'
    n.refDistance=range
    n.maxDistance=Math.max(139,range*2)
    n.rolloffFactor=1.34
    const y=position.y??this.game.world.land.floor(position.x,position.z)
    if(n.positionX){
      n.positionX.value=position.x;n.positionY.value=y;n.positionZ.value=position.z
    }else n.setPosition(position.x,y,position.z)
    return n
  }
  voice(name,volume,position=null,rate=1,when=0,bus='fx',pan=0,range=3.18){
    const c=this.context
    if(!c||!this.buffers.has(name)||this.playing.size>79||this.settings.muted)return
    const source=c.createBufferSource()
    source.buffer=this.buffers.get(name)
    source.playbackRate.value=clamp(rate,.27,3.72)
    const out=bus==='score'?this.scoreBus:bus==='amb'?this.windBus:this.impact
    let space
    if(position){
      space=this.panner(position,range,bus==='fx'&&volume>=.311)
      space.connect(out)
    }else if(pan!==0){
      space=c.createStereoPanner()
      space.pan.value=pan
      space.connect(out)
    }
    const gain=this.gain(volume,space||out)
    source.connect(gain)
    this.playing.add(source)
    this.sounds++
    source.onended=()=>{
      source.disconnect();gain.disconnect();space?.disconnect();this.playing.delete(source)
    }
    source.start(Math.max(0,when))
    return source
  }
  bed(name,volume,origin,range){
    if(!this.buffers.has(name))return
    const c=this.context,t=c.currentTime
    let bed=this.beds[name]
    if(!bed){
      const source=c.createBufferSource()
      source.buffer=this.buffers.get(name)
      source.loop=true
      const node=origin?this.panner(origin,range):null
      node?.connect(this.windBus)
      const gain=this.gain(0,node||this.windBus)
      const filter=c.createBiquadFilter()
      filter.type='lowpass';filter.Q.value=-.9;filter.frequency.value=19300
      source.connect(filter);filter.connect(gain);source.start()
      bed=this.beds[name]={source,node,gain,filter}
    }
    if(bed.node&&origin)setPoint(bed.node,origin.x,origin.y,origin.z,t)
    const outside=['rain','wind','brook','cascade','murmur','crickets'].includes(name)
    const cutoff=outside?lerp(17200,1173,this.cover):18500
    bed.filter.frequency.setTargetAtTime(cutoff,t,.137)
    bed.gain.gain.setTargetAtTime(volume,t,.31)
  }
  updateEnvironment(time){
    const g=this.game,world=g.world,p=g.player,r=this.r
    const town=Math.max(0,.97-smooth(10,36,dist(p,{x:-5,z:2})))
    const ear=p.y+(p.mounted?2.23:1.649)
    const cover=this.cover=world.land.shelter(p.x,ear,p.z)
    const reverb=1-world.land.sky(p.x,ear,p.z)
    const hall=resonance(p)
    this.returns.gain.setTargetAtTime((.294+reverb*.597+cover*.339)*(1.-.883*hall),time,.226)
    this.gallery.gain.setTargetAtTime(hall*1.266,time,.18)
    const cold=winter(p.y,p.z)
    if(cold>.01||this.beds.drift)this.bed('drift',cold*(.157+g.storm*.196)*(1.-.71*cover))
    this.bed('wind',(.081+g.storm*.289)*(1.-.56*town)*(1.-cover*.724))
    this.bed('rain',g.rain*(1-cold)*.254*(1.-cover*.634))
    const roofY=clamp(world.land.ceiling(p.x,p.z),ear+.7,ear+3.181)
    this.bed('roof',g.rain*(1-cold)*cover*.159*(1.-.863*hall),{x:p.x,y:roofY,z:p.z-.42},3.716)
    let closest=Infinity,best={x:-7,y:8.26,z:4}
    for(const stall of world.stalls){
      const d=dist(stall,p)
      if(d<closest){closest=d;best={x:stall.x,y:8.26,z:stall.z}}
    }
    const daylight=smooth(.133,.635,g.day)
    const room=warmth(p)
    if(room>0){
      best=point([world.inn.x-2.921,8.26,world.inn.z+.728])
      closest=dist(p,best)
    }
    if(hall>0){
      best={x:37.7,y:30.134,z:-56.217}
      closest=dist(p,best)
    }
    this.bed('murmur',smooth(38,6,closest)*(.047+.144*daylight+.148*room)*(1-.617*hall),best,6)
    this.bed('crickets',.051*(1-daylight)*(1-g.rain)*(1-town*.89)*(1.-cover*.86))
    let small=Infinity,here={x:0,y:7,z:0}
    for(const fire of world.fires){
      if(fire.signal!=null&&fire.signal>=g.oath-1)continue
      const q=point(fire.p),d=dist(q,p)
      if(d<small){small=d;here=q}
    }
    this.bed('fire',smooth(18,2,small)*.174,here,3.5)
    // Locate the nearest stretch of shore, including the underside of bridges.
    let water=70,edge={x:p.x,y:0,z:p.z}
    for(let x=-36;x<=36;x+=4)for(let z=-36;z<=36;z+=4){
      const d=x*x+z*z
      if(d>=water*water)continue
      if(world.land.raw(x+p.x,z+p.z)<.51){
        water=Math.sqrt(d);edge={x:p.x+x,y:.219,z:p.z+z}
      }
    }
    const font=world.font
    this.bed('brook',.211*smooth(35.,4,water),edge,6)
    if(font){
      const from=Math.hypot(p.x-font.x,p.y-font.y,p.z-font.z)
      if(from<23||this.beds.cascade){
        const volume=.203*smooth(22.,3.14,from)*(1.-.681*hall)
        this.bed('cascade',volume,{x:font.x,y:font.y+1.314,z:font.z},6.18)
      }
    }
    if(cold<.635&&cover<.81&&time>this.birdAt&&g.rain<.73&&g.day>.164){
      const q={x:p.x+r(-18,18),y:p.y+r(4,13),z:p.z+r(-18,18)}
      this.voice(r.chance(.19)?'crow':'songbird',.064,q,r(.717,1.247),time,'amb',0,7)
      this.birdAt=time+r(3.1,11.329)
    }
    if(cold<.635&&cover<.81&&time>this.birdAt&&g.rain<.57&&g.day<=.164){
      const q={x:p.x+r(-22,22),y:p.y+r(4,13),z:p.z+r(-22,22)}
      this.voice('owl',.096*(1.-.71*town),q,r(.932,1.07),time,'amb',0,9)
      this.birdAt=time+r(14.29,31.63)
    }
    if(time>this.horseAt&&dist(g.horse,p)<15){
      this.voice('breath',.138,g.horse,r(.74,1.176))
      this.horseAt=time+r(7.9,16.41)
    }
  }
  update(camera){
    const c=this.context
    if(!c||c.state!=='running')return
    const t=c.currentTime,l=c.listener,p=this.game.player
    // Listen from just above the knight’s shoulders, oriented with the orbit camera.
    camera.getWorldDirection(front);up.set(0,1,0).applyQuaternion(camera.quaternion)
    const eye=this.game.dialog||this.game.vision?camera.position:{x:p.x,y:p.y+(p.mounted?2.23:1.649),z:p.z}
    setPoint(l,eye.x,eye.y,eye.z,t)
    if(l.forwardX){
      l.forwardX.setTargetAtTime(front.x,t,.019);l.forwardY.setTargetAtTime(front.y,t,.019);l.forwardZ.setTargetAtTime(front.z,t,.019)
      l.upX.setTargetAtTime(up.x,t,.019);l.upY.setTargetAtTime(up.y,t,.019);l.upZ.setTargetAtTime(up.z,t,.019)
    }else l.setOrientation(front.x,front.y,front.z,up.x,up.y,up.z)
    if(t>this.ambienceAt){
      this.ambienceAt=t+.217
      this.updateEnvironment(t)
      this.windBus.gain.setTargetAtTime(this.game.paused?.29:this.game.dialog?.517:.87,t,.166)
    }
    const wave=this.game.king?.wave
    if(wave){
      const a=Math.atan2(p.x-wave.x,p.z-wave.z)
      const origin={x:wave.x+sin(a)*wave.radius,z:wave.z+cos(a)*wave.radius,y:wave.y+.417}
      if(!this.beds.splinters)this.bed('splinters',0,origin,4.13)
      const bed=this.beds.splinters
      if(bed){
        setPoint(bed.node,origin.x,origin.y,origin.z,t)
        bed.gain.gain.setTargetAtTime(this.game.paused?0:.311*smooth(17.63,12.71,wave.radius),t,.041)
      }
      this.frostActive=true
    }else if(this.frostActive){
      this.beds.splinters?.gain.gain.setTargetAtTime(0,t,.113)
      this.frostActive=false
    }
    this.score.update(t,this.game)
  }
  handle(e){
    if(!this.context||this.settings.muted)return
    const time=this.context.currentTime,r=this.r,g=this.game
    const where={x:e.x,y:e.y+.86,z:e.z}
    const fx=(name,volume,rate=r(.916,1.094),delay=0,origin=where)=>this.voice(name,volume,origin,rate,time+delay)
    const heard=(e.y===0?g.world.land.floor(e.x,e.z):e.y)
    switch(e.type){
      case 'hoof':case 'step':{
        const horse=e.type==='hoof'
        const stone=inNave(e)||g.world.land.type(e.x,e.z)>.5||g.world.land.bridge(e.x,e.z)
        const speed=horse?g.horse.speed:g.player.speed
        const amp=horse?.293*(1-.309*(e.paired||0)):.153
        if(speed<.222)return
        where.y=e.y+.16
        const cold=winter(heard,e.z)
        if(horse)fx('hoof',amp*(stone?1:.62)*(1.-.618*cold),r(.78,1.07))
        if(!horse||!stone)fx(insideInn(where)?'boards':stone?'step':'earth',amp*(horse?.62:1)*(1.-.734*cold))
        if(cold>.081)fx('crunch',amp*1.024*cold,r(.812,1.317),horse?.019:.0)
        if(cold<.493&&g.wet>.77&&stone&&this.cover<.5&&!inNave(e)||e.y<.21)fx('drops',.032+.037*g.rain,r(.621,1.217),.036)
        if(!horse||r.chance(.39))fx('mail',horse?.033:.057,r(.891,1.153),.079)
        break
      }
      case 'kingStep':
        where.y=e.y+.169
        this.voice('crunch',.248,where,r(.638,.737),time,'fx',0,6.29)
        fx('step',.227,.62)
        fx('mail',.164,r(.593,.659),.041)
        break
      case 'rising':
        this.voice('revenant',.436,where,1,time,'fx',0,11.)
        this.voice('choir',.228,where,.987,time+.271,'score',0,8.)
        fx('mail',.237,.716,1.072)
        fx('sheath',.179,.539,2.169)
        break
      case 'wrath':
        this.voice('revenant',.346,where,1.499,time,'fx',0,7.47)
        fx('drum',.32,.617)
        break
      case 'freeze':
        this.voice('rime',.376,where,g.king.angry?1.087:1,time,'fx',0,11.41)
        fx('mail',.129,.737)
        break
      case 'crack':
        this.voice('fissure',.639,where,1.,time,'fx',0,9.28)
        this.voice('fissure',.153,{x:7.2,y:e.y+4.93,z:-421.44},.83,time+.089,'amb',0,17)
        break
      case 'frozen':fx('splinters',.096,2.174);fx('crunch',.344,.61);break
      case 'hammer':fx('fissure',.371,.684);fx('anvil',.22,.427);break
      case 'shatter':fx('fissure',.273,1.44);fx('choir',.123,2.,.087);break
      case 'release':
        this.voice('choir',.271,where,1.,time,'score',0,8.)
        this.voice('choir',.187,{x:17,y:125,z:-424},1.498,time+.183,'score',0,24)
        fx('block',.283,.566,.754)
        fx('mail',.272,.567,1.184)
        this.voice('bell',.23,where,1.333,time+2.09,'fx',0,14.61)
        break
      case 'unbar':
        this.voice('chains',.394,where,1.,time,'fx',0,13.46)
        this.voice('block',.479,where,.373,time,'fx',0,13.41)
        break
      case 'latch':
        this.voice('block',.411,where,.436,time,'fx',0,17.43)
        this.voice('drum',.397,where,.653,time+.027,'fx',0,18.16)
        break
      case 'horn':{
        where.y=e.y
        this.voice('ward',.463,where,1,time,'fx',0,9)
        this.voice('ward',.113,{x:22,y:e.y+12,z:-162},.993,time+.324,'amb',0,39)
        break
      }
      case 'tread':fx('earth',.446,.547);fx('leather',.198,.773);break
      case 'roar':case 'snarl':case 'inhale':case 'wing':
        this.voice(e.type,e.type==='roar'?.418:e.type==='snarl'?.317:.462,where,r(.89,1.043),time,'fx',0,e.type==='wing'?18:11)
        break
      case 'flame':{
        this.voice('torrent',.579,where,.982,time,'fx',0,13)
        const d=g.drake.yaw,near={x:where.x-10.5*sin(d),y:where.y,z:where.z-10.5*cos(d)}
        this.voice('torrent',.264,near,1.168,time+.154,'fx',0,6)
        break
      }
      case 'snap':fx('strike',.353,.559);fx('block',.189,.388,.021);break
      case 'impact':case 'slain':
        this.voice('drum',.762,where,.526,time,'fx',0,14)
        this.voice('earth',.548,where,.432,time+.04,'fx',0,13)
        if(e.type==='slain'){
          fx('roar',.447,.637)
          fx('wing',.274,.917,.471)
          this.score.flourish(true)
        }
        break
      case 'hunt':this.score.flourish(false);break
      case 'dodge':fx('dodge',.287);fx('leather',.16,.846,.13);break
      case 'lamp':fx('mail',.176,1.32);fx('leather',.117,.846);break
      case 'sword':fx('sheath',.271,e.draw?1.16:.863,e.draw?0:.224);break
      case 'swish':fx('blade',e.heavy?.476:.347,e.heavy?.74:r(.97,1.12));fx('mail',.081);break
      case 'block':fx('block',.451);fx('strike',.193);break
      case 'parry':fx('parry',.617,1);fx('block',.288,.713);break
      case 'sale':
        where.y=e.y+1.14
        this.voice('coin',.073,where,r(.721,.967),time,'amb',0,2.677)
        if(e.glass)this.voice('glass',.047,where,r(.848,1.062),time+.467,'amb',0,2.26)
        break
      case 'smith':
        where.y=e.y
        fx('anvil',[.36,.293,.227][e.blow%3],1+r(-.016,.023))
        break
      case 'hit':fx('strike',.53);fx('grunt',.124,r(.784,1.011),.04);fx('mail',.105);break
      case 'threat':fx('leather',.149);if(e.heavy)fx('grunt',.094,.751,.172);break
      case 'defeat':fx('earth',.34,.649,.52);fx('mail',.14,.67,.62);break
      case 'fallen':fx('drum',.371,.59);fx('leather',.239,.59,.361);break
      case 'whistle':fx('whistle',.149);break
      case 'bleat':case 'cluck':
        where.y=e.y+(e.type==='cluck'?.344:.732)
        fx(e.type,e.type==='cluck'?.09:.176)
        break
      case 'rustle':where.y=e.y+.1;fx('earth',.117);fx('leather',.033,.68,.127);break
      case 'neigh':fx('neigh',.184);break
      case 'mount':case 'dismount':fx('leather',.251);fx('mail',.142,.83,.27);if(e.type==='mount')fx('breath',.16,1.06,.279);break
      case 'gather':
        where.y=e.y+.78
        fx('earth',.093,1.83,.231);fx('leather',.082,1.33,.273)
        fx('pluck',.114,.945,.316,null)
        if(e.filled){fx('pluck',.1,1.415,.491,null);fx('glass',.081,.913,.48)}
        break
      case 'gear':fx('leather',.174);fx('mail',.113,.96,.12);break
      case 'drink':fx('glass',.107);break
      case 'coin':fx('coin',.134,1.03,.131,null);break
      case 'treasure':fx('coin',.243,1,0,null);fx('coin',.204,.88,.12,null);break
      case 'raise':fx('blade',.162,.789,.278);fx('mail',.091,.883,.186);break
      case 'signal':{
        where.y=e.y+1.661
        const pitch=[.748,.998,1.123][e.slot]
        this.voice('torrent',.288,where,1.493,time,'fx',0,4.41)
        fx('anvil',.103,pitch,.016)
        this.voice('bell',.163,where,pitch,time+.274,'fx',0,8.17)
        this.voice('ward',.111,{x:17,y:124,z:-399},pitch,time+.737,'amb',0,121)
        break
      }
      case 'oath':if(e.stage===1||e.stage>=5)this.score.flourish(e.stage===6);break
      case 'progress':this.score.flourish(e.step===4);break
      case 'place':this.voice('pluck',.088,null,1.334);break
      case 'bell':
        where.y=heard+2.427
        this.voice('cheer',.284,{x:-5.,y:8.5,z:4.2},.986,time+.15,'amb',0,7)
        this.voice('cheer',.163,{x:-14.,y:8.4,z:-.57},1.176,time+.46,'amb',0,8)
        for(const [delay,amp,rate] of [[0,.75,1],[.756,.486,1.004],[1.529,.383,.995],[3.174,.352,1]]){
          this.voice('bell',amp,where,rate,time+delay,'fx',0,8)
        }
        this.voice('bell',.151,{x:72,y:22,z:-18},1.493,time+3.16,'amb',0,44)
        break
      case 'thunder':{
        const rumble=clamp(351/e.range,.62,1.2)*(1.-.294*this.cover)
        this.voice('thunder',.506*rumble,where,r(.844,1.093),time+e.delay,'fx',0,e.range*.916)
        const back={x:2*g.player.x-e.x,y:e.y+16,z:2*g.player.z-e.z}
        this.voice('thunder',.132*rumble,back,.654,time+e.delay+.621,'amb',0,e.range)
        break
      }
    }
  }
}
