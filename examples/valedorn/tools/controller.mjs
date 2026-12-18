/** Simulated standard Gamepad snapshots, observed through the public controls.
 * The browser still runs the production bundle, WebGPU, sound and UI.
 */
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdir} from 'node:fs/promises'
const args=process.argv.slice(2)
const port=Number(args.find(s=>s.startsWith('port='))?.slice(5)||4178)
const base='http://127.0.0.1:'+port+'/'
const out='output/playwright/pad'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--no-first-run']})
const page=await browser.newPage({viewport:{width:1536,height:864}})
page.setDefaultTimeout(9000)
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
await page.addInitScript(()=>{
  const pad=window.virtualPad={mapping:'standard',index:0,connected:true,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}
  Object.defineProperty(navigator,'getGamepads',{value:()=>pad.connected?[pad]:[]})
})
const delay=async n=>page.evaluate(n=>new Promise(r=>{const tick=()=>--n<=0?r():requestAnimationFrame(tick);requestAnimationFrame(tick)}),n)
const shot=async name=>{if(args.includes('photos'))await page.screenshot({path:out+'/'+name+'.png'})}
const change=async (i,down,n=3)=>{
  await page.evaluate(([i,down])=>virtualPad.buttons[i]={pressed:down,value:down?1:0},[i,down])
  await delay(n)
}
const press=async i=>{await change(i,true);await change(i,false)}
const axis=async (i,v,n)=>{
  await page.evaluate(([i,v])=>{virtualPad.axes[i]=v},[i,v]);await delay(n)
}
const value=sel=>page.locator(sel).innerText()
const book=()=>page.locator('#book').getAttribute('class')
const checkPage=async name=>assert.equal(await book(),name)
const active=()=>page.locator('#book .targeted').getAttribute('data-go')
try{
  await page.goto(base)
  await page.locator('#loading').waitFor({state:'detached',timeout:34000})
  assert.equal(await page.locator('#error').innerText(),'')
  await axis(2,.317,12);await axis(2,0,3)
  assert.equal(await value('#interact kbd'),'A')
  await shot('opening')
  await press(0);await delay(60)
  assert.match(await value('#tips'),/Gallop/)
  await axis(1,-.573,35);await axis(1,0,21)
  await shot('riding')
  await press(13);await delay(61)
  assert.match(await value('#tips'),/Sprint/)
  await press(8)
  await checkPage('map')
  await press(13);await press(13);await press(0)
  const label=await value('#map-note')
  assert.match(label,/\d+ m$/)
  await shot('site')
  await press(2);assert.equal(await value('#map-note'),'Waypoint cleared')
  await press(3)
  await axis(0,.73,30);await axis(0,0,3)
  await axis(3,-.71,41);await axis(3,0,3)
  await press(0);assert.match(await value('#map-note'),/\d+ m$/)
  await shot('mark')
  await press(4);await checkPage('journal');await shot('journal')
  await press(0);assert.ok(await page.locator('#book').isHidden())
  await press(9);await checkPage('pause');await shot('pause')
  assert.equal(await active(),'resume')
  await press(13);assert.equal(await active(),'journal');await shot('moved')
  await press(0);await checkPage('journal')
  await press(5);await checkPage('map')
  await press(5);await checkPage('pack')
  await press(5);await checkPage('help');await shot('help')
  await press(5);await checkPage('settings')
  await press(14)
  assert.equal(await page.locator('select').inputValue(),'Performance')
  await press(15);await press(13);await press(0);await shot('options')
  assert.ok(!(await page.locator('[data-setting=hints]').isChecked()))
  await press(0)
  await press(1);assert.ok(await page.locator('#book').isHidden())
  await press(9);await checkPage('pause')
  // The first mouse click after a pad press must reach its target, even
  // if several animation frames pass between pointerdown and pointerup.
  await page.locator('.vertical [data-go=journal]').click({delay:171});await delay(4)
  await checkPage('journal')
  assert.equal(await page.locator('#book .targeted').count(),0)
  await page.keyboard.press('Escape');await delay(6)
  await page.keyboard.press('l');await delay(9)
  assert.equal(await value('#quick kbd'),'R')
  await press(14);assert.equal(await value('#quick kbd'),'↑')
  await change(4,true)
  await page.evaluate(()=>{virtualPad.connected=false});await delay(10)
  await checkPage('pause');assert.ok(await page.locator('#book').isVisible())
  await page.keyboard.press('Escape');await delay(6)
  assert.ok(await page.locator('#book').isHidden())
  assert.deepEqual(errors,[])
  console.log('Passed. Controller prompts, riding, pause, route selection ('+label+'), map movement, tabs, controls, graphics, hints, keyboard handoff and disconnect.')
}catch(error){
  console.log(errors,await page.locator('body').innerText().catch(()=>''))
  await page.screenshot({path:out+'/failure.png'})
  throw error
}finally{await browser.close()}
