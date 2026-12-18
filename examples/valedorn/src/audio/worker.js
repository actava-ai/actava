import {bank,synthesize} from './synthesis.js'
for(const name of bank){
  const first=synthesize(name)
  const layers=[first]
  if(['rain','wind','drift','crickets','murmur','brook','impulse','vault'].includes(name))layers.push(synthesize(name,1))
  self.postMessage({name,layers},layers.map(a=>a.buffer))
}
self.postMessage({done:true})
