import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'

const out='output/playwright/voices'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1366,height:820},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())})
  page.setDefaultTimeout(4500)
  await page.goto(pathToFileURL(resolve('output/Valedorn-Cast.html')).href)
  const list=page.locator('.row'),story=page.locator('#subject')
  assert.equal(await list.count(),150)
  await page.locator('#search').fill('Perrin')
  assert.equal(await list.count(),1)
  assert.match(await story.innerText(),/Perrin/)
  assert.equal(await page.locator('#count').innerText(),'1 speaker')
  await page.screenshot({path:out+'/cast.png'})
  await story.locator('button').click()
  assert.equal(await list.count(),1)
  assert.match(await story.innerText(),/Nello/)
  await page.locator('#filter').selectOption('')
  assert.equal(await list.count(),10)
  let all=0
  for(const item of await list.all()){
    await item.click()
    assert.equal(await story.locator('details').count(),3)
    all+=await story.locator('.reply').count()
  }
  assert.ok(all>=90)
  await list.first().click()
  await page.screenshot({path:out+'/rehearsals.png'})
  await page.locator('#mode').selectOption('people')
  await page.locator('#filter').selectOption('watch')
  assert.equal(await list.count(),22)
  await page.locator('#clear').click()
  assert.equal(await list.count(),150)
  await page.setViewportSize({width:390,height:844})
  await page.locator('#search').fill('Elowen')
  assert.equal(await list.count(),1)
  assert.equal(await page.evaluate(()=>document.body.scrollWidth-innerWidth),0)
  assert.deepEqual(errors,[])
  console.log('Offline cast book passed with 150 speakers and',all,'published answers.')
}finally{await browser.close()}
