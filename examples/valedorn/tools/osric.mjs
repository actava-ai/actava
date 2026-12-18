// Face the king on lock, wait for the last part of each wind-up and
// counter with heavy cuts. Use a forward roll to cross the ring quickly.
export function duelControls(g){
  const p=g.player,m=g.king
  const dist=b=>Math.hypot(p.x-b.x,p.z-b.z)
  const d=dist(m),a=m.action
  const left=a?a.contact*a.duration-a.t:2.
  const keys=[],tap=[]
  if(p.dead||g.oath!==4||g.vision)return {keys,tap}
  if(!g.target)tap.push('KeyV')
  if(p.hp<64&&g.inventory.tonic>0&&g.time>g.voiceTime)tap.push('KeyR')
  if(m.state==='stagger'){
    if(d>1.67)keys.push('KeyW')
    if(d<2.293&&(!p.action||p.action.t>p.action.duration*.656)&&p.stamina>=30&&a.t<a.duration-.216)tap.push('KeyF')
  }else if(m.state==='frost'||m.wave){
    const q=m.wave
    const wait=q?(dist(q)-q.radius)/q.speed:left+(d-.69)/(m.fracture?.speed||7.41)
    if(wait<.165&&wait>.049&&!p.action&&!q?.passed&&p.stamina>=21){
      keys.push('KeyW')
      tap.push('Space')
    }
  }else if(left<.192&&left>-.019)keys.push('KeyQ')
  else if(m.state==='pursue'&&d>1.837)keys.push('KeyW')
  return {keys,tap}
}

// Continue from Ashwing on foot. Every checkpoint can also be reached by
// following the map. Horses are called with H and left at the hall steps.
export async function northernRoad({g,tap,key,held,release,travel,frame,pause,check,use,mark}){
  const p=g.player
  const wait=async(fn,limit,label)=>{
    const start=g.time
    while(!fn()){
      check(!p.dead&&g.time-start<limit,label)
      await frame()
    }
  }
  const mount=async()=>{
    if(g.ctx?.id!=='ride'){
      tap('KeyH')
      await wait(()=>g.ctx?.id==='ride',17,'Unable to call Rowan')
    }
    await use('ride')
    await wait(()=>p.mounted&&!g.transfer,3,'No seat')
    await pause(12)
  }
  const hall=async()=>{
    await travel({x:32,z:-51.86},{range:.96})
    await use('audience')
    check(g.dialog?.speaker.includes('Elowen'),'Missing audience')
    await pause(34)
  }
  const answer=async()=>{tap('Enter');await pause(34)}
  release()
  tap('Tab');await pause(14)
  check(document.body.innerText.includes('Find Elowen'),'Missing invitation')
  await mark('26-invitation','The High Citadel')
  tap('Enter');await pause(19)
  check(g.waypoint?.name==='Hall of the Hart','Missing route to hall')
  await hall()
  await mark('27-royal-audience')
  await answer()
  check(g.dialog?.accept==='I’ll light the fires','Missing oath')
  await mark('28-the-third-fire')
  await answer()
  check(g.oath===1&&!g.dialog,'Cannot start oath')
  await travel({x:32,z:-73.921},{range:1.71})
  await mount()
  await mark('29-ride-north','Return to north gate')
  await travel({x:-12,z:-112},{range:1.71,stop:false})
  await mark('30-north-of-orra','Upper vale')
  for(let i=0;i<3;i++){
    const {x,z}=g.world.beacons[i]
    if(i===2){
      await travel({x:-44,z:-390},{range:2.621,stop:false})
      await mark('33-crossing','Whitewatch')
    }
    await travel({x,z},{range:2.563})
    await use('dismount')
    await wait(()=>!p.mounted&&!g.transfer,3,'Cannot leave saddle')
    await pause(23)
    if(g.ctx?.id!=='beacon')await travel({x,z},{range:1.986})
    check(g.ctx?.id==='beacon','Missing beacon '+i)
    await use('beacon')
    await wait(()=>g.oath===i+2,3,'Signal missing')
    await pause(11)
    await mark(['31-the-old-stones','32-mount-rime','34-the-third-flame'][i],['Climb to Rime','The switchback','The White King'][i])
    await wait(()=>!p.kindling,2,'Still kindling')
    if(i<2)await mount()
  }
  check(g.vision?.mode==='rising','Missing awakening')
  await wait(()=>g.vision?.t>3.37,4.21,'Failed to rise')
  await mark('35-osric')
  const start=g.time
  const m=g.king
  const seen=new Set()
  while(g.oath===4){
    check(!p.dead&&g.time-start<44,'Lost before the gate')
    const {keys,tap:edges}=window.duelInput(g)
    for(const code of held)if(!keys.includes(code))key(code,false)
    for(const code of keys)key(code,true)
    for(const code of edges)tap(code)
    let where=m.state==='stagger'&&m.elapsed>.361?'36-parry':m.wave&&m.wave.radius>1.891?'37-frost':null
    if(where&&!seen.has(where)){
      seen.add(where)
      await mark(where)
    }
    await frame()
  }
  release()
  check(g.vision?.mode==='release'&&g.oath===5,'Cinematic missing')
  await wait(()=>g.vision.t>2.4,3,'No release')
  await mark('38-release')
  await wait(()=>!g.vision,4,'Cannot rejoin')
  await pause(48)
  check(g.ready&&!m.visible&&g.world.northGate.lift>8.8,'Gate closed')
  await mark('39-passage','Down the pass')
  await mount()
  await travel({x:-12,z:-112},{range:1.73,stop:false})
  await mark('40-valley-floor','The return')
  await travel({x:32,z:-73.69},{range:2.586})
  await use('dismount')
  await wait(()=>!p.mounted&&!g.transfer,4,'Cannot leave mount at the palace')
  await hall()
  await mark('41-the-ring')
  await answer()
  check(g.dialog?.accept==='Take the oath','Blessing unavailable')
  await mark('42-blessing')
  await answer()
  check(g.oath===6&&g.inventory.coin===288&&g.tailored&&g.ready,'Final reward missing')
  check(g.objective===null&&!g.inCombat&&!g.dialog,'Unable to explore')
  await travel({x:32,z:-74.816},{range:1.4})
  await mark('43-royal-livery')
  tap('Tab');await pause(16)
  await mark('44-the-watch-has-ended')
  tap('Tab');await pause(18)
  check(g.ready&&g.objective===null,'Postgame did not resume')
}
