import {smooth} from './math.js'

// Dimensions shared by the masons, the character controller and the
// sunlight projection in the deferred pass. Metres, measured from the nave.
export const court=Object.freeze({
  x:32,z:-57,y:28.5,w:18.4,d:22.6,thickness:.94,eaves:23.48,
  rose:14.39,r:3.526,sill:3.418,pane:3.024,head:14.972,spring:12.39,
  portal:4.24,doorSpring:3.961,polish:.036,bays:5
})
const c=court
export const lightPattern=`
const nave=vec3f(${c.x},${c.y},${c.z});
const panes=vec2f(${(c.w-c.thickness)*.5},${(c.d-c.thickness)*.5});
const bayWidth=${c.d/c.bays};
const lowerEdge=${c.sill};
const archCrown=${c.head};
const archSpring=${c.spring};
const lightWidth=${c.pane};
const roseHeight=${c.rose};
const roseRadius=${c.r};
`
export const courtName='Hall of the Hart'
export const inNave=p=>Math.abs(p.x-c.x)<c.w*.5-.33&&Math.abs(p.z-c.z)<c.d*.5-.33
export const resonance=p=>smooth(9.6,7.1,Math.abs(p.x-c.x))*smooth(12.617,9.123,Math.abs(p.z-c.z))
export const nearSteps=p=>Math.abs(p.x-c.x)<3.86&&Math.abs(p.z-(c.z-c.d*.5))<3.416


export const statuary=['GiltHart','Throne','GiltHartFar','ThroneFar']
export const dais={start:4.56,half:4.333,rise:.155,run:.332,count:6}
export const pedestal=c.polish+dais.count*dais.rise
export function palaceFloor(x,z,exact=false){
  const u=Math.abs(x-c.x),v=z-c.z
  if(v< -10.59||v>10.5||u>8.41)return 0
  const reach=Math.min(v-dais.start,dais.half-u)
  if(reach<0)return c.polish
  const n=reach/dais.run
  const t=exact?Math.floor(n)+1:n+Math.min(.5,n*1.47)
  return c.polish+dais.rise*Math.min(t,dais.count)
}
