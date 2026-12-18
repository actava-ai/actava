// The browser is given fake audio hardware and voice endpoints are intercepted.
// No microphone, Actava credentials or upstream service is needed by this test.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdir} from 'node:fs/promises'

const out='output/playwright/voices'
await mkdir(out,{recursive:true})
const port=Number(process.env.VALE_PORT||4178)
const origin='http://127.0.0.1:'+port
const browser=await chromium.launch({headless:true,channel:'chrome',args:[
  '--enable-gpu','--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
  '--disable-background-timer-throttling','--disable-renderer-backgrounding'
]})
const page=await browser.newPage({viewport:{width:1366,height:768}})
page.setDefaultTimeout(6500)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const status=()=>page.locator('#speech [data-el=status]').textContent()
const slot=key=>page.locator('#speech [data-go='+key+']')
const shoot=name=>page.screenshot({path:out+'/'+name+'.png'})
let response=503,available=true
const starts=[],stops=[],held=new Map()
await page.route('**/*',async r=>{
  const request=r.request(),u=new URL(request.url())
  if(['data:','blob:'].includes(u.protocol))return r.continue()
  if(u.origin!==origin){errors.push('Unexpected network request to '+u.origin);return r.abort()}
  if(!u.pathname.startsWith('/api/voice/'))return r.continue()
  const method=u.pathname.split('/').pop()
  if(method==='status')return r.fulfill({json:{profiles:available?['system','mara','ysra']:[]}})
  const {id}=request.postDataJSON()
  if(method==='stop'){
    stops.push(id)
    held.get(id)?.()
    return r.fulfill({json:{}})
  }
  assert.equal(method,'start')
  starts.push(id)
  if(response==='hold'){
    await new Promise(res=>held.set(id,res))
    held.delete(id)
    return r.abort().catch(()=>{})
  }
  return r.fulfill({status:response,json:{}})
})
await page.addInitScript(()=>{
  const pad=window.pad={mapping:'standard',index:0,connected:true,
    buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
  const capture=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
  window.testTracks=[]
  navigator.mediaDevices.getUserMedia=async opts=>{
    const stream=await capture(opts)
    testTracks.push(...stream.getTracks())
    if(window.deferMic)await new Promise(r=>window.releasePermission=r)
    return stream
  }
})
const press=key=>page.keyboard.press(key)
const frame=async()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))))
const pad=async key=>{
  for(const value of [1,0]){
    await page.evaluate(([key,value])=>window.pad.buttons[key]={pressed:!!value,value},[key,value])
    await frame()
  }
}
const ready=async()=>{await slot('join').waitFor();await frame()}
const closed=async()=>{
  await page.locator('#speech').waitFor({state:'hidden'})
  await page.waitForFunction(()=>window.testTracks.every(t=>t.readyState==='ended'))
}
try{
  await page.goto(origin+'/?audit=1')
  await page.waitForFunction(()=>window.vale?.engine.tick>7,null,{timeout:48000})
  // Pause and use the controller to select the guide. Opening the panel
  // must consume the A press instead of also starting a call.
  await pad(9)
  await page.locator('#book.pause').waitFor()
  for(let i=0;i<10;i++){
    if(await page.locator('#book [data-go=system].targeted').count())break
    await pad(13)
  }
  await pad(0);await ready()
  assert.equal(await page.evaluate(()=>vale.hud.voice.packet.pad),1)
  assert.equal(await page.evaluate(()=>testTracks.length),0)
  await pad(12)
  await pad(1);await closed()
  await page.locator('#book.pause').waitFor()
  await pad(1)
  await page.waitForFunction(()=>vale.game.ready)
  await press('Tab')
  await page.locator('#book.journal [data-go=system]').click()
  await ready()
  await press('Escape')
  await page.locator('#book.journal').waitFor()
  await press('Escape')
  await page.waitForFunction(()=>vale.game.ready)
  // A config outage leaves topics and controls intact.
  available=false
  await press('y')
  await page.waitForFunction(()=>document.querySelector('#speech [data-el=status]').textContent==='Written dialogue')
  assert.equal(await slot('join').isVisible(),false)
  await press('4');await frame()
  assert.match(await page.locator('#speech [data-el=aux]').textContent(),/Rowan/)
  await press('Escape');await closed()
  available=true
  await press('y');await ready()
  // Permission may resolve long after the player has clicked Cancel.
  await page.evaluate(()=>{window.deferMic=true})
  await slot('join').click()
  await page.waitForFunction(()=>window.releasePermission)
  await slot('stop').click()
  await page.evaluate(()=>{window.deferMic=false;window.releasePermission()})
  await page.waitForFunction(()=>testTracks.length&&testTracks.every(t=>t.readyState==='ended'))
  assert.equal(starts.length,0)
  for(const [code,expect] of [[409,/Another voice session/],[429,/Too many starts/],[503,/unavailable/]]){
    response=code
    await slot('join').click()
    await page.waitForFunction(()=>!vale.hud.voice.busy&&testTracks.every(t=>t.readyState==='ended'))
    assert.match(await status(),expect)
    assert.ok(await page.locator('#speech [data-topic="1"]').isVisible())
  }
  response='hold'
  for(const mode of ['cancel','close','blur']){
    const request=page.waitForRequest(r=>r.url().endsWith('/api/voice/start'))
    await slot('join').click();await request
    if(mode==='cancel'){
      await slot('stop').click();await ready()
      await page.waitForFunction(()=>testTracks.every(t=>t.readyState==='ended'))
    }else if(mode==='close'){
      await press('Escape');await closed();await press('y');await ready()
    }else{
      await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await closed();await page.locator('#book.pause').waitFor()
      await press('Escape')
    }
  }
  await page.waitForFunction(()=>vale.game.ready)
  await frame()
  assert.equal(starts.length,6)
  assert.deepEqual([...new Set(starts)].sort(),[...new Set(stops)].sort())
  assert.equal(held.size,0)
  // A live or written aside during a pending sale can never approve it.
  await page.evaluate(()=>{
    const {game:g,follow}=vale
    const m=g.locals.find(m=>m.uid==='mara')
    const a=m.yaw+Math.PI
    g.warp(m.x-2.75,m.z,a,false);follow.reset(a)
    g.step=4;g.discover()
  })
  await frame()
  await press('e');await page.locator('#yes').waitFor()
  const silver=await page.evaluate(()=>vale.game.inventory.coin)
  await press('x');await ready()
  for(const size of [[1280,720],[1024,600],[800,600],[1920,1080]]){
    const [width,height]=size
    await page.setViewportSize({width,height});await frame()
    await slot('send').scrollIntoViewIfNeeded()
    const check=await page.evaluate(()=>{
      const node=document.getElementById('speech')
      const visible=[...node.querySelectorAll('button')].filter(b=>b.getClientRects().length)
      return {overflow:node.scrollWidth-node.clientWidth,bad:visible.filter(b=>{
        const {left,right}=b.getBoundingClientRect()
        return left<0||right>innerWidth
      }).map(b=>b.innerText)}
    })
    assert.equal(check.overflow,0)
    assert.deepEqual(check.bad,[])
    if(width===1280||width===800)await shoot('size-'+width)
  }
  await press('Escape')
  await page.locator('#yes').waitFor()
  assert.equal(await page.evaluate(()=>vale.game.inventory.coin),silver)
  assert.equal(await page.evaluate(()=>vale.game.bread.state),0)
  await press('Escape')
  assert.deepEqual(errors,[])
  console.log('Passed. Gamepad entry, journal return, offline fallback, late permission, six failed or cancelled starts, focus loss, pending sale, four layouts and microphone release.')
}catch(e){
  console.error(e.message,errors,await page.evaluate(()=>({speaker:window.vale?.hud.voice.packet?.who,
    page:window.vale?.hud.menu.page,status:document.querySelector('#speech [data-el=status]')?.textContent,
    active:document.activeElement?.outerHTML?.slice(0,90),target:document.querySelector('#book .targeted')?.dataset.go,
    tracks:window.testTracks?.map(t=>t.readyState)})).catch(()=>null))
  await shoot('edge-failure').catch(()=>{})
  process.exitCode=1
}finally{
  for(const resolve of held.values())resolve()
  await browser.close()
}
