import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {handler} from '../voice/hosted.mjs'
import {randomUUID} from 'node:crypto'

import {deployment} from './fixture.mjs'

const host='game.example.invalid'
const scene={who:'ysra',stage:1,place:2,minute:744,sky:0,met:0,sale:0,scare:0,bell:0,doing:0}
const id=randomUUID()
const requests=[]
async function provider(url,options){
  requests.push([url,JSON.parse(options.body)])
  return Response.json({livekit_url:'wss://room.example',token:'temporary',voice_session_id:'session',room_name:'test'})
}
async function invoke(op,body,origin='https://'+host){
  const req=Object.assign(Readable.from([JSON.stringify(body)]),{method:'POST',url:'/api/voice/'+op,headers:{host,origin,'content-type':'application/json'}})
  let status,data
  await handler(op,{host,manifest:deployment,key:'mock-secret',request:provider})(req,{writeHead(code){status=code},end(raw){data=JSON.parse(raw)}})
  return {status,data}
}
test('hosted calls bind cleanup across instances to a signed room and browser call ID',async()=>{
  assert.equal((await invoke('start',{id,scene},'https://example.com')).status,403)
  assert.equal((await invoke('start',{id,scene:{...scene,prompt:'extra'}})).status,400)
  assert.equal(requests.length,0)
  const {status,data}=await invoke('start',{id,scene})
  assert.equal(status,200)
  assert.equal(data.token,'temporary')
  assert.equal((await invoke('stop',{id:randomUUID(),receipt:data.receipt})).status,403)
  assert.equal((await invoke('stop',{id,receipt:'x'+data.receipt})).status,403)
  assert.equal((await invoke('stop',{id,receipt:data.receipt+'.extra'})).status,403)
  assert.equal(requests.length,1)
  assert.equal((await invoke('stop',{id,receipt:data.receipt})).status,200)
  assert.deepEqual(requests[1][1],{voice_session_id:'session',room_name:'test'})
})
