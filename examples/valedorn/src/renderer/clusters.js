// Small lights and boot contacts have compact support. Mark all two-metre
// tiles touched by each support disc, including the guard band for rounding
// between a JS double and a shader float. Depth and the exact falloff are
// still evaluated per pixel. This works unchanged for planar reflections.
export const maxContacts=84
export const pawStart=8*maxContacts
export const pointStart=24*(12+8*8)
export const area=64,patch=32
export const pawBuffer=()=>new Float32Array(pawStart+patch*patch*4)
export const lampBuffer=()=>new Float32Array(pointStart+area*area)

function raster(eye,buffer,count,width,start,feet){
  const step=feet?4:1
  const ox=width/2-Math.floor(Math.fround(eye.x)*.5)
  const oz=width/2-Math.floor(Math.fround(eye.z)*.5)
  buffer.fill(0,start)
  for(let i=0;i<count;i++){
    const p=i*8
    const x=buffer[p]*.5,z=buffer[p+2]*.5
    const radius=(feet?.87:Math.sqrt(buffer[p+3])*.5)+.006
    const x0=Math.max(0,ox+Math.floor(x-radius)),x1=Math.min(width-1,ox+Math.floor(x+radius))
    const z0=Math.max(0,oz+Math.floor(z-radius)),z1=Math.min(width-1,oz+Math.floor(z+radius))
    // The 24 low bits of an integer fit exactly in a 32-bit float. Contacts
    // are in four groups of 21 to avoid dropping distant shadows at capacity.
    const offset=feet?Math.floor(i/21):0
    const bit=1<<(feet?i%21:i)
    for(let v=z0;v<=z1;v++){
      const q=start+v*width*step+offset
      for(let j=q+x0*step,last=q+x1*step;j<=last;j+=step)buffer[j]|=bit
    }
  }
}
export const indexLights=(eye,data,n)=>raster(eye,data,n,area,pointStart,false)
export const indexFeet=(eye,data,n)=>raster(eye,data,n,patch,pawStart,true)
export const clusterCode=`
fn lampTile(p:vec3f)->vec2u{
    let t=floor(p.xz*.5)-floor(f.eye.xz*.5)+${area/2}.;
    let c=vec2u(clamp(t,vec2f(0.),vec2f(${area-1}.)));
    return vec2u(${pointStart/4}u+c.y*${area/4}u+c.x/4u,c.x%4u);
}
fn bootTile(p:vec3f)->u32{
    let t=floor(p.xz*.5)-floor(f.eye.xz*.5)+${patch/2}.;
    let c=vec2u(clamp(t,vec2f(0.),vec2f(${patch-1}.)));
    return ${pawStart/4}u+c.y*${patch}u+c.x;
}
`
