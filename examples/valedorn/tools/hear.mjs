/** Tap only the in-game stereo master, using an AudioWorklet on the
 * engine's own clock. No microphone, system mixer or external recording. */
import {writeFile} from 'node:fs/promises'

const tap=`
class Take extends AudioWorkletProcessor {
  constructor(){
    super()
    this.chunk=new Int16Array(16384)
    this.at=0
    this.port.onmessage=e=>{
      if(this.at)this.port.postMessage(this.chunk.slice(0,this.at))
      this.port.postMessage(null)
      this.done=true
    }
  }
  process([channels]){
    if(this.done)return false
    if(!this.started){this.started=true;this.port.postMessage(currentFrame/sampleRate)}
    if(channels.length){
      const [l,r=l]=channels
      for(let i=0;i<l.length;i++){
        this.chunk[this.at++]=Math.max(-32767,Math.min(32767,Math.round(l[i]*32767)))
        this.chunk[this.at++]=Math.max(-32767,Math.min(32767,Math.round(r[i]*32767)))
      }
      if(this.at===this.chunk.length){this.port.postMessage(this.chunk);this.at=0}
    }
    return true
  }
}
registerProcessor("master-tap",Take)
`
export async function record(page){
  const rate=await page.evaluate(async source=>{
    const a=vale.audio,c=a.context
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
    await c.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const node=new AudioWorkletNode(c,'master-tap',{numberOfOutputs:0})
    const take=window.take={chunks:[],node}
    take.ended=new Promise(done=>node.port.onmessage=({data})=>{
      if(data===null){done();return}
      if(typeof data==='number'){take.start=data;return}
      take.chunks.push(btoa(String.fromCharCode(...new Uint8Array(data.buffer))))
    })
    a.master.connect(node)
    return c.sampleRate
  },tap)
  return async path=>{
    const pieces=await page.evaluate(async()=>{
      const a=vale.audio,t=window.take
      t.node.port.postMessage(true)
      await t.ended
      a.master.disconnect(t.node)
      delete window.take
      return {chunks:t.chunks,start:t.start}
    })
    const sound=Buffer.concat(pieces.chunks.map(b=>Buffer.from(b,'base64')))
    let peak=0,power=0,clips=0
    for(let i=0;i<sound.length;i+=2){
      const v=Math.abs(sound.readInt16LE(i))/32767
      peak=Math.max(peak,v);power+=v*v
      if(v===1)clips++
    }
    const riff=Buffer.alloc(44)
    riff.write('RIFF',0)
    riff.writeUInt32LE(sound.length+36,4)
    riff.write('WAVEfmt ',8)
    riff.writeUInt32LE(16,16)
    riff.writeUInt16LE(1,20);riff.writeUInt16LE(2,22)
    riff.writeUInt32LE(rate,24);riff.writeUInt32LE(rate*4,28)
    riff.writeUInt16LE(4,32);riff.writeUInt16LE(16,34)
    riff.write('data',36)
    riff.writeUInt32LE(sound.length,40)
    await writeFile(path,Buffer.concat([riff,sound]))
    return {start:pieces.start,rate,seconds:sound.length/4/rate,peak,clips,rms:Math.sqrt(power*2/sound.length)}
  }
}
