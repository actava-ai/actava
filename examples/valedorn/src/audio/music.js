// "Road to Orra" • bells, bowed fifths and two courses of lute in D Dorian.
// The bass ostinato and counterpoint share a transport with the combat drums.
import {resonance} from '../court.js'
import {warmth} from '../game/inn.js'
import {bass,melody,eighth} from '../game/ballad.js'
import {dist,smooth} from '../math.js'
const changes=[
  [38,45,50,53,57],[36,43,48,52,55],[31,38,43,47,50],[38,45,50,53,57],
  [41,48,53,57,60],[36,43,48,52,55],[33,40,45,48,52],[38,45,50,53,57],
  [43,50,55,59,62],[41,48,53,57,60],[36,43,48,52,55],[33,40,45,48,52],
  [38,45,50,53,57],[36,43,48,52,55],[31,38,43,47,50],[38,45,50,53,57]
]
const tune=[
  [62,0,65,67,69,0,67,65],[64,0,0,60,62,0,0,0],[59,62,0,67,71,0,69,67],[65,0,62,0,0,0,0,0],
  [69,0,72,0,69,65,67,0],[64,0,67,0,72,0,71,69],[64,0,60,62,64,0,67,64],[62,0,0,0,0,0,0,0],
  [67,0,71,0,74,0,71,69],[65,0,69,0,72,0,67,65],[64,0,62,60,64,0,67,0],[69,0,0,64,60,0,0,0],
  [62,65,69,0,72,0,69,67],[64,0,60,0,62,64,67,0],[59,0,62,0,67,0,69,64],[62,0,0,0,0,0,0,0]
]
// The high answer rises above each fourth phrase. Entries give the
// eighth-note offset and note number for a single breath of the pipe.
const hillAir=[
  [[0,69],[3,74],[6,77]],[[1,76],[4,72]],[[0,71],[3,74],[5,79]],[[0,77],[4,74]],
  [[0,77],[3,81],[6,79]],[[1,76],[4,72]],[[0,69],[3,72],[6,76]],[[1,74]],
  [[0,79],[3,83],[6,81]],[[1,77],[4,81]],[[0,79],[3,76],[6,72]],[[1,76],[4,69]],
  [[0,74],[3,77],[5,81]],[[1,79],[4,76]],[[0,71],[3,74],[5,76]],[[0,74]]
]
const hornCall=[50,48,43,50,53,48,45,50,55,53,48,45,50,48,43,50]
const ratio=(a,b)=>2**((a-b)/12)
export class Score{
  constructor(audio){
    this.audio=audio;this.index=0;this.next=-1
  }
  update(time,g){
    const a=this.audio
    if(!a.buffers.has('drum'))return
    const room=warmth(g.player),hall=resonance(g.player)
    const actor=g.minstrel
    const near=actor&&dist(g.player,actor)<13
    const mix=near?room+.25*(1-room)*smooth(12.,6.5,dist(g.player,actor)):0
    if(mix&&!g.paused){
      const beat=Math.floor(g.visualTime/eighth)
      if(this.last!==beat){
        this.last=beat
        const source={x:actor.x,y:actor.y+1.22,z:actor.z+.214}
        const play=(pitch,gain,delay)=>a.voice('pluck',gain*mix,source,ratio(pitch,57),time+delay,'score',0,3.93)
        play(melody(beat),beat%3===0?.354:.264,.01)
        if(beat%3===0){play(bass(beat),.294,0);play(bass(beat)+12,.12,.02)}
      }
    }
    if(this.next<time-.23)this.next=time+.037
    while(this.next<time+.167){
      const i=this.index++,bar=Math.floor(i/8)%16,q=i%8,cycle=Math.floor(i/128)%4
      const chord=changes[bar],start=this.next
      const combat=g.inCombat&&!g.player.dead
      const royal=g.oath===4&&combat
      const tempo=royal?(g.king.angry?.197:.236):combat?.283:(g.clock==='Moonrise'?.477:.413)
      this.next=start+tempo
      if(g.vision)continue
      // The two galleries answer each other over the same bass line.
      // Preserve the transport when crossing the threshold.
      if(hall>.003&&!combat){
        const chorus=(pitch,v,x,delay)=>a.voice('choir',v*hall,
          {x,y:34.4,z:-55.31},ratio(pitch,50),start+delay,'score',0,11.28)
        if(q===0){
          chorus(chord[0]+12,.228,26.473,0)
          chorus(chord[2]+7,.136,37.23,.107)
          a.voice('viol',hall*.098,null,ratio(chord[0],50),start,'score',-.31)
        }
        if(q===4)chorus(chord[3],.133,37.388,.062)
        if(q===6&&bar%2)chorus(chord[4],.077,26.521,.028)
      }
      if(mix>.97||cycle===2&&!combat&&bar>3&&bar<13)continue
      const note=(name,pitch,amp,pan=0,delay=0)=>{
        if(!pitch)return
        const rate=name==='drum'?pitch:ratio(pitch,name==='pluck'?57:50)
        a.voice(name,amp*(1-mix)*(1-.74*hall),null,rate,start+delay,'score',pan)
      }
      if(royal){
        // A repeating six-beat figure. The three tolls from the climb
        // become the three open strings answered by the upper gallery.
        const n=(this.duelBeat??0)%48
        this.duelBeat=n+1
        const pulse=n%6,phrase=Math.floor(n/6)
        const bass=[38,38,41,36,38,43,33,33][phrase]
        if(!pulse){
          note('drum',.73,.358,-.13)
          note('rebec',bass,.311,-.284)
          if(phrase%2===0)note('choir',[50,53,50,45][phrase/2],.147,.418)
        }
        if(pulse===3){
          note('drum',.966,.21,.18)
          note('rebec',bass+7,.191,.337)
        }
        if(pulse===5||pulse===2||g.king.angry&&pulse===4){
          note('rebec',pulse===2?bass+12:[57,62,60,55,50,55,57,49][phrase],.143,.536,.013)
          note('pluck',bass+7,.147,-.27)
        }
        if(phrase%2===1&&pulse===4)note('drum',1.67,.098,.41)
        continue
      }
      this.duelBeat=0
      const p=g.player
      const valley=smooth(66,133,Math.hypot(p.x,p.z+29))
      const pass=smooth(18,41,p.y)*smooth(-152,-278,p.z)
      const open=valley*(1.-pass)*(1.-.851*g.storm)*(1.-mix)
      if(!combat&&open>.01&&cycle!==2&&(cycle!==1||bar>7)){
        for(const [at,pitch] of hillAir[bar])if(q===at){
          const velocity=.083+.015*Math.cos(i*2.39)
          a.voice('pipe',open*velocity,null,ratio(pitch,69),start+.026,'score',.271)
          a.voice('pipe',open*velocity*.221,null,ratio(pitch,69)*.997,start+.232,'score',-.54)
        }
      }
      if(pass>.03&&!combat&&bar%4<2&&q===0){
        note('huntingHorn',hornCall[bar],pass*(bar%4?.069:.081),bar%4?.32:-.25)
        if(!bar||bar===12)note('choir',57,.049*pass,.36,.108)
      }
      if(combat&&g.hunt===2&&q===0&&bar%2===0){
        note('huntingHorn',chord[0]+12,.112,-.316)
      }
      if(q===0){
        note('viol',chord[0]+12,.065,-.36)
        if(combat||bar%2===0)note('viol',chord[1]+12,.042,.437,.087)
        note('pluck',chord[1],.163,-.14)
        note('pluck',chord[2],.096,-.24,.031)
      }
      if(combat){
        if([0,2,3,6,7].includes(q))note('drum',q%2===0?.892:1.514,q===0?.347:.136+.04*Math.sin(i*37),-.16)
        if(q%2===1)note('pluck',chord[(q+bar)%3],.213,.36)
        if(q===2||q===6||bar%2&&q===7){
          a.voice('tabor',q===6?.13:.09,null,1.+.097*Math.sin(i*17),start+.011,'score',.226)
        }
      }else{
        if(q===3||q===6||cycle%2===1&&q===2)note('pluck',chord[[0,0,3,4,0,0,2][q]],.081,-.43,.016)
        if(cycle!==3||bar>8)note('pluck',tune[bar][q],q%2===0?.115:.068,.29,.039)
      }
    }
  }
  flourish(done){
    const a=this.audio
    const notes=done?[50,57,62,65,69,74]:[57,62,65]
    notes.forEach((n,i)=>a.voice('pluck',.23,null,ratio(n,57),a.context.currentTime+i*.135,'cue',.28*Math.cos(i)))
  }
}
