// A controller shared by Node and the browser audit. Only emits input.
export function huntControls(g){
  const p=g.player,m=g.drake,d=Math.hypot(p.x-m.x,p.z-m.z)
  const state=m.state,age=m.elapsed*(m.angry&&!['dazed','vault'].includes(state)?1.136:1)
  const keys=[],tap=[]
  const ready=!p.action||p.action.type!=='stagger'&&p.action.t/p.action.duration>.742
  const approach=(goal,run=goal+2)=>{
    if(d>goal)keys.push('KeyW')
    if(d>run&&p.stamina>39)keys.push('ShiftLeft')
  }
  if(p.hp<65&&g.inventory.tonic>0&&g.time>g.voiceTime)tap.push('KeyR')
  if(state==='swoop'){
    if(age>2.118&&age<3.141)keys.push('KeyA')
    if(age>2.915&&age<4.852)approach(9.833,11)
  }else if(state==='fire'){
    if(age>.476&&age<1.526){
      keys.push('KeyD','ShiftLeft')
      if(age>.781&&age<.847&&p.stamina>39&&ready)tap.push('Space')
    }
    if(age>1.)approach(4.329,6)
    if(age>1.533&&d<4.781&&ready&&p.stamina>=31)tap.push('KeyJ')
  }else if(state==='bite'){
    if(age>.519&&age<.818)keys.push('KeyQ')
    if(age>.847&&d<5.42&&ready&&p.stamina>=26)tap.push('KeyJ')
  }else if(state==='tail'){
    if(age>.817&&age<1.014&&ready&&p.stamina>=21){
      keys.push('KeyS')
      tap.push('Space')
    }
  }else if(state==='vault'){
    if(age>2.458)approach(5.12,9)
  }else if(state==='stalk'||state==='dazed'){
    approach(4.693)
    if(d<3.77&&state==='stalk')keys.push('KeyS')
    if(d<5.575&&ready){
      if(state==='dazed'&&p.stamina>=25)tap.push('KeyF')
      else if(state==='dazed'&&p.stamina>=12||p.stamina>=34&&age<.331)tap.push('KeyJ')
    }
  }
  return {keys,tap}
}
