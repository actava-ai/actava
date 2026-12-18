// A continuous envelope for the controller, discrete treads for sole IK.
// Both the samples and the geometry use the same 144 steps.
export const tread=.3125
export const shoulders=[[-3.123,-1.87],[3.87,5.123]]
export function onStairs(x,z){
  return z< -30.75&&z> -75.75&&Math.abs(x-1)>2.87&&Math.abs(x-1)<4.29
}
export function stairHeight(land,x,z) {
  const i=Math.floor((-z-30.75)/tread)
  return land.raw(x,-30.75-(i+1)*tread)+.019
}
