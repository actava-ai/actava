// Edit on a 60 Hz grid. One beat of The Watch is 36 frames.
// All shots are genuine, full-speed renders. The two dialogue extracts and
// the closing title are the only added graphics.
import {spawnSync} from 'node:child_process'
import {existsSync,renameSync} from 'node:fs'
import assert from 'node:assert/strict'
const cpu=process.argv.includes('cpu')
const fps=60,framesPerBeat=36,samples=48000/fps
const folder='output/cinema/'
const out='output/Valedorn-The-Watch.mp4'
const tmp=folder+'The-Watch.cut.mp4'
// source, first frame, beats, game gain, optional lettering
const shots=[
  ['valley',5,8,1.15],
  ['greaves',19,4,1.18],
  ['ride',0,8,.75],
  ['ride',444,8,.676],
  ['dayMarket',26,4,1.27],
  ['hammer',20,4,1.26],
  ['briefing',23,5,1.4,'ysra'],
  ['storm',58,3,.75],
  ['priory',14,4,1.13],
  ['blades',20,12,1.04],
  ['toll',0,4,.6],
  ['hunt',2,5,.63],
  ['hunt',571,11,.74],
  ['hill',16,4,1.19],
  ['nave',14,4,1.54],
  ['elowen',17,6,1.73,'elowen'],
  ['crossing',39,4,.83],
  ['rime',6,6,.83],
  ['king',142,6,.66],
  ['king',441,16,.746],
  ['throne',3,10,.52,'title']
]
const argv=['-hide_banner','-y','-loglevel','warning','-filter_complex_threads','2']
const filters=[],layers=[],pictures=[],sound=[]
const run=(cmd,params)=>{
  const process=spawnSync(cmd,params,{encoding:'utf8',maxBuffer:2**22})
  if(process.status!==0)throw new Error(process.stderr||String(process.error))
  if(process.stderr)console.error(process.stderr.slice(-1800))
  return process.stdout
}
const probe=path=>JSON.parse(run('ffprobe',['-v','error','-show_entries',
  'stream=codec_name,codec_type,sample_rate,channels,width,height,r_frame_rate,nb_frames,duration,color_space','-of','json',path])).streams
let frames=0
for(const [i,[name,first,beats,gain,letter]] of shots.entries()){
  const n=beats*framesPerBeat
  let path=folder+'rushes/'+name+'.mp4'
  if(name==='ride'&&!existsSync(path))path='output/Valedorn-Ride.mp4'
  const [video,audio]=probe(path)
  assert.equal(video.r_frame_rate,'60/1',path)
  assert.equal(video.width,1920,path)
  assert.equal(video.height,1080,path)
  assert.equal(+audio.sample_rate,48000,path)
  assert.ok(+video.nb_frames>=n+first,path+' too short')
  argv.push('-threads','1','-ss',(first/fps).toFixed(7),'-t',((n+4)/fps).toFixed(7),'-i',path)
  filters.push(`[${i}:v]trim=end_frame=${n},settb=1/60,setpts=N,setsar=1[v${i}]`)
  const length=n*samples
  const ramp=name==='toll'?2352:3816
  const tail=letter==='title'?75840:5520
  filters.push(`[${i}:a]atrim=end_sample=${length},apad=whole_len=${length},asetpts=N/SR/TB,volume=${gain},afade=t=in:ns=${ramp},afade=t=out:ss=${length-tail}:ns=${tail}[a${i}]`)
  pictures.push('[v'+i+']')
  sound.push('[a'+i+']')
  if(letter)layers.push({letter,frames,n})
  console.log(String(frames/fps).padStart(4),name,n)
  frames+=n
}
assert.equal(frames,4896)
filters.push(pictures.join('')+'concat=n='+shots.length+':v=1:a=0,settb=1/60,setpts=N[cut0]')
filters.push(sound.join('')+'concat=n='+shots.length+':v=0:a=1[fx]')
let i=shots.length
for(const [j,{letter,frames:start,n}] of layers.entries()){
  argv.push('-framerate','60','-i',folder+letter+'.png')
  const fade=letter==='title'?'fade=t=in:s=12:n=58:alpha=1':'fade=t=in:s=1:n=10:alpha=1,fade=t=out:s='+(n-12)+':n=10:alpha=1'
  filters.push(`[${i++}:v]format=rgba,loop=loop=${n-1}:size=1:start=0,settb=1/60,setpts=N,${fade},setpts=PTS+${start}[tag${j}]`)
  filters.push(`[cut${j}][tag${j}]overlay=eof_action=pass:repeatlast=0:enable='between(n,${start},${start+n-1})'[cut${j+1}]`)
}
argv.push('-i',folder+'The-Watch.wav')
filters.push(`[cut${layers.length}]fade=t=in:s=0:n=27,fade=t=out:s=${frames-61}:n=59,format=yuv420p[picture]`)
filters.push(`[${i}:a]volume=.408[music]`)
filters.push(`[fx][music]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.925:level=false:latency=true,apad=whole_len=${frames*samples},atrim=end_sample=${frames*samples},asettb=1/48000,asetpts=N[stereo]`)
argv.push('-filter_complex',filters.join(';'),'-map','[picture]','-map','[stereo]',
  '-r','60','-t',String(frames/fps),'-pix_fmt','yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
  ...cpu?['-c:v','libx264','-crf','16','-threads','5','-preset','fast']:['-c:v','h264_videotoolbox','-b:v','29M'],
  '-profile:v','high','-c:a','aac','-b:a','288k','-ar','48000','-ac','2','-movflags','+faststart',
  '-metadata','title=Valedorn  ·  The Watch','-metadata','comment=Captured from the playable WebGPU game at 60 fps.',tmp)
run('ffmpeg',argv)
const result=probe(tmp)
console.log(result)
assert.equal(+result[0].nb_frames,frames)
assert.ok(Math.abs(+result[1].duration-frames/fps)<.01)
assert.equal(result[1].channels,2)
// AAC uses 1024-sample packets and has one negative priming timestamp.
// H.264 packets may be reordered for B-frames. Check in presentation order.
for(const [stream,tick] of [['a',1/48000],['v',1/fps]]){
  const pts=run('ffprobe',['-v','error','-select_streams',stream,'-show_entries','packet=pts_time','-of','json',tmp])
  const start=JSON.parse(pts).packets.map(p=>+p.pts_time).filter(t=>t>=0).sort((a,b)=>a-b)
  const stride=stream==='a'?1024:1
  assert.equal(start.length,stream==='v'?frames:frames*samples/1024)
  for(const [index,s] of start.entries())assert.ok(Math.abs(s-index*stride*tick)<.000002,stream+' clock at '+s)
  console.log('Continuous timestamps',stream,start.length)
}
renameSync(tmp,out)
