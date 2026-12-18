// Check target transfer and off-camera wind-ups with the production HUD.
// Only the initial positions, zoom and quest stage are staged in each scene.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdir} from 'node:fs/promises'
const port=Number(process.argv.slice(2).find(arg=>arg.startsWith('port='))?.slice(5)||4178)
const out='output/playwright/lock'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--no-first-run']})
const page=await browser.newPage({viewport:{width:1600,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
const view=name=>page.screenshot({path:out+'/'+name+'.png'})
const wait=async n=>page.evaluate(n=>new Promise(r=>{const tick=()=>--n<=0?r():requestAnimationFrame(tick);requestAnimationFrame(tick)}),n)
const target=()=>page.evaluate(()=>vale.game.target?.id??-1)
try{
  await page.goto('http://127.0.0.1:'+port+'/?audit=1')
  await page.waitForFunction(()=>window.failure||window.vale?.engine.tick>10)
  await page.evaluate(()=>{
    vale.game.step=1
    vale.warp(163,-35.6,0,false)
  })
  await wait(10)
  await page.keyboard.press('v')
  await wait(9)
  const a=await target()
  assert.ok(a>=0)
  await page.keyboard.press('BracketRight')
  await wait(12)
  const b=await target()
  assert.ok(b>=0&&a!==b)
  assert.match(await page.locator('#tips').innerText(),/Switch target/)
  await view('locked')
  await page.keyboard.press('BracketLeft')
  await wait(2)
  assert.equal(await target(),a)
  await page.keyboard.press('v')
  await wait(3)
  assert.equal(await target(),-1)
  // Place the knight with one raider lined up off camera.
  await page.evaluate(()=>{
    const v=vale,g=v.game
    v.warp(163,-40.4,0,false)
    v.follow.zoom=1.94
    const e=g.enemies[0]
    Object.assign(e,{x:163,z:-38.68,y:16,yaw:0,cool:.312,action:null})
  })
  await page.waitForFunction(()=>document.querySelector('.enemy.away.windup:not([hidden])'),null,{timeout:3000})
  const chevron=await page.locator('.enemy.away:not([hidden])').first().boundingBox()
  assert.ok(chevron.x>695&&chevron.x<904&&chevron.y>700,JSON.stringify(chevron))
  await view('warning')
  await page.waitForFunction(()=>document.querySelector('.enemy.away.urgent:not([hidden])'),null,{timeout:3000})
  await view('parry')
  await wait(38)
  assert.equal(await page.locator('.enemy.away.urgent:not([hidden])').count(),0)
  assert.equal(await page.evaluate(()=>vale.engine.errorCount),0)
  assert.deepEqual(errors,[])
  console.log('Locked '+a+', moved to '+b+', returned to '+a+' and released. Threat at',chevron)
}catch(err){await view('failure');console.error(errors);throw err}finally{await browser.close()}
