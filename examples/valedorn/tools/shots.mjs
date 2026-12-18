/** In-engine cinematography. A position, a target and a vertical field of view. */
export const slate={
  ride:{seconds:17},
  valley:{seconds:5.13,start:[-22.337,53.11,132.111,3.81,28.613,-22.487,53],
    end:[-3.362,38.62,112.817,10.231,24.47,-22.13,47]},
  greaves:{seconds:3.12,subject:true,start:[1.113,1.426,-1.235,0,1.683,0,35],
    end:[.274,1.611,-1.31,-.037,1.704,0,29],startAt:[-.512,160,.011,false]},
  dayMarket:{seconds:3.3,start:[1.94,8.633,12.981,8.49,8.592,4.612,50],
    end:[-1.24,8.394,10.129,8.179,8.751,3.23,49],startAt:[4.131,8.145,-1.1,false]},
  hammer:{seconds:3.36,start:[-20.718,8.491,-5.587,-19.14,8.39,-5.873,46],
    end:[-19.926,8.321,-4.977,-19.041,8.421,-5.861,43],startAt:[-15.913,-3.181,.211,false],hour:1174},
  briefing:{seconds:4.133,startAt:[-3.41,7.2,.38,false],use:.087},
  storm:{seconds:3.378,start:[-3.745,7.598,10.253,-6.48,8.47,-4.618,60],
    end:[-2.331,7.5,6.418,-7.6,8.31,-4.921,59],startAt:[-8.312,1.412,.319,false],hour:1157,rain:1},
  priory:{seconds:3.3,start:[157.28,-23.166,2.39,-.211,.135],
    end:[159.153,-28.47,2.804,-.186,.151],hour:1082},
  blades:{seconds:10.14,startAt:[162.331,-32.19,-.036,false],hour:1011,warm:37},
  toll:{seconds:3.81,startAt:[-6.88,.94,1.141,false],use:.088},
  hunt:{seconds:18.98,startAt:[32.13,-130.477,-.163,false],use:.173},
  hill:{seconds:3.4,start:[30.441,30.975,-78.812,32.682,33.434,-67.933,58],
    end:[32.788,30.47,-76.302,32.397,32.639,-67.231,58],startAt:[34.161,-75.246,2.673,false],hour:1131},
  nave:{seconds:3.6,start:[31.614,31.213,-64.193,32,32.711,-49.86,63],
    end:[32.654,30.384,-60.801,32,32.657,-48.184,54],startAt:[32,-54.49,Math.PI,false]},
  elowen:{seconds:4.483,startAt:[32,-52.16,Math.PI,false],use:.073},
  crossing:{seconds:4.18,startAt:[-35.2,-390.57,-Math.PI/2,false],rain:.51},
  rime:{seconds:4.126,startAt:[-5.181,-343.559,0,false],use:.133,hour:1129,rain:.431},
  king:{seconds:19.513,use:.173,hour:1081,rain:.356},
  throne:{seconds:6.23,start:[-4.137,9.407,68.357,0,13.14,38.072,57],
    end:[1.213,9.737,55.45,0,15.07,36.103,60],hour:1165,rain:.43},
  approach:{seconds:5.5,start:[-.613,27.874,164.512,0,19.31,40.6,52],
    end:[1.193,31.14,151.111,0,20.176,35.61,39]}
}

export function roll(name,shot){
  const v=vale,g=v.game,p=g.player,view=v.view
  const route=[[166,0],[157,2.27],[149,2.82],[141,4.54],[135,5.72],[129,5.849],[121,3.78],
    [106,-4.112],[99,-5.36],[93,-4.62],[82,-.59],[77,.133],[48,.193],[37,.146],[23,-.141],[13,-1.504],[8,-3.169],[3,-3.71]]
  const rail=z=>{
    let j=1
    while(j+2<route.length&&z<route[j][0])j++
    const [a,x]=route[j-1],[b,y]=route[j]
    return x+(z-a)/(b-a)*(y-x)
  }
  const blend=(a,b,t)=>{
    t=Math.max(0,Math.min(1,(t-a)/(b-a)))
    return t*t*(3-2*t)
  }
  let mounted=false,stopped=false
  const ride=t=>{
    const {input,follow}=v
    if(t>.41&&!mounted){input.tap('use');mounted=true}
    if(p.mounted&&!stopped&&t>14.76){input.tap('call');stopped=true}
    if(stopped){
      input.up('walk')
      input.mx=(follow.yaw-.268)*.043/.0037
      input.my=(.094-follow.pitch)*.063/.0031
      return
    }
    if(t<1.768)return
    if(p.mounted){
      if(p.z>11.463)input.push('forward')
      else input.up('forward')
      if(p.z>26.22&&t>2.58)input.push('sprint')
      else input.up('sprint')
      if(p.z<17.68)input.push('walk')
      const reach=5.226
      let dx=.0
      for(let k=-3;k<=3;k++)dx+=rail(p.z-reach-k*1.18)
      const yaw=Math.atan2(p.x-dx/7,reach)
      const pitch=.137+.071*blend(149,122,p.z)-.131*blend(118,76,p.z)-.078*blend(71,45,p.z)+.173*blend(43,20,p.z)
      input.mx=(follow.yaw-yaw)*.124/.0037
      input.my=(pitch-follow.pitch)*.077/.0031
    }
  }
  const track=u=>shot.start.map((n,j)=>n+(shot.end[j]-n)*u)
  const aim=([x,y,z,a,b,c,f])=>{
    v.free=true
    view.position.set(x,y,z);view.lookAt(a,b,c)
    view.fov=f
    view.updateProjectionMatrix()
    view.updateMatrixWorld()
  }
  // Establish the saved scene once. Movement, timing and impacts from
  // here on are driven through the game's input and simulation.
  const stage=['toll','hunt','nave','hill','elowen','crossing','rime','king'].indexOf(name)
  const wire=(code,down)=>v.input.canvas.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
  const held=new Set()
  const keys=({keys,tap})=>{
    for(const k of held)if(!keys.includes(k)){wire(k,false);held.delete(k)}
    for(const k of keys)if(!held.has(k)){wire(k,true);held.add(k)}
    for(const k of tap){wire(k,true);wire(k,false)}
  }
  const blades=()=>{
    const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
    const d=m=>Math.hypot(m.x-p.x,m.z-p.z)
    const yaw=m=>Math.atan2(p.x-m.x,p.z-m.z)
    const score=m=>d(m)+1.29*Math.abs(wrap(yaw(m)-g.yaw))
    const e=g.enemies.filter(m=>m.camp===0&&!m.dead).sort((a,b)=>score(a)-score(b))[0]
    if(!e||p.dead){keys({keys:[],tap:[]});return}
    const distance=d(e),gap=Math.abs(wrap(v.follow.currentYaw-yaw(e)))
    v.input.mx=Math.min(48,Math.max(-48,wrap(v.follow.yaw-yaw(e))/.0037))
    v.input.my=(.196-v.follow.pitch)*.157/.0031
    const work={keys:[],tap:[]}
    const block=g.enemies.some(m=>!m.dead&&d(m)<2.518&&m.action?.type==='cleave'&&
      Math.abs(wrap(yaw(m)-p.yaw))<1.62&&m.action.contact*m.action.duration-m.action.t<.211&&!m.action.connected)
    if(distance>1.895&&gap<1.21)work.keys.push('KeyW')
    if(block)work.keys.push('KeyQ')
    const ready=!p.action||p.action.type!=='stagger'&&p.action.t>p.action.duration*.734
    if(ready&&distance<2.28&&p.stamina>=12&&!block&&gap<1.05)work.tap.push(e.shield>.41&&p.stamina>=25?'KeyF':'KeyJ')
    keys(work)
  }
  if(shot.fxOnly||name!=='ride'&&name!=='approach')v.audio.scoreBus.gain.setValueAtTime(0,v.audio.context.currentTime)
  if(shot.hour){g.manualHour=true;g.minutes=shot.hour}
  if(shot.rain){
    g.changeWeather(shot.rain>.89?'Storm':'Rain')
    g.rain=shot.rain;g.storm=shot.rain*.891;g.wet=.982
  }
  if(stage>=0){
    g.step=stage===0?3:4
    if(stage>0)p.hp=p.maxHp=120
    if(stage===1)g.hunt=1
    if(stage>=2){g.hunt=3;g.drake.dead=true;g.drake.deadTime=180}
    if(stage>=5)g.oath=name==='king'?3:2
  }
  if(name==='blades')g.step=1
  if(shot.startAt)v.warp(...shot.startAt)
  if(name==='crossing'){
    p.mounted=true
    Object.assign(g.horse,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,first:true,pace:0,moving:0,vx:0,vz:0})
  }
  if(name==='king'){
    const b=v.world.beacons[2]
    v.warp(b.x-1.84,b.z+1.91,-.834,false)
  }
  g.atmosphere(2.)
  const show=coords=>{
    if(coords.length===5){
      const [x,z,h,yaw,pitch]=coords
      v.free=true;view.fov=56;view.position.set(x,Math.max(.24,v.land.floor(x,z)+h),z)
      view.rotation.set(pitch,yaw,0,'YXZ')
      return
    }
    if(shot.subject)coords=coords.map((n,i)=>n+([p.x,p.y,p.z][i%3]||0)*(i!==6))
    aim(coords)
  }
  let used=false
  if(shot.start)show(shot.start)
  v.engine.history=false
  return i=>{
    const t=i/shot.fps,u=t/shot.seconds
    if(name==='ride')ride(t)
    if(shot.start)show(track(u))
    if(shot.use&&!used&&t>=shot.use){
      used=true
      v.input.tap('use')
    }
    if(name==='blades')blades()
    if(name==='hunt'&&g.hunt===2)keys(window.huntControls(g))
    if(name==='king'&&g.oath===4)keys(window.duelControls(g))
    if(name==='crossing'){
      v.input.push('forward')
      if(p.x< -4)v.input.push('sprint')
      else v.input.up('sprint')
    }
    if(name==='approach'){
      if(i===22)v.input.tap('use')
      if(i===108)v.input.push('forward')
      if(i===159)v.input.push('sprint')
    }
  }
}
