// No sockets or credentials. Exercise the same middleware as Vite, with an
// isolated request log and a simulated upstream for every test.
import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {randomUUID} from 'node:crypto'
import {Readable} from 'node:stream'
import {voiceBridge} from '../voice/server.mjs'
import {deployment} from './fixture.mjs'

const scene={who:'mara',minute:628,sky:0,place:2,met:0,sale:1,scare:0,bell:1,doing:0,note:1}
const packet=()=>({id:randomUUID(),scene})
const host='127.0.0.1:5178',origin='http://'+host
const config={manifest:deployment,apiKey:'placeholder-for-server-only',base:deployment.base,environment:deployment.environment,org:deployment.org}
const good={room_name:'testing-room',voice_session_id:'testing-session',livekit_url:'wss://example.invalid',token:'single-call',config_source:'live',voice_agent_version:'3'}
const response=body=>new Response(JSON.stringify(body),{status:200})
function fixture(options={},answer=()=>response(good)){
  const calls=[]
  const request=async(url,opts)=>{
    calls.push({url,body:JSON.parse(opts.body),opts})
    if(url.endsWith('/test-session/stop'))return new Response(null,{status:204})
    return answer()
  }
  const bridge=voiceBridge({...config,...options,request})
  async function send(route,body,{headers,peer='127.0.0.1',res=new EventEmitter()}={}){
    const req=Readable.from(typeof body==='string'?[body]:[JSON.stringify(body||{})])
    req.headers={host,origin,'content-type':'application/json',...headers}
    req.url='/api/voice/'+route
    req.socket={remoteAddress:peer}
    req.method=route==='status'?'GET':'POST'
    const r={}
    res.writeHead=(status,headers)=>{r.status=status;r.headers=headers}
    res.end=text=>{res.writableEnded=true;r.body=JSON.parse(text)}
    await bridge.handle(req,res,()=>assert.fail('Unexpected fallthrough'))
    return r
  }
  return {...bridge,calls,send}
}

test('no configured project, wrong organization, base or environment cannot start a call',async()=>{
  for(const opts of [{apiKey:''},{org:'unrelated'},{base:'https://example.invalid'},{environment:'other'}]){
    const {send,calls}=fixture(opts)
    assert.deepEqual((await send('status')).body,{profiles:[]})
    assert.equal((await send('start',packet())).status,503)
    assert.equal(calls.length,0)
  }
})
test('only a local, same-origin request with an explicit scene can start',async()=>{
  const {send,calls}=fixture()
  for(const headers of [{origin:null},{origin:'https://example.invalid'},{host:'local.example.invalid'},{'content-type':'text/plain'}]){
    assert.equal((await send('start',packet(),{headers})).status,403)
  }
  assert.equal((await send('status',null,{peer:'192.0.2.120'})).status,403)
  for(const bad of ['{',null,'[]',{id:'test',scene},{...packet(),context:'override'},{...packet(),voice_agent_id:'test'},
    {...packet(),scene:{...scene,hp:88}},{...packet(),scene:{...scene,who:'unknown-id'}}]){
    assert.equal((await send('start',bad)).status,400)
  }
  assert.equal((await send('start','x'.repeat(1600))).status,413)
  assert.equal((await send('else',packet())).status,404)
  assert.equal(calls.length,0)
})
test('use a whitelisted published profile, return only short-lived room access',async()=>{
  const {send,calls,shutdown}=fixture()
  const available=await send('status')
  assert.deepEqual(available.body,{profiles:Object.keys(deployment.profiles)})
  const ask=packet(),{id}=ask
  const {status,headers,body}=await send('start',ask)
  assert.equal(status,200)
  assert.equal(headers['Cache-Control'],'no-store')
  assert.deepEqual(body,{url:good.livekit_url,token:good.token})
  assert.equal(calls.length,1)
  const [call]=calls
  assert.equal(call.url,config.base+'/v1/voice-agents/'+deployment.profiles.mara.id+'/web-call')
  assert.equal(call.opts.headers['X-API-Key'],config.apiKey)
  assert.equal(call.opts.redirect,'error')
  assert.deepEqual(Object.keys(call.body).sort(),['call_direction','context'])
  assert.equal(call.body.call_direction,'inbound')
  assert.match(call.body.context,/You are Mara/)
  assert.match(call.body.context,/bought from me/)
  assert.doesNotMatch(call.body.context,/Private journal|silver in your purse|placeholder-for-server/)
  assert.equal((await send('start',packet())).status,409)
  await send('stop',{id:randomUUID()})
  assert.equal(calls.length,1)
  assert.equal((await send('stop',{id})).status,200)
  assert.deepEqual(calls[1].body,{room_name:good.room_name,voice_session_id:good.voice_session_id})
  assert.match(calls[1].url,/test-session\/stop$/)
  await Promise.all([shutdown(),send('stop',{id})])
  assert.equal((await send('start',ask)).status,409)
  assert.equal(calls.length,2)
})
test('a cancelled call stops exactly once even if the room arrives late',async()=>{
  for(const disconnect of [true,false]){
    let resolve,entered
    const opening=new Promise(r=>entered=r)
    const {send,calls,shutdown}=fixture({},()=>new Promise(r=>{resolve=r;entered()}))
    const ask=packet(),res=new EventEmitter()
    const pending=send('start',ask,{res})
    await opening
    if(disconnect){res.destroyed=true;res.emit('close')}
    else await send('stop',{id:ask.id})
    assert.equal(calls.length,1)
    resolve(response(good))
    const r=await pending
    assert.equal(r.status,disconnect?undefined:502)
    await shutdown()
    assert.equal(calls.length,2)
    assert.match(calls[1].url,/test-session\/stop$/)
  }
})
test('an unexpected upstream release, draft or invalid media endpoint releases any room',async()=>{
  for(const change of [{voice_agent_version:'v2'},{config_source:'draft'},{livekit_url:'ws://invalid'},{token:null}]){
    const {calls,send,shutdown}=fixture({},()=>response({...good,...change}))
    const r=await send('start',packet())
    assert.equal(r.status,502)
    assert.deepEqual(r.body,{})
    await shutdown()
    assert.equal(calls.length,2)
  }
})
test('upstream failure is private, retry works, rapid room creation is limited',async()=>{
  let attempts=0
  const {calls,send,shutdown}=fixture({},()=>++attempts===1?new Response('private failure',{status:403}):response(good))
  const r=await send('start',packet())
  assert.equal(r.status,502)
  assert.deepEqual(r.body,{})
  for(let i=1;i<12;i++){
    const ask=packet()
    assert.equal((await send('start',ask)).status,200)
    await send('stop',{id:ask.id})
  }
  assert.equal((await send('start',packet())).status,429)
  assert.equal(calls.length,23)
  await shutdown()
})
