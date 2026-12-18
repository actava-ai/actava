// Isolate rendering cost on the same saved camera. These are development
// switches. They are never imported into the game or the portable file.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
const args=process.argv.slice(2)
const flags=Object.fromEntries(args.filter(a=>a.includes('=')).map(a=>a.split('=')))
const names=args.filter(a=>!a.includes('='))
if(!names.length)names.push('normal','plane','cube','shadow','half','normal')
const place=flags.place||'hill'
const dir='output/playwright/rendercost'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--no-first-run',
  '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
try{
  const width=Number(flags.width||1920)
  const page=await browser.newPage({viewport:{width,height:Math.round(width*9/16)}})
  page.on('console',msg=>{if(['error','warning'].includes(msg.type()))console.log(msg.type(),msg.text().slice(0,187))})
  page.on('pageerror',console.error)
  await page.goto('http://127.0.0.1:'+(flags.port||5178)+'/?audit=1&clean=1')
  await page.waitForFunction(()=>window.failure||window.vale?.engine.tick>7,null,{timeout:18000})
  await page.evaluate(({place,quality})=>{
    const {engine:e,game:g,hud,stage}=vale
    e.timer.enabled=true
    hud.menu.settings.graphics=quality||'High'
    hud.menu.apply()
    if(place==='gate')vale.look(-3.1,9.27,50.71,0,13.91,35.2,58)
    if(place==='bridge')vale.warp(0,65,.027,true)
    if(place==='court')vale.warp(32,-78.29,Math.PI,false)
    if(place==='square')vale.warp(-.96,11.67,.133,false)
    if(place==='meadow')vale.warp(-67,104,1.26,true)
    if(place==='snow')vale.warp(-31,-390,-1.511,false)
    const tick=e.updateFrame.bind(e),collect=stage.collect.bind(stage),quad=e.quad.bind(e)
    const scale=e.scale
    const costs=window.costs={mode:'normal',passes:{},accum:0}
    e.updateFrame=(cam,env)=>{
      const mode=costs.mode
      tick(cam,env)
      if(mode==='plane'||mode==='base'||mode==='fast')e.river=e.transmission=e.square=false
      if(mode==='cube'||mode==='base'||mode==='fast')e.probe.active=false
      if(mode==='shadow'||mode==='base')for(const c of e.cascades)c.update=false
      if(mode==='sparse')e.cascades[0].update=e.tick%2===0
    }
    e.quad=(enc,pipe,bg,out,slice)=>{
      const mode=costs.mode,k=pipe.label
      if(mode==='ao'&&k==='ao'||mode==='lit'&&k==='lighting')return
      if(mode==='post'&&['temporal','glow','blurU','blurV','finish'].includes(k))return
      quad(enc,pipe,bg,out,slice)
    }
    stage.collect=(matrix,shadow,packed,start,draw)=>{
      const mode=costs.mode
      const frame=costs.passes[shadow]??=(Object.create(null))
      return collect(matrix,shadow,packed,start,(geo,batch,n,first)=>{
        const name=geo.name||'world'
        if(mode==='actors'&&batch.items[0]?.skin||
           mode==='cut'&&batch.cut||
           mode==='terrain'&&batch.terrain||
           mode==='trees'&&batch.tree||
           mode==='stone'&&/bastion|portcullis|rampart|Burgher|Climbing ivy|span|Arms of/.test(name)||
           mode==='ivy'&&name.startsWith('Climbing ivy')||
           mode==='main'&&shadow===-1)return
        if(costs.collect)frame[name]=(frame[name]||0)+n*geo.index.count/3
        draw(geo,batch,n,first)
      })
    }
    costs.choose=mode=>{
      e.scale=mode==='half'?scale*.5:mode==='lower'?scale*.842:scale
      if(stage.occlusion)stage.occlusion.enabled=mode!=='old'&&mode!=='unmasked'
      stage.shadowDetail=mode!=='old'&&mode!=='full'
      costs.mode=mode
    }
  },{place,quality:flags.quality})
  const run=async(mode,n,show=false)=>page.evaluate(async({mode,n,show})=>{
    const {engine:e}=vale
    const costs=window.costs
    costs.choose(mode)
    const next=()=>new Promise(done=>requestAnimationFrame(done))
    for(let j=0;j<(show?45:12);j++)await next()
    const first=e.tick,times=[]
    let last=await next()
    costs.collect=show
    costs.passes={}
    for(let j=0;j<n;j++){
      const t=await next()
      times.push(t-last);last=t
    }
    costs.collect=false
    await e.d.queue.onSubmittedWorkDone()
    const F=e.timer.frames.filter(q=>q.frame>=first&&q.frame<first+n)
    const stats=a=>{
      const b=a.slice().sort((x,y)=>x-y)
      return [a.reduce((x,y)=>x+y,0)/a.length,...[.5,.95].map(q=>b[Math.floor(q*b.length)])].map(x=>x?+x.toFixed(3):0)
    }
    const res={culled:vale.stage.occlusion?.culled,mode,frame:stats(times),gpu:stats(F.map(q=>q.span)),errors:e.errorCount}
    if(show){
      res.counts=Object.fromEntries(Object.entries(costs.passes).map(([k,v])=>[k,Object.entries(v)
        .map(([a,b])=>[a,Math.round(b/n)]).sort((a,b)=>b[1]-a[1])]))
      res.draws={...e.stats}
    }
    return res
  },{mode,n,show})
  const list=[]
  for(const [i,name] of names.entries()){
    const res=await run(name,Number(flags.n||60),i===0)
    console.log(name,'wall',...res.frame,'gpu',...res.gpu,'occluded',res.culled)
    if(res.errors)throw Error('Validation errors')
    list.push(res)
  }
  await writeFile(dir+'/'+(flags.label||place)+'.json',JSON.stringify(list,null,2))
}finally{await browser.close()}
