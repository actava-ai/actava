// "Six Coppers" in 6/8. The note clock drives both the two hand poses
// and Web Audio so a pause or a dialogue cut never detaches the performance.
export const eighth=.217
const air=[
  [57,60,62,65,64,62],[60,57,55,53,55,57],
  [62,65,69,67,65,62],[64,62,60,57,55,53],
  [55,58,62,65,62,58],[60,64,67,69,67,64],
  [65,64,62,60,57,60],[62,57,53,50,53,55],
  [57,60,62,65,64,62],[60,57,55,53,55,57],
  [62,65,69,72,69,65],[67,65,64,60,57,55],
  [58,62,65,67,65,62],[60,64,67,72,69,64],
  [65,62,57,60,57,53],[50,53,57,62,57,53]
].flat()
const roots=[38,41,38,36,43,36,41,38,38,41,38,36,34,36,41,38]
export const melody=index=>air[index%air.length]
export const bass=index=>roots[Math.floor(index/6)%roots.length]+(index%6===3?7:0)
