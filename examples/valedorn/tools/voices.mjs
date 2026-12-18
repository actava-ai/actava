// Run locally against Vite. --live is the only path with permission to open
// a paid room. A synthetic microphone is required, including for live calls.
import {chromium} from 'playwright'
import {mkdir,stat,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const live=process.argv.includes('--live')
const portable=process.argv.includes('--portable')
const hosted=process.argv.includes('--hosted')
assert(!hosted||!portable)
const who=process.env.SPEAKER||'system'
const trial=process.env.TRIAL||who
assert(/^[a-z0-9-]+$/.test(trial))
const audio=process.env.SYNTHETIC_AUDIO
if(live){
  assert(!portable&&audio,'Live calls require SYNTHETIC_AUDIO pointing to a WAV file with about 10 seconds of initial silence.')
  assert((await stat(audio)).isFile())
}
assert(/^[a-z0-9-]+$/.test(who))
const out=hosted?'output/playwright/production':'output/playwright/voices'
await mkdir(out,{recursive:true})
const args=['--enable-gpu','--mute-audio','--disable-background-timer-throttling','--use-fake-device-for-media-stream','--disable-renderer-backgrounding']
if(live)args.push('--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+resolve(audio)+'%noloop')
const browser=await chromium.launch({headless:true,channel:'chrome',args})
const page=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[],requests=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{
  const url=new URL(r.url())
  if(url.pathname.startsWith('/api/voice/'))requests.push([url.pathname.split('/').pop(),r.status()])
})
if(!live)await page.route('**/api/voice/start',r=>{
  errors.push('Unexpected call in offline test');return r.abort()
})
const shoot=name=>page.screenshot({path:out+'/'+name+'.png'})
const press=key=>page.keyboard.press(key)
const actor=async id=>page.evaluate(id=>{
  const {game:g,follow,hud}=vale
  const m=g.locals.find(m=>m.uid===id)
  const a=m.yaw
  const d=m.trade!=null?2.8:m.regent?2.52:m.seated?2.26:2.64
  g.warp(m.x-Math.sin(a)*d,m.z-Math.cos(a)*d,a+Math.PI,false)
  follow.reset(a+Math.PI)
  g.changeHour('Amber')
  g.changeWeather('Fair')
  g.discover()
  return hud.voice.find()?.uid
},id)
const accept=page.locator('#speech [data-go=accept]')
const status=page.locator('#speech [data-el=status]')
const open=async id=>{
  if(id==='system')await press('y')
  else{
    const found=await actor(id)
    if(found!==id)throw Error('Reticle aimed at '+id+', selected '+found)
    await press(live&&id==='ysra'?'e':'x')
  }
  await page.locator('#speech').waitFor({state:'visible',timeout:4000})
  await page.waitForFunction(()=>!document.querySelector('#speech [data-el=status]').textContent.includes('Checking'))
  assert.equal(await page.evaluate(()=>vale.hud.voice.packet.who),id)
  assert.equal(await page.locator('#speech [data-go=join]').count(),0)
  if(!live)await page.waitForFunction(()=>!vale.hud.voice.busy)
}
const close=async()=>{
  await press('Escape')
  await page.locator('#speech').waitFor({state:'hidden',timeout:4000})
}
try{
  if(portable)await page.context().setOffline(true)
  if(hosted&&!process.env.VALEDORN_HOST)throw Error('Set VALEDORN_HOST to the host you control.')
  const base=hosted?'https://'+process.env.VALEDORN_HOST+'/':portable?pathToFileURL(resolve('output/Valedorn.html')).href:'http://127.0.0.1:'+(process.env.VALE_PORT||5178)+'/'
  await page.goto(base+'?audit=1',{timeout:60000})
  await page.waitForFunction(()=>window.failure||window.vale?.engine.tick>8,null,{timeout:hosted?180000:45000})
  if(hosted)console.log('WebGPU launch',await page.evaluate(()=>({ms:Math.round(performance.now()),packs:performance.getEntriesByType('resource').filter(f=>f.name.endsWith('.bin')).length,failed:!!window.failure})))
  assert(!await page.evaluate(()=>window.failure))
  await page.waitForTimeout(700)
  if(live){
    if(who!=='ysra')await page.evaluate(()=>{
      const {game:g}=vale
      g.step=1
      for(const e of g.enemies.filter(e=>e.camp===0).slice(1))e.dead=true
      g.player.hp=38
      g.inventory.tonic=1
    })
    if(trial==='remedy')await page.evaluate(()=>{
      const g=vale.game
      g.inventory.coin=0;g.inventory.tonic=0;g.picked.add(0)
    })
    if(who==='carrier'){
      await page.evaluate(()=>{vale.game.step=4})
      await page.route('**/api/voice/status',r=>r.fulfill({json:{profiles:[]}}),{times:1})
      await open('mara')
      await page.locator('#speech [data-go=send]').click()
      await close()
      const id=await page.evaluate(()=>{
        const {game:g,follow,hud}=vale
        g.warp(-3,3,0,false)
        for(let k=0;k<60*125&&g.bread.state===1;k++){g.time+=1/60;g.updateCrowd(1/60)}
        const m=g.locals.find(m=>m.uid===g.bread.carrier)
        if(!m)throw Error('Missing carrier')
        const yaw=-Math.PI/2
        g.warp(m.x-2.15,m.z,yaw,false);follow.reset(yaw)
        if(hud.voice.find()?.uid!==m.uid)throw Error('The courier is out of sight')
        return m.uid
      })
      await press('x')
      await page.locator('#speech').waitFor()
      assert.equal(await page.evaluate(()=>vale.hud.voice.packet.who),id)
  assert.equal(await page.locator('#speech [data-go=join]').count(),0)
  if(!live)await page.waitForFunction(()=>!vale.hud.voice.busy)
      await page.waitForFunction(()=>vale.hud.voice.busy)
    }else await open(who)
    assert(await page.evaluate(()=>vale.hud.voice.busy),'Auto-connect failed')
    await page.evaluate(()=>{
      const el=document.querySelector('#speech [data-el=words]')
      window.replyLog=[]
      new MutationObserver(()=>window.replyLog.push({t:Math.round(performance.now()),line:el.textContent})).observe(el,{subtree:true,childList:true,characterData:true})
    })
    const start=await page.evaluate(()=>performance.now())
    await page.waitForFunction(()=>vale.hud.voice.call?.connected||!vale.hud.voice.busy,null,{timeout:41000})
    const liveState=await status.innerText()
    console.log('Voice state',liveState)
    assert(await page.evaluate(()=>!!vale.hud.voice.call?.connected),'Join failed')
    const stats=await page.evaluate(start=>{
      const c=vale.hud.voice.call
      window.testMic=c.mic.mediaStreamTrack
      window.audioEdges=[]
      window.testMeters=new Map()
      window.peakVoice=0
      const buf=new Float32Array(512)
      let before=false
      const observe=()=>{
        if(c.closed)return
        window.peakVoice=Math.max(peakVoice,c.speech)
        for(const [track,nodes] of c.tracks){
          const key=track.mediaStreamTrack
          if(!testMeters.has(key))testMeters.set(key,{max:0,loud:0,seconds:[],rtcPeak:0,graph:nodes.chain.map(n=>n.constructor.name)})
          const stats=testMeters.get(key)
          stats.rtcPeak=Math.max(stats.rtcPeak,nodes.participant?.audioLevel||0)
          const analyser=nodes.chain.find(n=>n.getFloatTimeDomainData)
          if(!analyser)continue
          analyser.getFloatTimeDomainData(buf)
          let sum=0
          for(const x of buf)sum+=x*x
          const v=Math.sqrt(sum/buf.length)
          const sec=Math.floor((performance.now()-c.started)/1000)
          stats.seconds[sec]=Math.max(stats.seconds[sec]||0,Math.round(10000*v)/10000)
          if(v>.006)stats.loud++
          stats.max=Math.max(v,stats.max)
        }
        const on=c.speech>.05
        if(on!==before){window.audioEdges.push([Math.round(performance.now()-c.started),on]);before=on}
        requestAnimationFrame(observe)
      }
      observe()
      return {toJoinMs:Math.round(c.connected-c.started),buttonToJoinMs:Math.round(c.connected-start),speaker:vale.hud.voice.packet.who}
    },start)
    await page.waitForFunction(()=>!!vale.hud.voice.call?.firstAudio||!vale.hud.voice.busy,null,{timeout:26000})
    console.log('Audio',await page.evaluate(()=>({heard:!!vale.hud.voice.call?.firstAudio,lines:window.replyLog.length,feedback:document.querySelector('#speech [data-el=status]').textContent})))
    const expected=process.env.EXPECT||'one raider|one .*standing|1 raider|one .*left|single raider'
    const expectedTurns=expected.split(';;;')
    for(const [i,pattern] of expectedTurns.entries()){
      const after=i===0?0:24000
      await page.waitForFunction(({pattern,after})=>!vale.hud.voice.busy||window.replyLog.some(v=>v.t>=vale.hud.voice.call.started+after&&new RegExp(pattern,'i').test(v.line)),{pattern,after},{timeout:36000})
      await page.waitForTimeout(2300)
      await shoot('call-'+trial+(i===expectedTurns.length-1?'':'-'+i))
    }
    const result=await page.evaluate(()=>{
      const c=vale.hud.voice.call
      const words=window.replyLog.filter((v,i,a)=>v.line&&v.line!=='…'&&!a[i+1]?.line.startsWith(v.line))
      const starts=[]
      for(const [i,[time,active]] of audioEdges.entries()){
        if(active&&(i===0||time-audioEdges[i-1][0]>1500))starts.push(time)
      }
      return {firstAudioMs:c?.firstAudio?Math.round(c.firstAudio-c.started):null,starts,peakVoice:window.peakVoice,meters:[...window.testMeters.values()],lines:words.map(v=>v.line)}
    })
    assert(result.firstAudioMs>0)
    assert(result.peakVoice>.12&&result.meters.some(m=>m.loud>12),'No audible speech reached the voice graph')
    assert(result.starts.length>=2,'Expected an audible greeting and reply')
    if(who==='carrier'){
      assert(result.lines.some(s=>/Mara/i.test(s)&&/Bran|baker/i.test(s)))
      assert(!result.lines.some(s=>/Bran (already |has )?saved|delivered it|already set aside/i.test(s)))
    }
    console.log(JSON.stringify({...stats,...result}))
    for(const pattern of expectedTurns)assert(result.lines.some(s=>new RegExp(pattern,'i').test(s)))
    await writeFile(out+'/call-'+trial+'.json',JSON.stringify({...stats,...result},null,2))
    await press('m')
    await page.waitForFunction(()=>!window.testMic.enabled)
    await page.keyboard.down('Space')
    await page.waitForFunction(()=>window.testMic.enabled)
    await page.keyboard.up('Space')
    await page.waitForFunction(()=>!window.testMic.enabled)
    if(who==='ysra'){
      assert.equal(await page.evaluate(()=>vale.game.step),0)
      await accept.click()
      assert.equal(await page.evaluate(()=>vale.game.step),1)
    }else await close()
    assert.equal(await page.evaluate(()=>testMic.readyState),'ended')
    await page.waitForTimeout(1600)
    assert(requests.some(([method,code])=>method==='stop'&&code===200))
  }else{
    await page.context().grantPermissions([])
    await shoot('approach')
    await open('system')
    await page.waitForTimeout(390)
    await shoot(portable?'offline':'guide')
    await page.locator('#speech [data-topic="2"]').click()
    assert.match(await page.locator('#speech [data-el=words]').textContent(),/14 silver/)
    if(!portable&&await page.evaluate(()=>vale.hud.voice.available)){
      assert.match(await status.innerText(),/denied|No microphone/)
      await shoot('denied')
    }
    await close()
    await open('ysra')
    await accept.waitFor()
    await shoot('ysra')
    await page.locator('#speech [data-go=later]').click()
    assert.equal(await page.evaluate(()=>vale.game.step),0)
    await press('e')
    await accept.waitFor({timeout:4500})
    assert.equal(await page.evaluate(()=>vale.hud.voice.profile),'ysra')
    await accept.click()
    assert.equal(await page.evaluate(()=>vale.game.step),1)
    await page.evaluate(()=>{vale.game.step=4})
    await open('mara')
    await page.waitForTimeout(550)
    await shoot('mara')
    await page.locator('#speech [data-go=send]').click()
    assert.equal(await page.evaluate(()=>vale.game.bread.state),1)
    await close()
    await page.waitForFunction(()=>vale.company.dispatch.note.visible)
    // Advance the real simulation to the handoff. No teleporting either courier
    // or setting their identity to match a fixture.
    const id=await page.evaluate(()=>{
      const {game:g,follow}=vale
      g.warp(-3,3,0,false)
      for(let k=0;k<60*125&&g.bread.state===1;k++){g.time+=1/60;g.updateCrowd(1/60)}
      const m=g.locals.find(m=>m.uid===g.bread.carrier)
      if(!m)throw Error('Nobody collected the note')
      const yaw=Math.atan2(-m.x+1,-m.z+10)
      g.warp(1,10,yaw,false);follow.reset(yaw)
      return m.uid
    })
    assert(['loaf-7','loaf-10'].includes(id))
    await page.waitForTimeout(460)
    await shoot('courier')
    assert.equal(await page.evaluate(()=>{
      const {game:g,company:c}=vale
      const m=g.locals.find(m=>m.uid===g.bread.carrier)
      const center=c.dispatch.note.sphere.center
      return c.dispatch.note.visible&&m.letter&&center.distanceTo(m.rig.point('hand.R'))<.32&&!c.dispatch.bread.visible
    }),true)
    await page.evaluate(()=>{
      const {game:g}=vale
      const m=g.locals.find(m=>m.uid===g.bread.carrier)
      for(let k=0;k<60*4&&g.bread.state===2;k++){g.time+=1/60;g.updateCrowd(1/60)}
      const a=m.yaw+.77,x=m.x-2.18*Math.sin(a),z=m.z-2.18*Math.cos(a)
      vale.look(x,m.y+1.16,z,m.x,m.y+1.14,m.z,36)
      vale.hud.hidden=true
    })
    await page.waitForTimeout(130)
    await shoot('letter')
    await page.evaluate(()=>{
      const {game:g}=vale
      for(let k=0;k<60*135&&g.bread.state===2;k++){g.time+=1/60;g.updateCrowd(1/60)}
      if(g.bread.state!==3)throw Error('Letter not delivered')
      const m=g.traders.find(m=>m.uid==='bran')
      vale.look(m.x-2.32,m.y+1.61,m.z+1.01,m.x-.6,m.y+1.29,m.z+.38,43)
    })
    await page.waitForTimeout(370)
    await shoot('loaf')
    assert.equal(await page.evaluate(()=>vale.company.dispatch.bread.visible&&!vale.company.dispatch.note.visible),true)
    await page.evaluate(()=>{vale.returnToPlay();vale.hud.hidden=false})
    await open('bran')
    assert.match(await page.locator('#speech [data-el=words]').textContent(),/watch/)
    await shoot('bran')
    await close()
    await open('elowen')
    await shoot('elowen')
    await close()
    await open('merrin')
    await shoot('inn')
    await close()
    await press('k')
    await page.locator('#book [data-go=system]').click()
    await page.locator('#speech').waitFor()
    await close()
    await page.locator('#book').waitFor()
    await press('Escape')
    await page.waitForFunction(()=>vale.game.ready)
    assert(!requests.some(r=>r[0]==='start'))
    if(portable)assert.equal(requests.length,0)
  }
  assert.deepEqual(errors,[])
  console.log('Checked',live?'LiveKit call, reply, mute, hold-to-talk and cleanup':hosted?'production game and courier quest':portable?'offline game':'local dialogue, cancellation, quest and menus',requests.length,'local responses')
}catch(e){
  console.error(e.message,errors,requests)
  console.error(await page.evaluate(()=>({state:document.querySelector('#speech [data-el=status]')?.textContent,lines:window.replyLog?.filter((v,i,a)=>v.line&&!a[i+1]?.line.startsWith(v.line)),menu:window.vale?.hud.menu.page,subject:window.vale?.game.dialog?.person?.uid})).catch(()=>null))
  await shoot('failed-'+who).catch(()=>{})
  process.exitCode=1
}finally{
  await page.evaluate(()=>window.vale?.hud.voice.active&&vale.hud.voice.close()).catch(()=>{})
  if(live&&process.exitCode)await page.waitForTimeout(1300)
  await browser.close()
}
