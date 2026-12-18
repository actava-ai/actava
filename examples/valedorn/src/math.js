import {resource} from './resource.js'
import { Matrix4, Vector3, MathUtils } from 'three'
export const PI = Math.PI, TAU = PI * 2, {sin, cos, abs, hypot, min, max, sqrt, atan2, floor} = Math
export const clamp = MathUtils.clamp, lerp = MathUtils.lerp
export const sat = x => Math.max(0, Math.min(1, x))
export const smooth = (a, b, x) => { const t = sat((x-a)/(b-a)); return t*t*(3-2*t) }
export const ease = (k, dt) => 1 - Math.exp(-k*dt)
export const damp = (a,b,k,dt) => lerp(a,b,ease(k,dt))
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
export const turn = (a,b,k,dt) => a+wrap(b-a)*ease(k,dt)
export const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
export const facing = (a,b) => Math.atan2(a.x-b.x,a.z-b.z)
export const V = (x,y,z) => new Vector3(x,y,z)
export function random(seed=1345) {
  let n = seed >>> 0
  function r(low=0, high=1) {
    n = (Math.imul(1_664_525,n)+1_013_904_223) >>> 0
    return low+(high-low)*n/0x1_0000_0000
  }
  r.pick = a => a[Math.floor(r(0,a.length))]
  r.int = (a,b) => Math.floor(r(a,b+1))
  r.chance = p => r()<p
  return r
}
export function pose(x=0,y=0,z=0,yaw=0,s=1,h=s,d=s) {
  const a=cos(yaw),b=sin(yaw)
  return new Matrix4().set(a*s,0,b*d,x, 0,h,0,y, -b*s,0,a*d,z, 0,0,0,1)
}
export async function binary(path,compressed=false) {
  const res = await resource(path)
  if(!res.ok) throw new Error('Could not load '+path)
  const data=await res.arrayBuffer()
  if(!compressed||new Uint8Array(data)[0]!==31)return data
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
export const color3 = v => Array.isArray(v) ? v : [(v>>16&255)/255,(v>>8&255)/255,(v&255)/255]
export const tint = (col,amount) => color3(col).map(c=>sat(c*amount))
