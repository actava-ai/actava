/** Drive a full campaign by browser input, recording presented frame intervals.
 * No warps, clock changes, damage modifiers or writes to gameplay state.
 * Run with "photos" to capture the main milestones (affects timings).
 */
import {duelControls,northernRoad} from './osric.mjs'
import {huntControls} from './hunt.mjs'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
const args=process.argv.slice(2)
const {width=1920,height=Math.round(width*9/16),port=5178,quality='High',name='campaign'}=Object.fromEntries(args.filter(a=>a.includes('=')).map(a=>a.split('=')))
const out='output/playwright/'+name
await mkdir(out,{recursive:true})
const url='http://127.0.0.1:'+port+'/?audit=1'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--no-first-run','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
const page=await browser.newPage({viewport:{width:+width,height:+height}})
// Keep a configured development server offline too. No microphone or paid session.
await page.context().grantPermissions([])
await page.route('**/api/voice/**',route=>route.request().url().endsWith('/api/voice/status')
  ?route.fulfill({json:{profiles:[]}}):route.abort())
const errors=[]
let statusChecks=0,voiceRequests=0
page.on('request',request=>{
  const u=new URL(request.url())
  if(u.pathname==='/api/voice/status'){statusChecks++;return}
  if(u.pathname.startsWith('/api/voice/')||u.hostname.endsWith('.actava.ai')||/\/assets\/call-[^/]+\.js$/.test(u.pathname))voiceRequests++
})
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.on('console',m=>{if(['error','warning','info'].includes(m.type()))console.log(m.text().slice(0,510));if(m.type()==='error')errors.push(m.text())})
page.on('requestfailed',r=>errors.push(r.url()))
const photos=args.includes('photos')
const save=async s=>page.screenshot({path:out+'/'+s+'.png'})
if(photos)await page.exposeFunction('captureCheckpoint',save)
try{
  await page.goto(url)
  await page.waitForFunction(()=>window.failure||window.vale?.engine.tick>6,null,{timeout:30000})
  assert.equal(await page.evaluate(()=>!!window.failure),false)
  await page.evaluate(q=>{
    vale.hud.menu.settings.graphics=q
    vale.hud.menu.apply()
    vale.engine.timer.enabled=true
  },quality)
  if(args.includes('oath')){
    await page.addScriptTag({content:'window.duelInput='+duelControls.toString()})
    await page.addScriptTag({content:'window.northernRoad='+northernRoad.toString()})
  }
  if(args.includes('hunt')||args.includes('oath'))await page.addScriptTag({content:'window.huntInput='+huntControls.toString()})
  await page.keyboard.press('e')
  await page.mouse.move(+width*.56,+height*.435)
  await page.mouse.down({button:'middle'})
  await page.waitForFunction(()=>vale.game.player.mounted&&vale.engine.tick>94)
  const timeout=setTimeout(()=>{console.error('Playback timeout');page.close()},args.includes('oath')?530000:185000)
  const run=await page.evaluate(async storm=>{
    const {game:g,engine:e,input,follow}=vale
    const p=g.player
    const pause=n=>new Promise(res=>{const check=()=>--n<=0?res():requestAnimationFrame(check);requestAnimationFrame(check)})
    const frame=()=>new Promise(res=>requestAnimationFrame(res))
    const held=new Set(),marks=[],raw=[]
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
    const face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
    const clamp=(x,limit)=>Math.min(limit,Math.max(-limit,x))
    const check=(condition,message)=>{if(!condition)throw Error(message+' at ('+[p.x.toFixed(2),p.z.toFixed(2)]+') step '+g.step+' near '+(g.ctx?.id||'nothing'))}
    const key=(code,down)=>{
      if(down===held.has(code))return
      if(down)held.add(code);else held.delete(code)
      input.canvas.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true,bubbles:true}))
    }
    const release=()=>{for(const k of held)key(k,false)}
    const tap=code=>{key(code,true);key(code,false)}
    const look=(yaw,pitch=.137)=>{
      const movementX=clamp(Math.round(wrap(follow.yaw-yaw)/.0037/input.sensitivity),53)
      const movementY=clamp(Math.round((pitch-follow.pitch)/.0031/input.sensitivity),26)
      window.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY}))
    }
    let recording=true,prev=null,segment='Crown Road'
    const observe=t=>{
      if(!recording)return
      if(prev!==null)raw.push([segment,Math.round((t-prev)*100)/100,e.tick,Math.round(p.x*10)/10,Math.round(p.z*10)/10,Math.round(g.time*10)/10,e.timer.last?.span||0])
      prev=t
      requestAnimationFrame(observe)
    }
    requestAnimationFrame(observe)
    const mark=async(name,next)=>{
      const details={name,elapsed:+g.time.toFixed(1),step:g.step,mounted:p.mounted,at:[+p.x.toFixed(2),+p.z.toFixed(2)],health:Math.round(p.hp),stamina:Math.round(p.stamina),weather:g.weather,region:g.region}
      marks.push(details)
      console.info(JSON.stringify(details))
      if(window.captureCheckpoint)await window.captureCheckpoint(name)
      if(next)segment=next
    }
    async function travel(goal,{range=1.24,interrupt=false,stop=true}={}){
      const route=()=>g.path.find(p,goal).slice(1).concat(goal)
      let path=route(),i=0,still=0,prev=dist(p,path[0])
      let attempts=0
      const began=g.time
      key('KeyW',true)
      while(true){
        check(!p.dead&&g.time-began<69,'Ride took too long or ended in battle')
        if(interrupt&&g.inCombat)break
        const remaining=dist(p,goal)
        if(remaining<range)break
        let near=dist(p,path[i])
        if(i+1<path.length&&(near<(p.mounted?1.34:.7)||remaining<3.47)){
          i++;still=0;near=prev=dist(p,path[i])
        }
        const aim=face(p,path[i])
        const sharp=Math.abs(wrap(aim-p.yaw))
        key('ShiftLeft',remaining>11.6&&p.stamina>18&&sharp<.741)
        key('AltLeft',remaining<4.5||sharp>1.11)
        look(aim,p.mounted?.157:.162)
        await frame()
        const d=dist(p,path[i])
        still=d>prev-.001?still+1:Math.max(0,still-1)
        if(still>76){
          check(++attempts<3,'Blocked toward '+JSON.stringify(path[i])+' goal '+JSON.stringify(goal))
          release();key('KeyS',true);await pause(16);release()
          path=route();i=still=0;key('KeyW',true)
        }
        prev=d
      }
      release()
      if(stop)await pause(28)
    }
    const use=async id=>{
      check(g.ctx?.id===id,'Expected action '+id)
      tap('KeyE')
      await pause(5)
    }
    await mark('01-start','Ride to town')
    await travel({x:0,z:59},{range:1.53,stop:false})
    await mark('02-kings-span')
    await travel({x:-4.41,z:5.53},{range:2.48})
    await mark('03-dawnmarket','Dawnmarket')
    await use('brief')
    const voice=vale.hud.voice
    check(voice.active&&voice.brief&&voice.profile==='ysra'&&voice.packet.who==='ysra','Missing Captain Ysra briefing')
    check(g.step===0&&document.querySelector('#speech [data-go="accept"]')?.getClientRects().length,'Missing quest choice')
    await pause(81)
    await mark('04-oath')
    tap('KeyE');await pause(22)
    check(!voice.active&&g.step===1,'Briefing declined')
    if(storm){tap('KeyT');await pause(7);tap('KeyT');await pause(7);tap('KeyT');await pause(74)}
    await mark('05-eastbound','Ride to priory')
    await travel({x:80,z:-11},{range:1.51,stop:false})
    await mark('06-east-gate')
    await travel({x:162,z:-28},{range:1.44})
    await use('dismount')
    await pause(32)
    check(!p.mounted,'Could not dismount')
    await mark('07-priory','Combat')
    await travel({x:162,z:-39},{interrupt:true,stop:false})
    check(g.inCombat,'Raider did not react')
    const start=g.time
    let guards=0,hits=0,marked=false,parry=false
    while(g.remaining){
      check(!p.dead&&g.time-start<51,'Battle lost')
      const score=m=>dist(m,p)+1.29*Math.abs(wrap(face(p,m)-g.yaw))
      const target=g.enemies.filter(m=>!m.dead&&m.camp===0).sort((a,b)=>score(a)-score(b))[0]
      const distance=dist(target,p)
      const diff=Math.abs(wrap(follow.currentYaw-face(p,target)))
      look(face(p,target),.193)
      key('KeyW',distance>1.89&&diff<1.229)
      if(p.hp<54&&g.inventory.tonic>0)tap('KeyR')
      const coming=g.enemies.some(m=>!m.dead&&dist(m,p)<2.51&&m.action?.type==='cleave'&&Math.abs(wrap(face(p,m)-p.yaw))<1.616&&m.action.contact*m.action.duration-m.action.t<.227&&!m.action.connected)
      if(coming&&!parry)guards++
      parry=coming
      key('KeyQ',parry)
      const ready=!p.action||p.action.type!=='stagger'&&p.action.t>.736*p.action.duration
      if(ready&&distance<2.28&&p.stamina>=12&&!coming&&diff<1.03){
        hits++;tap(target.shield>.41&&p.stamina>=25?'KeyF':'KeyJ')
      }
      if(!marked&&p.action?.type==='strike'&&p.action.t>.167){
        marked=true;await mark('08-duel')
      }
      await frame()
    }
    release();await pause(35)
    check(g.step===2&&p.hp>0,'Cannot recover the bronze clapper')
    await mark('09-victory','Retrieve clapper')
    await travel({x:163,z:-56.2},{range:2.52})
    await mark('10-altar')
    await use('take')
    check(g.step===3,'Clapper missing')
    await mark('11-return','On foot to market')
    await travel({x:78,z:-11},{stop:false})
    await mark('12-approach')
    await travel({x:-8.47,z:0},{range:3.83})
    await mark('13-bell','Ringing the bell')
    await use('finish')
    await pause(89)
    check(g.dialog?.finish&&p.maxHp===120&&g.inventory.coin===93&&g.step===4,'Final reward missing')
    await mark('14-reward')
    tap('Enter');await pause(20)
    const last={...p}
    key('KeyS',true);await pause(62);release()
    check(g.objective===null&&dist(last,p)>.648&&g.ready,'Free roam did not resume')
    await mark('15-free-roam')
    if(window.huntInput){
      segment='North road'
      await travel({x:-4.41,z:5.53},{range:2.59})
      await use('offer')
      check(g.dialog?.accept==='Take the hunt','Hunt unavailable')
      await mark('16-commission')
      tap('Enter');await pause(27)
      check(g.hunt===1&&g.objective?.name==='The ward horn','Horn not tracked')
      await travel({x:-9,z:-91},{range:1.95,stop:false})
      await mark('17-north-gate')
      await travel({x:29.98,z:-125.79},{range:.41})
      check(g.ctx?.id==='horn','Failed to reach the ward horn')
      look(0)
      await mark('18-ward-horn','Ashwing')
      await use('horn')
      const t=g.time
      const seen=new Set()
      let count=0
      while(g.hunt===2){
        const m=g.drake
        check(!p.dead&&g.time-t<64,'Hunt failed '+m.state+' / '+m.hp)
        const {keys,tap:edges}=window.huntInput(g)
        for(const k of held)if(!keys.includes(k))key(k,false)
        for(const k of keys)key(k,true)
        for(const k of edges)tap(k)
        const landmark=m.state==='swoop'&&m.elapsed>4.042?'descent':
          m.breath>.86?'ember':m.state==='dazed'&&p.action?.type==='heavy'&&p.action.t>.311?'counter':
          m.state==='vault'&&m.elapsed>1.548?'flight':m.state==='tail'&&m.elapsed>.858?'tail':null
        if(landmark&&!seen.has(landmark)){
          seen.add(landmark)
          await mark((19+count++)+'-'+landmark)
        }
        await frame()
      }
      release();await pause(104)
      check(g.hunt===3&&g.drake.dead&&g.inventory.coin===178&&g.ready,'Hunt reward missing')
      check(g.objective===null&&!g.inCombat,'World still locked')
      await mark('24-embersteel')
      tap('KeyI');await pause(14)
      check(document.body.innerText.includes('Embersteel longsword'),'Sword was not blessed')
      await mark('25-inventory')
      tap('KeyI');await pause(14)
    }
    if(window.northernRoad)await window.northernRoad({g,tap,key,held,release,travel,frame,pause,check,use,mark})
    recording=false
    return {marks,guards,hits,renderer:e.adapter.info.description,resolution:[e.width,e.height],errorCount:e.errorCount,raw}
  },args.includes('storm')).finally(()=>clearTimeout(timeout))
  const report={...run,raw:undefined,quality,photos,statusChecks,voiceRequests}
  report.frameStats={}
  for(const s of ['All',...new Set(run.raw.map(r=>r[0]))]){
    const set=run.raw.filter(r=>s==='All'||r[0]===s)
    const dt=set.map(r=>r[1]).sort((a,b)=>a-b)
    const q=(values,p)=>values[Math.floor(values.length*p)]
    const gpu=set.map(r=>r[6]).filter(Boolean).sort((a,b)=>a-b)
    const round=n=>Number(n?.toFixed(2))
    report.frameStats[s]={frames:set.length,fps:round(1000*dt.length/dt.reduce((a,b)=>a+b,0)),median:q(dt,.5),p95:q(dt,.95),p99:q(dt,.99),worst:dt.at(-1),gpuP95:round(q(gpu,.95)),over25:dt.filter(t=>t>25).length}
  }
  console.table(report.frameStats)
  console.log('Longest presentation intervals',run.raw.sort((a,b)=>b[1]-a[1]).slice(0,5))
  await writeFile(out+'/report.json',JSON.stringify(report,null,2))
  assert.equal(errors.length,0)
  assert.equal(run.errorCount,0)
  assert.equal(voiceRequests,0,'A normal campaign should make no voice requests')
}catch(err){
  if(!page.isClosed()){
    console.log(await page.evaluate(()=>({stage:window.vale?.game.step,x:window.vale?.game.player.x,z:window.vale?.game.player.z,active:window.vale?.game.ctx?.id,combat:window.vale?.game.inCombat})))
    await save('failure')
  }
  throw err
}finally{
  await browser.close()
}
