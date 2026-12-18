import {clamp,V,PI,TAU} from '../math.js'

// Millimetres, using a 24 mm tall gate. Focus is measured down the optical
// axis. The screen can be wider than 36 mm without changing vertical framing.
export const lensToFov=mm=>Math.atan(12/mm)*360/PI
export const fovToLens=fov=>12/Math.tan(fov*PI/360)
export const fStops=[0,22,16,11,8,5.6,4,2.8,2,1.4,1.2]
const v=V()
function halton(index,base){
  let t=0,k=1
  while(index>0){
    k/=base
    t+=(index%base)*k
    index=Math.floor(index/base)
  }
  return t
}

export function castLens(camera,base,shot){
  camera.position.copy(base.position)
  camera.quaternion.copy(base.quaternion)
  camera.fov=base.fov
  const i=shot.index
  shot.jx=halton(i+1,2)-.5
  shot.jy=halton(i+1,3)-.5
  let x=0,y=0
  if(shot.aperture>0&&i>0){
    const r=Math.sqrt(halton(i,5))*shot.mm/(2000*shot.aperture)
    const a=TAU*halton(i,7)
    x=r*Math.cos(a);y=r*Math.sin(a)
    camera.position.add(v.set(x,y,0).applyQuaternion(base.quaternion))
  }
  // The off-axis frusta coincide exactly on the chosen plane of focus.
  shot.dx=-x/shot.focus;shot.dy=-y/shot.focus
}
export function lensProjection(proj,w,h,shot){
  const a=proj.elements
  a[8]=2*shot.jx/w+a[0]*shot.dx
  a[9]=2*shot.jy/h+a[5]*shot.dy
}

// Reverse Z lives in the last channel of the HDR history in 16-bit float.
export function focusDistance(bytes,near,far){
  const z=[]
  for(let y=0;y<5;y++)for(let x=0;x<5;x++){
    const w=bytes[y*128+x*4+3],exponent=w>>10,fraction=w&1023
    z.push(exponent===0?fraction*2**-24:(1024+fraction)*2**(exponent-25))
  }
  const mid=z.sort((a,b)=>a-b)[12]
  return near*far/(near+mid*(far-near))
}

export function readFocus(device,texture,request,camera){
  const buffer=device.createBuffer({size:5*256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  const origin=[clamp(Math.floor(request.x*texture.width)-2,0,texture.width-5),
                clamp(Math.floor(request.y*texture.height)-2,0,texture.height-5)]
  const enc=device.createCommandEncoder()
  enc.copyTextureToBuffer({texture,origin},{buffer,bytesPerRow:256},[5,5])
  device.queue.submit([enc.finish()])
  buffer.mapAsync(GPUMapMode.READ).then(()=>{
    const distance=focusDistance(new Uint16Array(buffer.getMappedRange()),camera.near,camera.far)
    buffer.unmap()
    request.accept(distance)
  }).catch(()=>request.reject?.()).finally(()=>buffer.destroy())
}

export function saveFrame(canvas,done){
  const size=canvas.width+' × '+canvas.height
  // Starts the copy in the frame callback, while the swap chain is valid.
  canvas.toBlob(blob=>{
    if(!blob){done('Could not save image');return}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='Valedorn-'+new Date().toISOString().replace(/[.:]/g,'-')+'.png'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    done('PNG  ·  '+size)
  },'image/png')
}
