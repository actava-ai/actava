import {createHmac,timingSafeEqual} from 'node:crypto'
import {sceneFor} from '../src/voice/scene.js'

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// A signed receipt lets a different function instance close only the issued room.
export function handler(op,{manifest={profiles:{}},host=process.env.VALEDORN_HOST,key=process.env.ACTAVA_API_KEY,request=fetch}={}){
  const enabled=!!host&&!!key&&!!manifest.base&&Object.keys(manifest.profiles).length>0
  const sign=value=>createHmac('sha256',key).update('valedorn-stop:'+value).digest()
  async function post(profile,route,body){
    const url=manifest.base+'/v1/voice-agents/'+encodeURIComponent(profile.id)+'/'+route
    const response=await request(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(18000),
      headers:{'X-API-Key':key,'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!response.ok)throw Error('Provider unavailable')
    if(route==='web-call')return response.json()
  }
  return async function voice(req,res){
    function reply(code,data={}){
      res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
      res.end(JSON.stringify(data))
    }
    const h=req.headers
    if(req.url.split('?')[0]!=='/api/voice/'+op||(host&&h.host!==host))return reply(403)
    if(op==='status'&&req.method==='GET')return reply(200,{profiles:enabled?Object.keys(manifest.profiles):[],hosted:true})
    if(req.method!=='POST'||h.origin!=='https://'+host||h['content-type']?.split(';')[0]!=='application/json')return reply(403)
    if(!enabled)return reply(503)
    let body
    try{
      let raw=''
      for await(const chunk of req){
        raw+=chunk
        if(raw.length>2048)return reply(413)
      }
      body=JSON.parse(raw)
      if(typeof body?.id!=='string'||!uuid.test(body.id)||Object.keys(body).length!==2)return reply(400)
    }catch{return reply(400)}
    if(op==='stop'){
      let profile,room
      try{
        const [encoded,sig,...extra]=body.receipt.split('.')
        if(extra.length||!sig||Buffer.from(sig,'base64url').toString('base64url')!==sig)return reply(403)
        if(!timingSafeEqual(sign(encoded),Buffer.from(sig,'base64url')))return reply(403)
        const record=JSON.parse(Buffer.from(encoded,'base64url'))
        if(record.id!==body.id||record.exp<Date.now())return reply(403)
        profile=manifest.profiles[record.profile]
        room=record.room
      }catch{return reply(403)}
      try{await post(profile,'test-session/stop',room);return reply(200)}catch{return reply(502)}
    }
    if(op!=='start')return reply(404)
    let scene
    try{scene=sceneFor(body.scene)}catch{return reply(400)}
    const profile=manifest.profiles[scene.profile]
    if(!profile?.id||!profile.version)return reply(503)
    try{
      const data=await post(profile,'web-call',{call_direction:'inbound',context:scene.context})
      const {livekit_url:url,token,voice_session_id,room_name,config_source,voice_agent_version:v}=data
      if(!room_name||!voice_session_id)return reply(502)
      const room={room_name,voice_session_id}
      if(!token||typeof url!=='string'||!url.startsWith('wss://')||/draft/i.test(config_source)||
        (v!=null&&String(v).replace(/^v/,'')!==String(profile.version).replace(/^v/,''))||res.destroyed){
        await post(profile,'test-session/stop',room)
        return reply(502)
      }
      const encoded=Buffer.from(JSON.stringify({id:body.id,profile:scene.profile,room,exp:Date.now()+300000})).toString('base64url')
      return reply(200,{url,token,receipt:encoded+'.'+sign(encoded).toString('base64url')})
    }catch{return reply(502)}
  }
}
