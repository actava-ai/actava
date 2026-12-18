/**
 * Save in-engine footage from the live WebGPU canvas, along with a tap of
 * the stereo master. All encoding stays local. No screen or microphone.
 *
 * npm run build && npm run preview
 * node tools/film.mjs approach
 */
import {chromium} from 'playwright'
import {spawnSync} from 'node:child_process'
import {mkdir,open,writeFile,unlink} from 'node:fs/promises'
import {resolve} from 'node:path'
import {record} from './hear.mjs'
import {duelControls} from './osric.mjs'
import {huntControls} from './hunt.mjs'

const args=process.argv.slice(2)
const flags=Object.fromEntries(args.filter(a=>a.includes('=')).map(a=>a.split('=')))
const {slate,roll,prepare}=flags.bell==='1'?await import('./demo/bell/shots.mjs'):flags.demo==='1'?await import('./demo/shots.mjs'):await import('./shots.mjs')
const shots=args.filter(a=>!a.includes('='))
if(!shots.length)shots.push('approach')
const dir=resolve('output/cinema',flags.dir||'rushes')
const tall=flags.tall==='1'
const width=Number(flags.width||(tall?1080:1920)),height=Math.round(width*(tall?16/9:9/16))
const fps=Number(flags.fps||60)
const port=Number(flags.port||4178)
const quality=flags.quality||'High'

async function expose(page,fn){
  await page.addScriptTag({content:'window.'+fn.name+'='+fn.toString()})
}
async function measure({name,shot}){
  const {engine:e}=vale
  e.timer.enabled=true
  const run=window.roll(name,{...shot,fps:60})
  const next=()=>new Promise(r=>requestAnimationFrame(r))
  for(let j=0;j<(shot.warm||72);j++)await next()
  let last=await next()
  const first=e.tick,total=Math.round(shot.seconds*60)
  const times=[]
  for(let i=0;i<total;i++){
    run(i,i)
    const t=await next()
    times.push(t-last)
    last=t
  }
  await e.d.queue.onSubmittedWorkDone()
  const samples=e.timer.frames.filter(q=>q.frame>=first&&q.frame<e.tick)
  const stats=array=>{
    const n=array.length
    if(!n)return null
    const sorted=array.toSorted((a,b)=>a-b)
    const mean=array.reduce((a,b)=>a+b,0)/n
    return {n,late:array.filter(v=>v>23.).length,avgMs:+mean.toFixed(2),
      fps:+(1000/mean).toFixed(2),ms:[.5,.95,.99,1].map(f=>+sorted[Math.floor(f*(n-1))].toFixed(2))}
  }
  const p=vale.game.player
  return {at:[p.x,p.y,p.z],mounted:p.mounted,hp:p.hp,resolution:[e.width,e.height],
    errors:e.errorCount,frames:stats(times),gpu:stats(samples.map(v=>v.span))}
}

async function capture({name,shot,fps,bitrate,cpu}){
  const {engine,audio}=vale
  const canvas=document.querySelector('#world')
  const {width,height}=canvas
  const options={
    codec:'avc1.64002a',avc:{format:'annexb'},width,height,framerate:fps,
    bitrate,latencyMode:'realtime',hardwareAcceleration:cpu?'prefer-software':'prefer-hardware'
  }
  if(!(await VideoEncoder.isConfigSupported(options)).supported){
    options.hardwareAcceleration='no-preference'
    if(!(await VideoEncoder.isConfigSupported(options)).supported)throw Error('No H.264 encoder available')
  }
  let fail=null
  const parts=window.film=[]
  const encoder=new VideoEncoder({
    output:chunk=>{
      if(chunk.timestamp<0)return
      const src=new Uint8Array(chunk.byteLength)
      chunk.copyTo(src)
      parts.push(src)
    },error:e=>{fail=String(e)}
  })
  encoder.configure(options)
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const run=window.roll(name,{...shot,fps})
  let high=0,i=0,stamp,begin,finish,clock=0,renderMs=[],repeated=0
  const count=Math.round(shot.seconds*fps)
  for(let j=0;j<(shot.warm||72);j++){
    await next()
    if(j===17||j===35){
      const init=new VideoFrame(canvas,{timestamp:(j-54)*100000})
      encoder.encode(init,{keyFrame:true})
      init.close()
    }
  }
  const mark=performance.now()
  const cues=[]
  const emit=vale.game.emit
  vale.game.emit=(event,...args)=>{
    if(!['hoof','step','bird','wind','smoke'].includes(event)&&cues.length<180){
      cues.push([+(performance.now()*.001-mark*.001).toFixed(3),event])
    }
    emit(event,...args)
  }
  for(let n=0;i<count;n++){
    run(i,n)
    const t=await next()
    if(!n){stamp=t;begin=audio.context.currentTime}
    else renderMs.push(t-clock)
    clock=t
    if(window.failure||fail)throw Error(fail||'Rendering failed')
    const present=Math.min(count-1,Math.round((t-stamp)*fps/1000))
    // Keep picture and audio on the same clock on a late refresh.
    repeated+=Math.max(0,present-i)
    for(;i<=present;i++){
      const sample=new VideoFrame(canvas,{timestamp:Math.round(1e6*i/fps),duration:Math.round(1e6/fps)})
      encoder.encode(sample,{keyFrame:i%Math.round(fps*2)===0})
      sample.close()
      high=Math.max(high,encoder.encodeQueueSize)
    }
  }
  vale.game.emit=emit
  finish=audio.context.currentTime
  window.take.node.port.postMessage(true)
  const seconds=(performance.now()-mark)/1e3
  await encoder.flush()
  encoder.close()
  if(fail||engine.errorCount)throw Error(fail||'Renderer errors '+engine.errorCount)
  const p=vale.game.player
  const region=[p.x,p.y,p.z].map(n=>+n.toFixed(3))
  const median=renderMs.toSorted((a,b)=>a-b)
  const late=renderMs.reduce((a,v)=>v>23?a+1:a,0)
  return {width,height,fps,seconds,begin,finish,count,high,late,repeated,
    ms:[.5,.95,.99,1].map(f=>+(median[Math.floor(f*(median.length-1))]||0).toFixed(2)),
    bytes:parts.reduce((v,p)=>p.byteLength+v,0),chunks:parts.length,region,hp:p.hp,mounted:p.mounted,
    quest:vale.game.step,hunt:vale.game.hunt,oath:vale.game.oath,cues,
    internal:[engine.width,engine.height],encoder:options.hardwareAcceleration}
}

async function saveFilm(page,path,n){
  const file=await open(path,'w')
  try{
    for(let i=0;i<n;i+=38){
      const s=await page.evaluate(i=>{
        const f=window.film.slice(i,i+38)
        const chunk=new Uint8Array(f.reduce((q,k)=>q+k.byteLength,0))
        let j=0
        for(const src of f){chunk.set(src,j);j+=src.byteLength}
        if(chunk.toBase64)return chunk.toBase64()
        let s=''
        for(let k=0;k<chunk.length;k+=16384)s+=String.fromCharCode(...chunk.subarray(k,k+16384))
        return btoa(s)
      },i)
      await file.writeFile(Buffer.from(s,'base64'))
    }
  }finally{await file.close()}
}
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-gpu','--no-first-run','--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'
]})
try{
  const list=shots.includes('all')?Object.keys(slate):shots
  for(const name of list){
    if(!Object.hasOwn(slate,name))throw Error('No such shot '+name)
    const page=await browser.newPage({viewport:{width,height}})
    page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,280))})
    page.on('pageerror',e=>console.error(e))
    const shot={...slate[name],tall,fxOnly:flags.fx==='1'||shots.includes('all')}
    if(flags.seconds)shot.seconds=Number(flags.seconds)
    const dest=dir+'/'+name
    try{
      // Film-only option. Give every animation callback on one refresh the
      // same frame time, even if macOS moves a background surface to 30 Hz.
      if(flags.step==='1'&&!flags.bench)await page.addInitScript(fps=>{
        const raf=window.requestAnimationFrame.bind(window)
        let last=-1,first=-1,frame=0
        window.requestAnimationFrame=fn=>raf(t=>{
          if(first<0)first=t
          if(last!==t){last=t;frame++}
          return fn(first+(frame-1)*1000/fps)
        })
      },fps)
      await page.goto('http://127.0.0.1:'+port+'/?audit=1&clean=1',{timeout:35000})
      await page.waitForFunction(()=>window.failure||window.vale?.engine.tick>6,null,{timeout:26000})
      await page.evaluate(q=>{
        if(window.failure)throw Error('Game failed to boot')
        vale.hud.menu.settings.graphics=q
        vale.hud.menu.apply()
      },quality)
      await page.keyboard.press('z')
      await page.waitForFunction(()=>vale.audio.ready&&vale.audio.context?.state==='running',null,{timeout:15000})
      for(const fn of [duelControls,huntControls,roll])await expose(page,fn)
      if(prepare)await prepare(page,shot,name)
      if(flags.bench){
        const result=await page.evaluate(measure,{name,shot})
        const report={name,quality,...result}
        await writeFile(dest+'-performance.json',JSON.stringify(report,null,2))
        console.log(JSON.stringify(report))
        continue
      }
      const stop=await record(page)
      const result=await page.evaluate(capture,{name,shot,fps,bitrate:Number(flags.mbps||44)*1e6,cpu:flags.cpu==='1'})
      const audio=await stop(dest+'.wav')
      if(flags.bell==='1'&&name.endsWith('map')){
        const cast=await page.evaluate(()=>window.townCast)
        await writeFile(dest+'-cast.json',JSON.stringify(cast))
      }
      await saveFilm(page,dest+'.h264',result.chunks)
      const skip=Math.max(0,result.begin-audio.start)
      const tempo=(result.finish-result.begin+1/fps)/(result.count/fps)
      const mux=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-r',String(fps),'-f','h264',
        '-i',dest+'.h264','-ss',skip.toFixed(6),'-i',dest+'.wav','-af','atempo='+tempo.toFixed(7)+',apad',
        '-t',String(result.count/fps),'-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart',dest+'.mp4'],
        {encoding:'utf8'})
      if(mux.status!==0)throw Error(mux.stderr||'Muxing failed')
      if(!flags.raw)await unlink(dest+'.h264')
      const report={name,quality,...result,skip,tempo,audio,...(flags.step==='1'?{fixedStep:true}:{})}
      await writeFile(dest+'.json',JSON.stringify(report,null,2))
      console.log(JSON.stringify({...report,cues:result.cues?.length}))
    }finally{await page.close()}
  }
}finally{await browser.close()}
