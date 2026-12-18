import {testWorld,harness} from '../tests/world.mjs'
import {traveller} from '../tests/travel.mjs'
import {captain,relic,bell} from '../src/game/adventure.js'
let h=harness(testWorld()),{game:g,press,tick}=h,{to,fight}=traveller(h)
function show(){console.log(g.time.toFixed(1),g.step,g.player.x.toFixed(1),g.player.z.toFixed(1),g.ctx?.label,g.remaining,g.dialog?.speaker)}
press('use');show();to(captain.x,captain.z,{range:2.5});show();press('use');press('enter');show();to(162,-29);show();press('use');tick(40);show();to(162,-39,{interrupt:true});show();console.log(fight());show();to(relic.x,relic.z,{range:2.64});show();press('use');show();to(bell.x,bell.z,{range:3.9});show();press('use');press('enter');show()
