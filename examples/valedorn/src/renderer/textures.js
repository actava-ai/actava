import {resource} from '../resource.js'
import {binary} from '../math.js'

export async function picture(url) {
  const data=await resource(url)
  if(!data.ok)throw new Error('Missing local image '+url)
  return createImageBitmap(await data.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
}
export async function loadImages(cutouts=0) {
  const stack=(n,name)=>Promise.all(Array.from({length:n},(_,i)=>picture('./maps/'+name(i))))
  const [base,detail,foliage,noise,cloud,roof,probes,shadows,glacier]=await Promise.all([
    stack(32,i=>i+'.jpg'),stack(32,i=>i+'n.jpg'),stack(cutouts,i=>'leaf'+i+'.png'),
    picture('./maps/noise.png'),binary('./land/mist.gz',true),
    binary('./land/roofs.gz',true),binary('./land/irradiance.gz',true),binary('./land/lamps.gz',true),picture('./land/glacier.jpg')
  ])
  return {base,detail,foliage,noise,cloud,roof,probes,shadows,glacier}
}
export function uploadMaps(device,land,images,stage){
  const {TEXTURE_BINDING,COPY_DST,RENDER_ATTACHMENT}=GPUTextureUsage
  const use=TEXTURE_BINDING|COPY_DST
  const tex=(name,format,size,bpp,data,dimension='2d')=>{
    const t=device.createTexture({label:name,format,dimension,size,usage:use})
    device.queue.writeTexture({texture:t},data,{bytesPerRow:size[0]*bpp,rowsPerImage:size[1]},size)
    return t.createView()
  }
  const clouds=tex('Volume','rgba8unorm',[112,112,112],4,images.cloud,'3d')
  const roofs=tex('Rain intersections','r16uint',[4096,4096],2,images.roof)
  const [dim,layers]=new Uint32Array(images.shadows,0,2)
  const sources=new Float32Array(images.shadows,8,4*layers)
  for(let i=0;i<Math.min(layers,stage.lights.length);i++){
    const l=stage.lights[i],p=l.position,o=i*4
    if(Math.abs(p.x-sources[o])+Math.abs(p.z-sources[o+1])+Math.abs(p.y-sources[o+2])+Math.abs(l.range-sources[o+3])<.002)l.shadow=i+1
  }
  const lamps=tex('Omnidirectional lamp shadows','r8unorm',[dim,dim,layers],1,new Uint8Array(images.shadows,8+16*layers))
  const probes=tex('Directional skylight','rgba8unorm',[256,224,64],4,images.probes,'3d')
  const biome=tex('Soil','rgba8unorm',[1537,1537],4,land.biome)
  const ambient=tex('Sky visibility and tree cover','rg8unorm',[1537,1537],2,land.mulch())
  const height=tex('Lowlands','r16uint',[1537,1537],2,land.heights)
  const alps=tex('Peaks','r16uint',[1025,1025],2,land.range)
  const module=device.createShaderModule({code:`
    @group(0) @binding(0) var src:texture_2d<f32>;
    @group(0) @binding(1) var samp:sampler;
    struct V {@builtin(position) pos:vec4f,@location(0) uv:vec2f}
    @vertex fn vs(@builtin(vertex_index)i:u32)->V {
      let v=vec2f(f32((i<<1u)&2u),f32(i&2u));
      return V(vec4f(v*vec2f(2,-2)+vec2f(-1,1),0.,1.),v);
    }
    @fragment fn fs(v:V)->@location(0) vec4f{
      let a=textureSample(src,samp,v.uv);
      return a;
    }`})
  const sampler=device.createSampler({minFilter:'linear',magFilter:'linear'})
  const enc=device.createCommandEncoder({label:'Generate material mip chains'})
  function array(label,img,format,dimension='2d-array'){
    const n=Math.max(1,img.length),w=img[0]?.width||1,h=img[0]?.height||1
    const levels=Math.floor(Math.log2(w))+1
    const t=device.createTexture({label,format,size:[w,h,n],mipLevelCount:levels,usage:use|RENDER_ATTACHMENT})
    const pipe=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format}]}})
    for(let l=0;l<img.length;l++){
      if(img[l].width!==w||img[l].height!==h)throw new Error('Inconsistent texture size '+label+'/'+l)
      device.queue.copyExternalImageToTexture({source:img[l]},{texture:t,origin:[0,0,l],premultipliedAlpha:false},[w,h])
      img[l].close()
      const view=baseMipLevel=>t.createView({dimension:'2d',baseArrayLayer:l,arrayLayerCount:1,baseMipLevel,mipLevelCount:1})
      let a=view(0)
      for(let k=1;k<levels;k++) {
        const b=view(k)
        const pass=enc.beginRenderPass({colorAttachments:[{view:b,loadOp:'clear',storeOp:'store'}]})
        pass.setPipeline(pipe)
        pass.setBindGroup(0,device.createBindGroup({layout:pipe.getBindGroupLayout(0),
          entries:[{binding:0,resource:a},{binding:1,resource:sampler}]}))
        pass.draw(3);pass.end()
        a=b
      }
    }
    return t.createView({dimension})
  }
  const base=array('Albedo',images.base,'rgba8unorm-srgb')
  const detail=array('Normal + height',images.detail,'rgba8unorm')
  const decals=array('Cutouts',images.foliage,'rgba8unorm-srgb')
  const glacier=array('Eroded relief and snow',[images.glacier],'rgba8unorm','2d')
  const noise=array('Noise',[images.noise],'rgba8unorm','2d')
  device.queue.submit([enc.finish()])
  return {roofs,probes,lamps,clouds,biome,ambient,height,alps,base,detail,decals,noise,glacier}
}
