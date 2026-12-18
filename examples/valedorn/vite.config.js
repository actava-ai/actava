import {defineConfig,loadEnv} from 'vite'
import {localVoicePlugin} from './voice/server.mjs'

export default defineConfig(({mode,command})=>({
  plugins:command==='serve'?[localVoicePlugin(loadEnv(mode,process.cwd(),'ACTAVA_'))]:[],
  define:{__VALE_OFFLINE__:command==='build' && process.env.VALEDORN_ENABLE_VOICE!=='1'},
  base:'./',
  server:{
    watch:{ignored:['**/output/**','**/blender/**']},
    fs:{deny:[
      '.env','.env.*','*.{crt,pem,key}','**/.git/**','**/output/**',
      '**/voice/{deployment,verification,voices.local}.json',
    ]},
  },
  build:{
    target:'es2022',
    rollupOptions:{
      output:{
        manualChunks(id){
          if(id.includes('/node_modules/three/'))return 'three'
          if(id.includes('/src/shaders/'))return 'shaders'
          if(id.includes('/src/world/'))return 'valley'
        }
      }
    }
  }
}))
