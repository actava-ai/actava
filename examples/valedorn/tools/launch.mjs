/** Startup edge cases use temporary contexts. No permanent browser changes. */
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
const port=Number(process.argv.slice(2).find(arg=>arg.startsWith('port='))?.slice(5)||4178)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-first-run']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.setDefaultTimeout(8000)
const out='output/playwright/launch'
await mkdir(out,{recursive:true})
const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
try{
  for(const index of ['index.html','dist/index.html']){
    await page.goto(pathToFileURL(index).href)
    assert.match(await page.locator('#error h1').innerText(),/offline edition/)
    assert.equal(await page.locator('#error a').evaluate(a=>a.href),pathToFileURL('output/Valedorn.html').href)
    if(index==='dist/index.html')await shot('source')
  }
  const downloads=[]
  await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  page.on('request',r=>{if(/\/(maps|land|models)\//.test(r.url()))downloads.push(r.url())})
  await page.goto('http://127.0.0.1:'+port+'/')
  assert.match(await page.locator('#error h1').innerText(),/WebGPU/)
  assert.ok(await page.getByRole('button',{name:'Reload game'}).isVisible())
  assert.ok(!await page.locator('#error pre').isVisible())
  assert.deepEqual(downloads,[])
  await shot('support')
  await page.locator('#error summary').click()
  assert.match(await page.locator('#error pre').innerText(),/WebGPU support/)
  console.log('Both source entry points lead to the offline edition. WebGPU absence stops before any scene downloads.')
}finally{await browser.close()}
