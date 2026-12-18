// Local-only bridge for Vite development and preview. Never imported into the client.
import {sceneFor} from '../src/voice/scene.js'
import {loadDeployment} from './config.mjs'

const loopback=new Set(['localhost','127.0.0.1','[::1]'])
const peers=new Set(['127.0.0.1','::1','::ffff:127.0.0.1'])
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export function voiceBridge({apiKey,base,environment,org,request=fetch,manifest=loadDeployment()}={}){
  const ready=!!apiKey&&base===manifest.base&&environment===manifest.environment&&org===manifest.org&&!!org
  const profiles=ready?Object.keys(manifest.profiles):[]
  let active=null
  const recent=new Map()
  const post=async (id,route,body)=>{
    const res=await request(base+'/v1/voice-agents/'+encodeURIComponent(id)+'/'+route,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(18000),
      headers:{'Content-Type':'application/json','X-API-Key':apiKey},body:JSON.stringify(body)
    })
    if(!res.ok)throw Error('Actava '+res.status)
    return res.status===204?{}:res.json()
  }
  const close=async c=>{
    if(!c)return
    c.cancelled=true
    clearTimeout(c.timer)
    if(!c.room)return // start will close the room as soon as it exists
    if(!c.cleanup){
      if(active===c)active=null
      c.cleanup=post(c.id,'test-session/stop',c.room).catch(()=>{
        console.warn('Voice cleanup unavailable. The room has a server-side time limit.')
      })
    }
    await c.cleanup
  }
  async function handle(req,res,next){
    const path=req.url.split('?')[0]
    if(!path.startsWith('/api/voice/'))return next()
    const reply=(code,json={})=>{
      if(res.destroyed||res.writableEnded)return
      res.writeHead(code,{'Content-Type':'application/json','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'})
      res.end(JSON.stringify(json))
    }
    let host
    try{host=new URL((req.socket.encrypted?'https://':'http://')+req.headers.host)}catch{return reply(400)}
    if(!loopback.has(host.hostname)||!peers.has(req.socket.remoteAddress)||host.host!==req.headers.host)return reply(403)
    if(req.headers.origin&&req.headers.origin!==host.origin)return reply(403)
    if(path==='/api/voice/status'&&req.method==='GET')return reply(200,{profiles})
    if(req.method!=='POST'||req.headers.origin!==host.origin||req.headers['content-type']?.split(';')[0]!=='application/json')return reply(403)
    let body
    try{
      let data=''
      for await(const chunk of req){
        data+=chunk
        if(data.length>1536)return reply(413)
      }
      body=JSON.parse(data)
      if(typeof body?.id!=='string'||!idPattern.test(body.id))throw Error()
    }catch{return reply(400)}
    if(path==='/api/voice/stop'){
      if(Object.keys(body).length!==1)return reply(400)
      if(active?.key===body.id)await close(active)
      return reply(200)
    }
    if(path!=='/api/voice/start')return reply(404)
    if(req.aborted||res.destroyed)return
    if(Object.keys(body).length!==2||!Object.hasOwn(body,'scene'))return reply(400)
    if(!ready)return reply(503)
    if(active)return reply(409)
    let scene
    try{scene=sceneFor(body.scene)}catch{return reply(400)}
    const profile=manifest.profiles[scene.profile]
    if(!profile?.id||!profile.version)return reply(503)
    const now=Date.now()
    for(const [id,at] of recent)if(now-at>60000)recent.delete(id)
    if(recent.has(body.id))return reply(409)
    if(recent.size>=12)return reply(429)
    recent.set(body.id,now)
    const c=active={key:body.id,id:profile.id}
    res.on('close',()=>{if(!res.writableEnded)void close(c)})
    try{
      const data=await post(c.id,'web-call',{call_direction:'inbound',context:scene.context})
      const {livekit_url:url,token,voice_session_id,room_name,config_source}=data
      if(!room_name||!voice_session_id)throw Error('Incomplete session')
      c.room={room_name,voice_session_id}
      const version=data.voice_agent_version
      const mismatch=version!=null&&String(version).replace(/^v/,'')!==String(profile.version).replace(/^v/,'')
      if(!token||typeof url!=='string'||!url.startsWith('wss://')||/draft/i.test(config_source)||mismatch||c.cancelled){
        void close(c)
        return reply(502)
      }
      c.timer=setTimeout(()=>void close(c),136000)
      c.timer.unref?.()
      return reply(200,{url,token})
    }catch{
      if(active===c)active=null
      void close(c)
      return reply(502)
    }
  }
  return {handle,shutdown:()=>close(active)}
}

export function localVoicePlugin(env){
  const install=server=>{
    const bridge=voiceBridge({apiKey:env.ACTAVA_API_KEY,base:env.ACTAVA_BASE_URL,
      environment:env.ACTAVA_ENV,org:env.ACTAVA_KEY_ORG_ID||env.ACTAVA_ORG_ID})
    server.middlewares.use(bridge.handle)
    server.httpServer?.once('close',()=>void bridge.shutdown())
  }
  return {name:'valedorn-local-voice',configureServer:install,configurePreviewServer:install}
}
