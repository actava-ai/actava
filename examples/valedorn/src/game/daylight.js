import {V,lerp,smooth} from '../math.js'

export const watches={Dawn:367,Noon:730,Amber:995,Dusk:1158,Moonrise:1360}
// A separate lunar track carries the directional shadows through the night.
// The low-angle segments are longer so there is time to enjoy both twilights.
const track=[
  [0,.069,.274,.529,-.884],
  [252,.074,-.581,.263,-.605],
  [292,.162,-.09,.137,-.69],
  [326,.316,.716,.081,-.539],
  [371,.706,.926,.193,-.392],
  [498,1.018,.821,.491,.167],
  [730,1.13,.52,.93,.3],
  [858,1.074,-.264,.714,-.379],
  [995,1,-.554,.398,-.724],
  [1096,.876,-.592,.288,-.717],
  [1158,.68,-.47,.18,-.85],
  [1199,.344,-.389,.088,-.94],
  [1231,.151,.067,.227,-.862],
  [1287,.078,.509,.421,-.718],
  [1360,.073,.45,.54,-.72],
  [1440,.069,.274,.529,-.884]
].map(([minute,day,x,y,z])=>({minute,day,sun:V(x,y,z).normalize()}))
export function sunAt(minutes,target){
  const t=((minutes%1440)+1440)%1440
  for(let i=1;i<track.length;i++){
    const a=track[i-1],b=track[i]
    if(t>b.minute)continue
    const f=(t-a.minute)/(b.minute-a.minute)
    const curve=lerp(f,smooth(0,1,f),.43)
    target.lerpVectors(a.sun,b.sun,curve).normalize()
    return lerp(a.day,b.day,curve)
  }
}
export function advanceHour(game,dt){
  if(!game.manualHour){
    const minutes=game.minutes
    // Quieter hours pass a little faster than busy market hours.
    const rate=.612+.689*(1.-smooth(.081,.461,game.day))
    game.minutes=(minutes+dt*rate+1440)%1440
    const t=game.minutes
    game.clock=t<304||t>=1218?'Moonrise':t<414?'Dawn':t>=1117?'Dusk':t<888?'Noon':'Amber'
  }
  return sunAt(game.minutes,game.sunTarget)
}
export const timeText=minutes=>{
  const h=Math.floor(minutes/60)%24,m=Math.floor(minutes%60)
  return String(h).padStart(2,'0')+'∶'+String(m).padStart(2,'0')
}
