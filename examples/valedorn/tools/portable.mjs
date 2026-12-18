/** Emit a self-contained local game. Vite resolves the same shaders,
 * Three.js classes and assets as the dev build. There is no server, plugin,
 * external font or networking shim in the portable document.
 */
import {build} from 'vite'
import {requireGraphics} from './graphics.mjs'
import {mkdir,readFile,readdir,rename,open,stat} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'

requireGraphics()
const root=fileURLToPath(new URL('..',import.meta.url))
process.chdir(root)
const out=resolve('output')
await mkdir(out,{recursive:true})
const result=await build({
  define:{__VALE_OFFLINE__:true},
  configFile:false,base:'./',publicDir:false,logLevel:'error',
  plugins:[{
    name:'embed-foley-worker',enforce:'pre',
    transform(code,id){
      if(!id.endsWith('/src/audio/sound.js'))return
      const from="new Worker(new URL('./worker.js',import.meta.url),{type:'module'})"
      assert.ok(code.includes(from),'Check the worker entry point')
      return "import Instruments from './worker.js?worker&inline'\n"+code.replace(from,"new Instruments()")
    }
  }],
  build:{write:false,target:'es2022',cssCodeSplit:false,modulePreload:false,
    rollupOptions:{input:'src/main.js',output:{format:'es',inlineDynamicImports:true}}}
})
const chunks=result.output
const entry=chunks.find(x=>x.type==='chunk'&&x.isEntry)
const style=chunks.find(x=>x.fileName.endsWith('.css'))
assert.equal(chunks.length,2)
assert.ok(entry&&style&&!entry.imports.length&&!entry.dynamicImports.length)
assert.doesNotMatch(entry.code,/livekit-client|\/api\/voice\/start|ACTAVA_API_KEY|X-API-Key/,'The offline game contains a voice runtime')
const html=await readFile('index.html','utf8')
const logo=await readFile('public/mark.svg')
const licence=await readFile('node_modules/three/LICENSE','utf8')
const head=html.slice(0,html.indexOf('<script type="module"'))
  .replace('<html lang="en">','<html lang="en" data-portable>')
  .replaceAll('./mark.svg','data:image/svg+xml;base64,'+logo.toString('base64'))
  .replace('</head>','<style>'+style.source+'</style>\n</head>')
  .replace('Surveying the valley','Unpacking the valley')
const target=resolve(out,'Valedorn.html')
const tmp=target+'.part'
const file=await open(tmp,'w')
let n=0
try{
  await file.writeFile(head+'\n<!-- Three.js\n'+licence+'\n-->\n')
  for(const dir of ['land','maps','models']){
    const files=(await readdir('public/'+dir)).sort()
    for(const name of files){
      if(!/^[\w.-]+\.(jpg|png|bin|gz)$/.test(name)||name==='biome.png')continue
      const key='./'+dir+'/'+name
      const data=await readFile('public/'+key)
      const compressed=name.endsWith('.bin')
      const bytes=compressed?gzipSync(data,{level:8}):data
      await file.writeFile('<script type="application/octet-stream" id="'+key+'"'+(compressed?' data-z':'')+'>'+bytes.toString('base64')+'</script>\n')
      n++
    }
  }
  const module=entry.code.replaceAll(/<\/script/ig,'<\\/script')
  await file.writeFile('<script type="module">\n'+module+'\n</script>\n</body></html>\n')
}finally{await file.close()}
await rename(tmp,target)
console.log(target,n+' embedded resources',((await stat(target)).size/1048576).toFixed(2)+' MiB')
