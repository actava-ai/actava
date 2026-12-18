import {strain} from '../tests/deformation.mjs'
const {edges,joints}=strain()
const display=p=>p.toArray().map(x=>Math.round(x*1000)).join(' ')
const describe=({p,a,b,w})=>display(p)+' · '+joints[a][0]+' '+joints[b][0]+' '+Math.round(w*100)+'%'
console.log('Max strain including 6 mm allowance',...[0,.0005,.001,.005,.01,.05,.1,.5].map(k=>+edges[Math.floor(k*edges.length)].ratio.toFixed(2)))
const points=[]
for(const e of edges){
 if(points.some(p=>p.distanceTo(e.a.p)<.13))continue
 points.push(e.a.p)
 console.log(Math.round(e.phase*100),e.ratio.toFixed(2),Math.round(e.stretch*1000),describe(e.a),'→',describe(e.b))
 if(points.length>12)break
}
