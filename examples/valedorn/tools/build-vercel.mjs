// Generate only the public, playable site for Vercel's Build Output API.
// Do not copy the repository, auth files, live voice bridge or demo folder.
import {build} from 'vite'
import {requireGraphics} from './graphics.mjs'
import {buildDeployment, hostedVoice} from './hosting.mjs'
import {build as bundle} from 'esbuild'
import {createHash} from 'node:crypto'
import {copyFile,mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

requireGraphics()
const voice=hostedVoice(process.env.VALEDORN_ENABLE_VOICE==='1')
const packs=[],contents=new Map()
const limit=8*1024*1024
function commit(entries,bytes){
  const body=Buffer.concat(bytes)
  const digest=createHash('sha256').update(body).digest('hex').slice(0,24)
  const name='assets/valley-'+digest+'.bin'
  packs.push({url:'./'+name,bytes:body.length,entries})
  contents.set(name,body)
}
for(const dir of ['land','maps','models']){
  let entries=[],pieces=[],offset=0
  const list=await readdir('public/'+dir,{withFileTypes:true})
  const names=list.filter(a=>a.isFile()).map(a=>a.name).sort()
  for(const name of names){
    if(!/^[\w.-]+\.(jpg|png|gz|bin)$/.test(name)||name==='biome.png')continue
    const key='./'+dir+'/'+name
    const raw=await readFile('public/'+key)
    const data=name.endsWith('.bin')?gzipSync(raw,{level:9}):raw
    if(entries.length&&offset+data.length>limit){
      commit(entries,pieces)
      entries=[];pieces=[];offset=0
    }
    entries.push([key,offset,data.length]);pieces.push(data);offset+=data.length
  }
  if(entries.length)commit(entries,pieces)
}
let assets=0,bytes=0
for(const pack of packs){
  const blob=contents.get(pack.url.slice(2))
  bytes+=blob.length
  for(const [key,start,length] of pack.entries){
    const part=blob.subarray(start,start+length)
    const data=key.endsWith('.bin')?gunzipSync(part):part
    assert(data.equals(await readFile('public/'+key)),key)
    assets++
  }
}
console.log(assets+' assets verified in '+packs.length+' packs, '+(bytes/1e6).toFixed(2)+' MB')
const client=await readFile('tools/vercel-resource.js','utf8')
const original=resolve('src/resource.js')
await buildDeployment(process.cwd(), async out => {
  const site=out+'/static'
  await build({
    configFile:false,envDir:false,base:'./',logLevel:'warn',
    define:{__VALE_OFFLINE__:!voice,__VALE_PACKS__:JSON.stringify(packs)},
    plugins:[{
      name:'valedorn-hosted-assets',
      load(id){if(id===original)return client},
      transformIndexHtml(html){
        return html.replace('</title>','</title>\n<meta name="description" content="Ride into Valedorn, a medieval valley beneath a silent bell. Explore Dawnmarket and follow three linked quests in this WebGPU action RPG.">')
      }
    }],
    build:{outDir:site,copyPublicDir:false,emptyOutDir:true,target:'es2022',sourcemap:false,
      rollupOptions:{output:{manualChunks(id){
        if(id.includes('/node_modules/three/'))return 'three'
        if(id.includes('/src/shaders/'))return 'shaders'
        if(id.includes('/src/world/'))return 'valley'
      }}}}
  })
  await mkdir(site+'/assets',{recursive:true})
  for(const [name,body] of contents)await writeFile(site+'/'+name,body)
  await copyFile('public/mark.svg',site+'/mark.svg')
  await copyFile('node_modules/three/LICENSE',site+'/THREE-LICENSE.txt')
  const config={version:3,routes:[
    {src:'/(.*)',headers:{'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin',
      'Permissions-Policy':'microphone='+(voice?'(self)':'()')+', camera=(), geolocation=()'},continue:true},
    {src:'/assets/(.*)',headers:{'Cache-Control':'public, max-age=31536000, immutable'},continue:true},
    {src:'/',dest:'/index.html'},
    {handle:'filesystem'}
  ]}
  await writeFile(out+'/config.json',JSON.stringify(config,null,2)+'\n')
  if(voice) for(const op of ['status','start','stop']){
    const dir=out+'/functions/api/voice/'+op+'.func'
    await mkdir(dir,{recursive:true})
    await bundle({stdin:{contents:"import {handler} from './voice/hosted.mjs'; export default handler('"+op+"',{manifest:"+JSON.stringify(voice)+"})",resolveDir:process.cwd()},
      platform:'node',format:'esm',target:'node22',bundle:true,outfile:dir+'/index.mjs'})
    await writeFile(dir+'/.vc-config.json',JSON.stringify({runtime:'nodejs22.x',handler:'index.mjs',launcherType:'Nodejs',shouldAddHelpers:false,maxDuration:45}))
  }
  assert.deepEqual((await readdir(out)).sort(),voice?['config.json','functions','static']:['config.json','static'])
  for(const name of await readdir(site,{recursive:true})){
    if(name==='assets')continue
    if(contents.has(name))continue
    assert.match(name,/^(?:index\.html|mark\.svg|THREE-LICENSE\.txt|assets\/[\w.-]+\.(?:css|js))$/)
    const data=await readFile(site+'/'+name,'utf8')
    if(!voice)assert.doesNotMatch(data,/livekit-client|\/api\/voice\/start/,name)
    assert.doesNotMatch(data,/ACTAVA_API_KEY|ACTAVA_KEY_ORG_ID|X-API-Key|VERCEL_OIDC_TOKEN|__VALE_PACKS__/i,name)
  }
})
console.log('Ready to deploy from output/deploy')
