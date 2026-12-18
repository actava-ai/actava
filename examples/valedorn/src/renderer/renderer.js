import { Frustum, Matrix4, OrthographicCamera, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { V, lerp, clamp, smooth, TAU } from '../math.js'
import {eyeline} from '../actors/diction.js'
import {regalia,royalDye} from '../game/stalls.js'
import { pointBuffer,packCasters } from './casters.js'
import {lensProjection,readFocus} from './lens.js'
import { RiverView } from './river-view.js'
import { LocalReflections } from './reflections.js'
import roughnessCode from '../shaders/roughness.wgsl?raw'
import {indexFeet,indexLights,clusterCode,pawBuffer} from './clusters.js'
import { FrameTimings } from './timing.js'
import { uploadMaps } from './textures.js'
import frame from '../shaders/frame.wgsl?raw'
import vertex from '../shaders/vertex.wgsl?raw'
import masonryCode from '../shaders/masonry.wgsl?raw'
import surfaces from '../shaders/surfaces.wgsl?raw'
import glass from '../shaders/glass.wgsl?raw'
import windowLight from '../shaders/windowLight.wgsl?raw'
import {windowGrid} from './windows.js'
import sky from '../shaders/clouds.wgsl?raw'
import {sheet,snowField,winter} from '../world/snowfall.js'
import snowCode from '../shaders/snow.wgsl?raw'
import springCode from '../shaders/spring.wgsl?raw'
import {spring,springGeometry,waterRadii} from '../world/fountain.js'
import {court,lightPattern} from '../court.js'
import lancets from '../shaders/lancets.wgsl?raw'
import visibility from '../shaders/visibility.wgsl?raw'
import lighting from '../shaders/light.wgsl?raw'
import compositeCode from '../shaders/fireComposite.wgsl?raw'
import breathCode from '../shaders/breath.wgsl?raw'
import particles from '../shaders/particles.wgsl?raw'
import shadowCode from '../shaders/shadow.wgsl?raw'
import mirrorCode from '../shaders/mirror.wgsl?raw'
import waterCode from '../shaders/river.wgsl?raw'
import post from '../shaders/post.wgsl?raw'

const rgba='rgba8unorm', hdr='rgba16float', depth='depth32float'
const geom=[{arrayStride:32,attributes:[
  {shaderLocation:0,offset:0,format:'float32x3'},
  {shaderLocation:1,offset:12,format:'snorm8x4'},
  {shaderLocation:2,offset:16,format:'float32x2'},
  {shaderLocation:3,offset:24,format:'unorm8x4'},
  {shaderLocation:4,offset:28,format:'uint8x4'}]}]
const times=[.5,.25,.75,.125,.625,.375,.875,.0625]
const times2=[1/3,2/3,1/9,4/9,7/9,2/9,5/9,8/9]
const sunRadii=[21.5,101,395]
const attachments=(a,loadOp='clear')=>a.map(view=>({view,loadOp,storeOp:'store'}))
const texture=(d,name,size,format,extra=0)=>d.createTexture({label:name,size,format,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT|extra})
const write=(d,a,usage,label)=>{
  const b=d.createBuffer({label,usage,size:(a.byteLength+3)&~3,mappedAtCreation:true})
  new a.constructor(b.getMappedRange(),0,a.length).set(a)
  b.unmap()
  return b
}
const group=(device,layout,resources)=>device.createBindGroup({layout,entries:resources.map((resource,binding)=>({binding,resource:resource instanceof GPUBuffer?{buffer:resource}:resource}))})
function layout(d,info) {
  const entries=info.map((format,binding)=>{
    const visibility=GPUShaderStage.FRAGMENT|GPUShaderStage.VERTEX
    const start={binding,visibility}
    if(format==='uniform'||format==='read-only-storage')return {...start,buffer:{type:format}}
    if(format==='sampler'||format==='comparison')return {...start,sampler:{type:format==='comparison'?'comparison':'filtering'}}
    const [viewDimension,sampleType='float']=format.split(':')
    return {...start,texture:{viewDimension,sampleType}}
  })
  return d.createBindGroupLayout({entries})
}

class Lens extends PerspectiveCamera {
  get reversedDepth(){return true}
}
export function makeCamera(){
  const c=new Lens(55,1,.08,6600)
  c.coordinateSystem=WebGPUCoordinateSystem
  c.updateProjectionMatrix()
  return c
}
export async function initializeGPU() {
  if(!navigator.gpu)throw new Error('This browser has no WebGPU support. Open the local link in a current Chrome or Safari with hardware acceleration enabled.')
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'})
  if(!adapter)throw new Error('WebGPU could not access a graphics adapter. Please enable hardware acceleration.')
  const features=adapter.features.has('timestamp-query')?['timestamp-query']:[]
  const device=await adapter.requestDevice({requiredFeatures:features})
  return {device,adapter}
}
export class Renderer {
  constructor(canvas,gpu,stage,land,images,options={}){
    this.canvas=canvas
    this.d=gpu.device
    this.adapter=gpu.adapter
    this.context=canvas.getContext('webgpu')
    this.format=navigator.gpu.getPreferredCanvasFormat()
    this.context.configure({device:this.d,format:this.format,alphaMode:'opaque'})
    this.stage=stage
    this.land=land
    this.timer=new FrameTimings(this.d)
    this.tick=0
    this.frame=new Float32Array(240)
    this.probe=new LocalReflections(this.d)
    this.squareVP=new Matrix4()
    this.squarePlane=new Matrix4().makeScale(1,-1,1).setPosition(0,14,0)
    this.mirrorVP=new Matrix4()
    this.riverView=new RiverView()
    this.waterPlane=new Matrix4().makeScale(1,-1,1)
    this.wide=new Matrix4().makeScale(.814,.814,1)
    this.frustum=new Frustum()
    this.transforms=new Float32Array(16*135000)
    this.uniform=this.makeBuffer('Atmosphere',this.frame.byteLength,GPUBufferUsage.UNIFORM)
    this.previousRig=new Float32Array(16*16384)
    this.motion=this.makeBuffer('Previous skeletons and poses',this.previousRig.byteLength,GPUBufferUsage.STORAGE)
    this.marks=pawBuffer()
    this.feet=this.makeBuffer('Boot and hoof contacts',this.marks.byteLength,GPUBufferUsage.STORAGE)
    this.world=this.makeBuffer('Instances',this.transforms.byteLength,GPUBufferUsage.STORAGE)
    this.motes=this.makeBuffer('Airborne effects',4096*64,GPUBufferUsage.STORAGE)
    this.points=pointBuffer()
    this.lanterns=this.makeBuffer('Point emitters',this.points.byteLength,GPUBufferUsage.STORAGE)
    this.cache=new WeakMap()
    this.stats={draws:0,triangles:0,shadowTris:0,instances:0,frames:0,uploads:0,geometryBytes:0}
    this.history=false
    this.resetSky=true
    this.prev=new Matrix4()
    this.vp=new Matrix4()
    this.inv=new Matrix4()
    this.lightDir=V(-.554,.398,-.724).normalize()
    this.cascades=sunRadii.map(r=>{
      const c=new OrthographicCamera(-r,r,r,-r,1,2000)
      c.coordinateSystem=WebGPUCoordinateSystem
      c.updateProjectionMatrix()
      return {cam:c,vp:new Matrix4(),target:V(1e6,0,0),update:true,dir:V()}
    })
    this.shadowSize=options.shadows||2048
    this.maxPixels=options.maxPixels||2450000
    this.scale=options.scale||1
    this.errorCount=0
    this.d.addEventListener('uncapturederror',e=>{
      e.preventDefault()
      if(this.errorCount++<4)console.error(e.error.message)
      if(this.errorCount===1)options.onError?.(e.error.message)
    })
    this.d.lost.then(info=>{if(info.reason!=='destroyed')options.onError?.('Graphics device lost. Reload to resume. '+info.message)})
    this.maps=uploadMaps(this.d,land,images,stage)
    this.windowGrid=write(this.d,windowGrid(stage),GPUBufferUsage.STORAGE,'Local window radiance')
    this.sizes=[]
  }
  makeBuffer(label,size,usage){
    return this.d.createBuffer({label,size,usage:usage|GPUBufferUsage.COPY_DST})
  }
  async setup(){
    const d=this.d
    const sample={magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'}
    const linear=d.createSampler(sample)
    const tiling={...sample,addressModeU:'repeat',addressModeV:'repeat',addressModeW:'repeat'}
    const repeat=d.createSampler(tiling)
    const aniso=d.createSampler({...tiling,maxAnisotropy:4})
    this.compare=d.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'})
    const common=layout(d,['uniform','sampler','sampler','2d','2d:uint','3d','2d-array'])
    this.baseBind=group(d,common,[this.uniform,repeat,linear,this.maps.noise,this.maps.roofs,this.maps.probes,this.maps.lamps])
    const mesh=layout(d,['read-only-storage','2d-array','2d-array','2d-array','2d','2d:uint','2d:uint','sampler','read-only-storage','2d','2d','2d'])
    this.trackMap=d.createTexture({label:'Snow impressions',size:[sheet,sheet],format:'r8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
    this.geomBind=group(d,mesh,[this.world,this.maps.base,this.maps.detail,this.maps.decals,this.maps.biome,this.maps.height,this.maps.alps,aniso,this.motion,this.maps.ambient,this.maps.glacier,this.trackMap.createView()])
    // Keep glass with the atmospheric resolve, out of the water pass.
    // This keeps the per-stage texture count within the WebGPU baseline.
    const clouds=layout(d,['3d','2d-array'])
    this.skyBind=group(d,clouds,[this.maps.clouds,this.maps.decals])
    this.lightLayout=layout(d,['2d:depth','2d','2d','2d-array:depth','comparison','2d','read-only-storage','2d','2d','read-only-storage','2d','cube','read-only-storage'])
    this.mirrorLayout=layout(d,['2d-array:depth','comparison','read-only-storage'])
    this.waterLayout=layout(d,['2d','2d','2d-array'])
    this.postLayout=layout(d,['2d','2d','2d:depth','2d','2d'])
    const compile=async(label,code)=>{
      const module=d.createShaderModule({label,code:'diagnostic(off, derivative_uniformity);\n'+frame+'\n'+code})
      const info=await module.getCompilationInfo()
      const errors=info.messages.filter(x=>x.type==='error')
      if(errors.length)throw new Error(label+'\n'+errors.map(x=>x.lineNum+': '+x.message+'\n'+code.split('\n')[x.lineNum-frame.split('\n').length-2]).join('\n'))
      return module
    }
    const [object,dome,light,fx,field,convolve,breath,composite]=await Promise.all([
      compile('Surfaces',[vertex,clusterCode,waterRadii,surfaces,masonryCode,snowField,snowCode,glass,shadowCode,mirrorCode].join('\n')),compile('Clouds',sky),
      compile('Lighting',[clusterCode,visibility,shadowCode,windowLight,lightPattern,lancets,lighting,waterCode,springGeometry,springCode].join('\n')),compile('Film',post),compile('Weather',particles),compile('Reflection prefilter',roughnessCode),compile('Breath',breathCode),compile('Fire composite',compositeCode)
    ])
    const work=[]
    const moteLayout=layout(d,['read-only-storage','2d:uint'])
    this.moteBind=group(d,moteLayout,[this.motes,this.maps.height])
    work.push(d.createRenderPipelineAsync({
      label:'Weather and transient effects',
      layout:d.createPipelineLayout({bindGroupLayouts:[common,moteLayout]}),
      vertex:{module:field,entryPoint:'field'},
      fragment:{module:field,entryPoint:'dust',targets:[{format:hdr,blend:{
        color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
        alpha:{srcFactor:'zero',dstFactor:'one-minus-src-alpha',operation:'add'}
      }}]},
      primitive:{topology:'triangle-list',cullMode:'none'},
      depthStencil:{format:depth,depthCompare:'greater',depthWriteEnabled:false}
    }).then(p=>{this.particles=p}))
    const pipeline=(name,module,bind,frag,formats,opts={})=>{
      const {solid=false,cascade=-1,constants={}}=opts
      const params={label:name,layout:d.createPipelineLayout({bindGroupLayouts:opts.extra?[common,bind,opts.extra]:[common,bind]}),
        vertex:{module,entryPoint:solid?'scene':opts.from||'screen',buffers:solid?geom:[],constants:solid?{CASCADE:cascade}:{}},
        primitive:{topology:'triangle-list',cullMode:'none'}}
      if(frag)params.fragment={module,entryPoint:frag,targets:formats.map(format=>({format,blend:opts.blend})),constants}
      if(solid)params.depthStencil={format:depth,depthCompare:cascade>=0?'less':'greater',depthWriteEnabled:true,
        depthBias:cascade>=0?1:0,depthBiasSlopeScale:cascade>=0?1.1:0}
      if(opts.copyDepth)params.depthStencil={format:depth,depthCompare:opts.test||'always',depthWriteEnabled:true}
      work.push(d.createRenderPipelineAsync(params).then(p=>{this[name]=p}))
    }
    for(let i=0;i<3;i++){
      pipeline('shadow'+i,object,mesh,null,[],{solid:true,cascade:i})
      pipeline('mask'+i,object,mesh,'alphaDepth',[],{solid:true,cascade:i})
    }
    pipeline('ground',object,mesh,'terrain',[rgba,rgba,'rg16float'],{solid:true})
    pipeline('surface',object,mesh,'surface',[rgba,rgba,'rg16float'],{solid:true})
    pipeline('reflected',object,mesh,'mirrorImage',[hdr],{solid:true,cascade:-2,extra:this.mirrorLayout,constants:{CASCADE:-2}})
    pipeline('street',object,mesh,'mirrorImage',[hdr],{solid:true,cascade:-3,extra:this.mirrorLayout,constants:{CASCADE:-3}})
    pipeline('probeView',object,mesh,'mirrorImage',[hdr],{solid:true,cascade:-4,extra:this.mirrorLayout,constants:{CASCADE:-4}})
    const probeLayout=layout(d,['2d'])
    this.probe.bind(d,probeLayout,group)
    pipeline('firstMip',convolve,probeLayout,'roughen',[hdr],{constants:{BASE:true}})
    pipeline('mip',convolve,probeLayout,'roughen',[hdr])
    pipeline('water',light,this.lightLayout,'crossWater',[hdr],{extra:this.waterLayout,copyDepth:true})
    pipeline('clearWater',light,this.lightLayout,'throughAir',[hdr],{extra:this.waterLayout,copyDepth:true})
    pipeline('strand',light,this.lightLayout,'clearStream',[hdr],{extra:this.waterLayout,copyDepth:true,test:'greater',from:'strand'})
    this.breathLayout=layout(d,['3d','2d:depth'])
    const overlay={blend:{
      color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
      alpha:{srcFactor:'zero',dstFactor:'one'}
    }}
    this.compositeLayout=layout(d,['2d','2d:depth'])
    pipeline('exhale',breath,this.breathLayout,'kindle',[hdr],overlay)
    pipeline('jet',breath,this.breathLayout,'kindle',[hdr],{constants:{REDUCED:true}})
    pipeline('composite',composite,this.compositeLayout,'bringForward',[hdr],overlay)
    pipeline('clouds',dome,clouds,'dome',[hdr])
    pipeline('ao',light,this.lightLayout,'occlusion',[rgba])
    pipeline('lighting',light,this.lightLayout,'resolve',[hdr],{extra:clouds})
    pipeline('temporal',fx,this.postLayout,'antialias',[hdr])
    pipeline('glow',fx,this.postLayout,'glow',[hdr])
    pipeline('blurU',fx,this.postLayout,'gaussian',[hdr],{constants:{HORIZONTAL:true}})
    pipeline('blurV',fx,this.postLayout,'gaussian',[hdr],{constants:{HORIZONTAL:false}})
    pipeline('finish',fx,this.postLayout,'finish',[this.format])
    this.skyView=texture(d,'Clouds',[3072,768],hdr).createView()
    const maps=texture(d,'Cascades',[this.shadowSize,this.shadowSize,3],depth)
    this.shadowArray=maps.createView({dimension:'2d-array'})
    this.mirrorBind=group(d,this.mirrorLayout,[this.shadowArray,this.compare,this.lanterns])
    this.cascades.forEach((l,i)=>l.view=maps.createView({dimension:'2d',baseArrayLayer:i,arrayLayerCount:1}))
    await Promise.all(work)
    this.resize()
  }
  resize(shot){
    const c=this.canvas
    const w=c.clientWidth,h=c.clientHeight
    const full=shot?.large
    const ratio=full?Math.min(3840/Math.max(w,h),Math.sqrt(8294400/(w*h))):Math.min(devicePixelRatio,Math.sqrt(this.maxPixels/(w*h)))
    const W=Math.round(w*ratio),H=Math.round(h*ratio),scale=full?1:this.scale
    if(W<1||H<1)return
    if(W!==c.width||H!==c.height){ c.width=W;c.height=H }
    const x=2*Math.ceil(W*scale/2),y=2*Math.ceil(H*scale/2)
    if(x===this.width&&y===this.height)return
    this.width=x;this.height=y
    for(const t of this.sizes)t.destroy()
    this.sizes.length=0
    const d=this.d
    this.historyTextures=[]
    const layer=(name,format,div=1,history=false)=>{
      const t=texture(d,name,[Math.max(1,Math.ceil(x/div)),Math.max(1,Math.ceil(y/div))],format,history?GPUTextureUsage.COPY_SRC:0)
      if(history)this.historyTextures.push(t)
      this.sizes.push(t)
      return t.createView()
    }
    this.color=layer('G-buffer albedo',rgba)
    this.normal=layer('G-buffer normals',rgba)
    this.z=layer('Depth',depth)
    this.velocity=layer('Object velocity','rg16float')
    this.occlusion=layer('Visibility',rgba,2)
    this.scene=layer('Radiance',hdr)
    this.opaque=layer('Colors before refraction',hdr)
    this.flatZ=layer('Depth including water',depth)
    this.mirror=layer('Reflected landscape',hdr,2)
    this.paving=layer('Dawnmarket puddles',hdr,2)
    this.mirrorZ=layer('Reflection depth',depth,2)
    this.plume=layer('Fire',hdr,2)
    this.compositeBind=[this.z,this.flatZ].map(z=>group(d,this.compositeLayout,[this.plume,z]))
    this.breathBind=[this.z,this.flatZ].map(z=>group(d,this.breathLayout,[this.maps.clouds,z]))
    this.waterBind=group(d,this.waterLayout,[this.opaque,this.mirror,this.maps.detail])
    this.accum=[layer('TAA even',hdr,1,true),layer('TAA odd',hdr,1,true)]
    this.bloom=layer('Bloom',hdr,4)
    this.tmp=layer('Blur',hdr,4)
    const makeLight=(occ,last)=>group(d,this.lightLayout,[this.z,this.normal,this.color,this.shadowArray,this.compare,this.skyView,this.lanterns,occ,last,this.feet,this.paving,this.probe.cube,this.windowGrid])
    const makeFx=(a,b)=>group(d,this.postLayout,[a,b,this.z,this.velocity,this.normal])
    this.aoBind=makeLight(this.color,this.accum[0])
    this.lightBind=this.accum.map(a=>makeLight(this.occlusion,a))
    this.taaBind=this.accum.map(a=>makeFx(this.scene,a))
    this.riverTaaBind=this.accum.map(a=>group(d,this.postLayout,[this.scene,a,this.flatZ,this.velocity,this.normal]))
    this.glowBind=this.accum.map(a=>makeFx(a,a))
    this.finishBind=this.accum.map(a=>makeFx(a,this.bloom))
    this.blurUBind=makeFx(this.bloom,this.bloom)
    this.blurVBind=makeFx(this.tmp,this.tmp)
    this.history=false
  }
  upload(geo){
    const entry=this.cache.get(geo)
    if(entry)return entry
    const pos=geo.attributes.position.data.array
    const indices=geo.index.array
    const vb=write(this.d,pos,GPUBufferUsage.VERTEX,geo.name)
    const ib=write(this.d,indices,GPUBufferUsage.INDEX,geo.name+' indices')
    const state={vb,ib,format:indices.BYTES_PER_ELEMENT===2?'uint16':'uint32',count:indices.length}
    this.cache.set(geo,state)
    this.stats.uploads++
    this.stats.geometryBytes+=pos.byteLength+indices.byteLength
    return state
  }
  drawObjects(enc,shadow,index) {
    const target=this.cascades[shadow]
    const mirror=shadow<=-2,square=shadow===-3,probe=shadow===-4
    const label=target?'Shadow '+shadow:probe?'Local reflection':square?'Reflected square':mirror?'Reflected view':'Materials'
    const pass=enc.beginRenderPass({label,timestampWrites:this.timer.interval(label),
      colorAttachments:target?[]:attachments(mirror?[probe?this.probe.output:square?this.paving:this.mirror]:[this.color,this.normal,this.velocity]),
      depthStencilAttachment:{view:target?.view||(probe?this.probe.z:mirror?this.mirrorZ:this.z),depthClearValue:target?1:0,depthLoadOp:'clear',depthStoreOp:'store'}})
    let pipeline
    pass.setBindGroup(0,this.baseBind)
    pass.setBindGroup(1,this.geomBind)
    if(mirror)pass.setBindGroup(2,this.mirrorBind)
    if(shadow===-2)pass.setScissorRect(...this.riverView.rect)
    const stats=this.stats
    const emit=(geo,batch,n,start)=>{
      const pipe=probe?this.probeView:square?this.street:mirror?this.reflected:target?this[(batch.cut?'mask':'shadow')+shadow]:batch.terrain?this.ground:this.surface
      if(pipe!==pipeline){pipeline=pipe;pass.setPipeline(pipe)}
      const {vb,ib,format,count}=this.upload(geo)
      pass.setVertexBuffer(0,vb);pass.setIndexBuffer(ib,format)
      pass.drawIndexed(count,n,0,0,start)
      stats.draws++
      if(mirror)stats.reflectedTris+=n*count/3
      else if(target)stats.shadowTris+=n*count/3
      else{stats.triangles+=n*count/3;stats.instances+=n}
    }
    const end=this.stage.collect(target?target.vp:probe?this.probe.vp:square?this.squareVP:mirror?this.riverView.frustum:this.vp,shadow,this.transforms,index,emit)
    pass.end()
    return end
  }
  quad(enc,pipe,bg,output,skySlice=-1){
    const pass=enc.beginRenderPass({label:pipe.label,timestampWrites:this.timer.interval(pipe.label),colorAttachments:attachments([output],skySlice>=0||pipe===this.exhale||pipe===this.composite?'load':'clear')})
    pass.setPipeline(pipe)
    if(skySlice>=0)pass.setScissorRect(0,skySlice*24,3072,24)
    pass.setBindGroup(0,this.baseBind)
    pass.setBindGroup(1,bg)
    if(pipe===this.lighting)pass.setBindGroup(2,this.skyBind)
    pass.draw(3);pass.end()
  }
  updateFrame(camera,env){
    const {tick,stage,frame:data,width:w,height:h}=this
    const p=camera.position
    stage.camera.copy(p)
    this.land.update()
    const forward=camera.getWorldDirection(V())
    this.probe.prepare(camera,forward,env,data,stage.quality)
    const jitter=tick%8
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const proj=camera.projectionMatrix
    proj.elements[8]=2*(times[jitter]-.5)/w
    proj.elements[9]=2*(times2[jitter]-.5)/h
    const shot=env.shot
    if(shot)lensProjection(proj,w,h,shot)
    // A stationary frame can accumulate independent lens samples in linear
    // radiance, including subpixel silhouettes, transparent leaves and smoke.
    data[174]=shot?1/(1+Math.min(shot.index,127)):0
    this.vp.multiplyMatrices(proj,camera.matrixWorldInverse)
    this.inv.copy(this.vp).invert()
    this.frustum.setFromProjectionMatrix(this.vp,WebGPUCoordinateSystem,true)
    this.river=stage.quality>=.85&&this.land.nearRiver(this.frustum)
    const focusSpring=V(spring.x,spring.y+1.47,spring.z)
    this.streams=p.distanceToSquared(focusSpring)<56*56&&this.frustum.intersectsSphere({center:focusSpring,radius:2.131})
    this.transmission=this.river||this.streams
    this.land.water.visible=!this.river
    if(this.river){
      this.mirrorVP.multiplyMatrices(this.wide,this.vp).multiply(this.waterPlane)
      this.mirrorVP.toArray(data,136)
      this.riverView.capture(this.mirrorVP,this.land.wetCells,proj,env.storm,w/2,h/2)
    }
    // The lower ward is paved on a 7 m terrace. In a wet street its mirror
    // view also captures people and eaves behind the main camera's frustum.
    const upper=p.y>court.y+.071&&p.y<court.y+15&&Math.abs(p.x-court.x)<13&&Math.abs(p.z-court.z)<18
    this.square=stage.quality>=.85&&forward.y<.43&&(upper||
      env.wet>.434&&p.y>7.017&&p.y<33&&Math.abs(p.x)<98&&p.z>-58&&p.z<53)
    const polished=upper?court.y+court.polish:7
    stage.reflectHeight=polished
    data[172]=this.square?polished:0
    data[173]=this.height*.5*camera.projectionMatrix.elements[5]
    if(this.square){
      this.squarePlane.setPosition(0,2*polished,0)
      this.squareVP.multiplyMatrices(this.wide,this.vp).multiply(this.squarePlane)
      this.squareVP.toArray(data,156)
    }
    proj.elements[8]=proj.elements[9]=0
    this.vp.toArray(data,0); this.inv.toArray(data,16)
    ;(this.history?this.prev:this.vp).toArray(data,32)
    this.prev.copy(this.vp)
    this.cold=winter(p.y,p.z)
    const {time,wet,storm,day,flash}=env
    const rain=env.rain*(1-this.cold)
    const fx=env.effects
    if(fx?.tracks?.refresh(env.player,fx.time)){
      this.d.queue.writeTexture({texture:this.trackMap},fx.tracks.imprint,{bytesPerRow:sheet},[sheet,sheet])
    }
    if(env.sun)this.lightDir.copy(env.sun)
    const sun=this.lightDir
    this.cascades.forEach((l,i)=>{
      const r=sunRadii[i]
      const target=p.clone().addScaledVector(forward,r*.18)
      const period=[1,18,160][i]
      l.update=i===0||l.target.distanceToSquared(target)>(r*.06)**2||l.dir.distanceToSquared(sun)>.00015||tick%period===0
      if(l.update){
        l.dir.copy(sun);l.target.copy(target)
        l.cam.position.copy(target).addScaledVector(sun,1000)
        l.cam.lookAt(target)
        l.cam.updateMatrixWorld(true)
        // Quantise the light projection to a shadow texel to suppress shimmer.
        l.vp.multiplyMatrices(l.cam.projectionMatrix,l.cam.matrixWorldInverse)
        for(const k of [12,13]){
          const a=l.vp.elements[k]*this.shadowSize*.5
          l.vp.elements[k]=Math.round(a)*2/this.shadowSize
        }
      }
      l.vp.toArray(data,48+i*16)
    })
    p.toArray(data,96);data[99]=time
    sun.toArray(data,100);data[103]=rain
    const dusk=(1-smooth(.18,.455,sun.y))*smooth(.13,.51,day)
    const night=1-smooth(.114,.44,day)
    const energy=day*(1.-storm*.935)
    const r=5.486+dusk*1.337-night*2.51,g=4.181-dusk*1.594-night*.435,b=2.846-dusk*1.928+night*3.19
    data.set([r*energy,g*energy,b*energy,wet],104)
    const gray=1.-storm*.21
    data.set([(.199+.034*dusk)*day*gray+.011,(.28-.04*dusk)*day*gray+.019,(.409-.117*dusk)*day*gray+.039,day],108)
    data.set([w,h,1/w,1/h],112)
    forward.toArray(data,116);data[119]=env.exposure??1.08
    const nearest=stage.lights.filter(l=>l.power>0&&l.position.distanceToSquared(p)<2500)
    nearest.sort((a,b)=>a.position.distanceToSquared(p)-b.position.distanceToSquared(p))
    const nb=Math.min(24,nearest.length)
    for(let i=0;i<nb;i++){
      const l=nearest[i]
      const intensity=l.power*(l.flame?1+.14*Math.sin(time*19+l.position.x)+.09*Math.cos(time*11+l.position.z):1)
      l.position.toArray(this.points,8*i)
      this.points[8*i+3]=l.range*l.range
      this.points[8*i+7]=l.shadow||0
      packCasters(this.points,i,l,stage.casters,stage.quality>.89)
      for(let j=0;j<3;j++)this.points[8*i+4+j]=l.color[j]*intensity
    }
    if(nb){
      indexLights(p,this.points,nb)
      this.d.queue.writeBuffer(this.lanterns,0,this.points)
    }
    data.set([.67+storm*1.25,storm,flash,tick%1024,this.history?1:0,nb,stage.quality,env.damage||0],120)
    const contacts=stage.contacts?.count||0
    if(contacts){
      this.marks.set(stage.contacts.data)
      indexFeet(p,this.marks,contacts)
      this.d.queue.writeBuffer(this.feet,0,this.marks)
    }
    data.set([env.player?.x||0,env.player?.y??-30,env.player?.z||0,contacts,env.horse?.x||0,env.horse?.y??-30,env.horse?.z||0,this.lastTime??time],128)
    data[220]+=storm*Math.max(0,Math.min(.1,time-(this.lastTime??time)))
    data[221]=this.cold
    data[222]=this.cold*storm
    data[223]=env.oathFlame||0
    this.lastTime=time
    const dye=env.player?.dye||0,livery=regalia[dye]||regalia[0]
    data[212]=livery[2];data[213]=livery[3];data[214]=livery[4]
    data[215]=dye?(stage.knightBones||0)+(dye===royalDye?.25:0):0
    if(stage.drape)data.set(stage.drape,216)
    if(env.frost)data.set(env.frost,224)
    if(stage.shroud)data.set(stage.shroud,232)
    data[175]=stage.quality>.85&&this.sills!==false?1:0
    env.bolt?.toArray(data,196)
    data[199]=env.oath||0
    const jet=env.jet
    if(jet){
      jet.mouth.toArray(data,200);data[203]=jet.power
      data.set([jet.x,jet.z,jet.time,jet.ash],204)
      data.set([jet.ashX,jet.ashZ,jet.dirX,jet.dirZ],208)
    }else{data[203]=data[207]=0}
    const focus=env.subject
    if(focus?.line)eyeline(focus,env.player,p,data.subarray(236,240))
    else data.fill(0,236)
    if(focus){
      const head=V(focus.x,focus.y+(focus.regent?1.448:1.67)*focus.scale,focus.z)
      head.toArray(data,152);data[155]=Math.max(.01,p.distanceTo(head)-.113)
    }else{
      const rider=env.player
      data[155]=env.freeCamera||!rider?-1:0
      if(rider)data.set([rider.x,rider.y+(rider.mounted?2.183:1.261),rider.z],152)
    }
    this.d.queue.writeBuffer(this.uniform,0,data)
  }
  drawWater(enc,last){
    const pass=enc.beginRenderPass({label:'Water',timestampWrites:this.timer.interval('Water'),
      colorAttachments:attachments([this.scene]),
      depthStencilAttachment:{view:this.flatZ,depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'store'}})
    pass.setPipeline(this.river?this.water:this.clearWater)
    pass.setBindGroup(0,this.baseBind)
    pass.setBindGroup(1,this.lightBind[last])
    pass.setBindGroup(2,this.waterBind)
    pass.draw(3)
    if(this.streams){
      pass.setPipeline(this.strand)
      pass.draw(32*10*6,16)
    }
    pass.end()
  }
  drawParticles(enc,env){
    const amount=env.effects?.count||0
    const quality=Math.min(1,this.stage.quality)
    const rate=env.rain>.031?env.rain*(1.-this.cold)*quality:0
    const blizzard=.081+.387*env.storm+.519*env.rain
    const snow=Math.floor(22133*this.cold*quality*blizzard)
    const drops=Math.floor(16384*rate),splashes=Math.floor(2026*rate)
    this.stats.snow=snow
    this.stats.particles=amount+drops+splashes+snow
    if(!this.stats.particles)return
    if(amount)this.d.queue.writeBuffer(this.motes,0,env.effects.data,0,amount*16)
    const pass=enc.beginRenderPass({label:'Weather and transient effects',timestampWrites:this.timer.interval('Weather'),colorAttachments:attachments([this.scene],'load'),
      depthStencilAttachment:{view:this.transmission?this.flatZ:this.z,depthReadOnly:true}})
    pass.setPipeline(this.particles)
    pass.setBindGroup(0,this.baseBind);pass.setBindGroup(1,this.moteBind)
    if(amount)pass.draw(6,amount)
    if(drops)pass.draw(6,drops,0,4096)
    if(splashes)pass.draw(6,splashes,0,20480)
    if(snow)pass.draw(6,snow,0,22528)
    pass.end()
  }
  render(camera,env){
    this.timer.begin(this.tick)
    this.resize(env.shot)
    this.updateFrame(camera,env)
    const enc=this.d.createCommandEncoder()
    const i=this.tick%2, last=1-i
    this.stats.reflectedTris=this.stats.triangles=this.stats.instances=this.stats.shadowTris=this.stats.draws=0
    this.quad(enc,this.clouds,this.skyBind,this.skyView,this.resetSky?-1:this.tick%32)
    this.resetSky=false
    let cursor=this.stage.joints
    this.transforms.set(this.stage.bones.subarray(0,cursor*16))
    for(let k=0;k<3;k++)if(this.cascades[k].update)cursor=this.drawObjects(enc,k,cursor)
    if(this.probe.active){
      cursor=this.drawObjects(enc,-4,cursor)
      this.probe.filter(this,enc)
    }
    if(this.river)cursor=this.drawObjects(enc,-2,cursor)
    if(this.square)cursor=this.drawObjects(enc,-3,cursor)
    cursor=this.drawObjects(enc,-1,cursor)
    this.d.queue.writeBuffer(this.world,0,this.transforms,0,cursor*16)
    this.quad(enc,this.ao,this.aoBind,this.occlusion)
    this.quad(enc,this.lighting,this.lightBind[last],this.transmission?this.opaque:this.scene)
    if(this.transmission)this.drawWater(enc,last)
    if(env.jet?.power>.01){
      const depth=this.transmission?1:0
      if(this.stage.quality>1.17)this.quad(enc,this.exhale,this.breathBind[depth],this.scene)
      else{
        this.quad(enc,this.jet,this.breathBind[depth],this.plume)
        this.quad(enc,this.composite,this.compositeBind[depth],this.scene)
      }
    }
    this.drawParticles(enc,env)
    this.quad(enc,this.temporal,(this.transmission?this.riverTaaBind:this.taaBind)[last],this.accum[i])
    this.quad(enc,this.glow,this.glowBind[i],this.bloom)
    this.quad(enc,this.blurU,this.blurUBind,this.tmp)
    this.quad(enc,this.blurV,this.blurVBind,this.bloom)
    this.quad(enc,this.finish,this.finishBind[i],this.context.getCurrentTexture().createView())
    this.timer.resolve(enc)
    this.d.queue.submit([enc.finish()])
    this.timer.read()
    if(env.shot?.pick){
      if(this.width>=5&&this.height>=5)readFocus(this.d,this.historyTextures[i],env.shot.pick,camera)
      env.shot.pick=null
    }
    // The queue orders these copies after this frame's draws. Both poses are
    // available next frame even if the object changes LOD or crosses batches.
    this.d.queue.writeBuffer(this.motion,0,this.stage.bones,0,16*this.stage.joints)
    for(const it of this.stage.skins)it.world.toArray(this.previousRig,it.skin*16)
    this.d.queue.writeBuffer(this.motion,8192*64,this.previousRig,0,16*this.stage.joints)
    this.history=true
    this.stats.frames=++this.tick
  }
}
