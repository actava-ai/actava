// Offline arrangement of the same instruments used by Web Audio. The two
// buses use equal-power panning and a small damped diffusion network.
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {bank,synthesize,Hz} from '../src/audio/synthesis.js'
import {Score} from '../src/audio/music.js'

const rate=48000
const sat=v=>Math.min(1,Math.max(0,v))
const smooth=t=>sat(t)**2*(3-2*sat(t))
const pcm=n=>new Float32Array(n)
export class Band{
  constructor(seconds){
    this.seconds=seconds
    this.length=Math.round(seconds*rate)
    this.channels=[pcm(this.length),pcm(this.length)]
    this.buffers=new Map(bank.map(name=>[name,null]))
    this.events=[]
  }
  voice(name,volume,source=null,pitch=1,when=0,bus='score',pan=0,range=3.18){
    if(volume===0)return
    this.events.push({name,when,volume,pitch,pan})
    if(!this.buffers.get(name))this.buffers.set(name,synthesize(name))
    const signal=this.buffers.get(name)
    const start=Math.round(when*rate),freq=pitch*Hz/rate
    const a=Math.PI*.25*(pan+1)
    const [L,R]=this.channels,l=volume*Math.cos(a),r=volume*Math.sin(a)
    const end=Math.min(this.length,start+Math.ceil((signal.length-1)/freq))
    for(let j=Math.max(0,start);j<end;j++){
      const idx=(j-start)*freq,i=Math.floor(idx)
      const v=signal[i]+(signal[i+1]-signal[i])*(idx-i)
      L[j]+=v*l;R[j]+=v*r
    }
  }
  note(s,n,vel,t,pan=0,detune=1){
    const base=s==='pipe'?69:s==='pluck'?57:50
    this.voice(s,vel,null,2**((n-base)/12)*detune,t,'score',pan)
  }
  diffuse(gain=.164){
    const [l,r]=this.channels
    const d=pcm(this.length)
    for(let i=0;i<d.length;i++)d[i]=(l[i]+r[i])*.5
    const room=pcm(this.length)
    for(let side=0;side<2;side++){
      room.fill(0)
      for(const len of [1789,1847,2141,2371,2473,2861,3257]){
        const delay=len+side*83,ring=pcm(delay)
        let y=0,u=0
        for(let i=1093;i<d.length;i++){
          y=ring[u]*.597+y*.403
          ring[u]=d[i-1093]+y*.774
          room[i]+=y
          if(++u===delay)u=0
        }
      }
      for(const len of [751,571,443,211]){
        const delay=len+side*41,ring=pcm(delay)
        let j=0
        for(let i=0;i<room.length;i++){
          const x=room[i],y=ring[j]-.58*x
          ring[j]=x+.58*y
          room[i]=y
          if(++j===delay)j=0
        }
      }
      const track=this.channels[side]
      for(let i=0;i<track.length;i++)track[i]+=room[i]*gain
    }
  }
  async write(path,{level=.811,fadeIn=.27,fadeOut=.73}={}){
    let max=0
    for(const c of this.channels)for(let i=0;i<c.length;i++)max=Math.max(max,Math.abs(c[i]))
    if(!Number.isFinite(max)||max<.0001)throw Error('Empty or invalid music')
    const y=Buffer.alloc(44+this.length*4)
    y.write('RIFF',0);y.writeUInt32LE(y.length-8,4);y.write('WAVEfmt ',8)
    y.writeUInt32LE(16,16);y.writeUInt16LE(1,20);y.writeUInt16LE(2,22)
    y.writeUInt32LE(rate,24);y.writeUInt32LE(rate*4,28);y.writeUInt16LE(4,32)
    y.writeUInt16LE(16,34);y.write('data',36);y.writeUInt32LE(y.length-44,40)
    let power=0
    const force=1.866/max,scale=level/Math.tanh(max*force)
    for(let i=0;i<this.length;i++){
      const v=smooth((this.length-i-1)/(fadeOut*rate))*smooth(i/(fadeIn*rate))
      for(let j=0;j<2;j++){
        const q=scale*Math.tanh(v*force*this.channels[j][i])
        y.writeInt16LE(Math.round(q*32766),44+i*4+j*2)
        power+=q*q
      }
    }
    await writeFile(path,y)
    return {path,seconds:this.seconds,voices:this.events.length,peak:level,rms:Math.sqrt(power/(2*this.length))}
  }
}
// A listening test following one uninterrupted musical transport.
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  await mkdir('output/cinema',{recursive:true})
  const a=new Band(38.)
  const score=new Score(a)
  const g={clock:'Amber',storm:0,player:{x:0,y:25,z:154}}
  for(let i=0;i<a.seconds*60;i++){
    const t=i/60
    if(t>11.25)Object.assign(g.player,{x:1,y:76,z:-346})
    if(t>23.76){g.hunt=2;g.inCombat=true}
    if(t>31.17){g.inCombat=false;Object.assign(g.player,{x:0,y:7,z:8})}
    score.update(t,g)
  }
  a.diffuse(.094)
  console.log(await a.write('output/cinema/listen.wav'))
}
