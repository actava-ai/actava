import {V,clamp,smooth} from '../math.js'

// Pose timing for conversations presented as text. A timed envelope for
// each vowel lets neighbouring sounds overlap. Labial stops briefly close
// the lips. Punctuation gives the speaker a breath and a change of gaze.
const vowels={
  a:[1,.22,.35],e:[.71,.08,.96],i:[.45,.13,.89],
  o:[.812,.927,.037],u:[.613,.976,.071],y:[.461,.16,.734]
}
const weight=/^(bell|hand|warning|farm|east|priory|clapper|ashwing|north|drake|horn|fire|watch|thanks|bread|free|rest|silver|sharpen|yourself)/
export function phrasing(line){
  const sounds=[],beats=[],breaths=[]
  let at=.185,index=0
  for(const raw of line.toLowerCase().match(/[a-z’']+|[0-9]+|[^\s]/g)||[]){
    if(/^[.,?!…—]$/.test(raw)){
      const wait=raw===','?.194:raw==='—'?.277:.423
      breaths.push(at+wait*.43)
      at+=wait
      continue
    }
    const word=raw.replace(/([^aeiou])e$/,'$1')
    const strong=weight.test(word)
    const syllables=word.match(/[aeiouy]+/g)||['e']
    if(strong||index%6===0){
      const last=beats.at(-1)
      if(!last||at-last.t>1.141)beats.push({t:at+.14,firm:strong?1:.593,side:index%3===0?-1:1})
    }
    if(/^[mbp]/.test(word)){
      sounds.push({t:at+.024,r:.089,closed:true})
      at+=.062
    }
    for(const [i,sound] of syllables.entries()){
      const len=.161+(i?0:.046)+.026*sound.length+(strong?.049:0)
      const [open,round,spread]=vowels[sound[0]]
      sounds.push({t:at+len*.47,r:len*.784,open:open*(strong?.99:i?.586:.792),round,spread})
      at+=len
    }
    if(/[mpb]$/.test(word))sounds.push({t:at+.006,r:.089,closed:true})
    at+=.028+.011*word.length
    index++
  }
  const text=line.toLowerCase()
  return {end:at+.1,sounds,beats,breaths,
    smile:/thanks|favour|friend|bread|paid|finest|kites|warm|the colours|liked that/.test(text),
    danger:/warning|raiders|stole|drake|teeth|its fire|stand your ground|fight you/.test(text),
    loss:/the king died|nine winters|took the blame|my brother|my father/.test(text),
    ring:/open a walnut/.test(text)}
}
function pulse(t,center,radius){
  const u=Math.abs(t-center)/radius
  return u<1?1-smooth(0,1,u):0
}
export function delivery(track,t){
  const active=smooth(0,.26,t)*(1-smooth(track.end-.288,track.end+.24,t))
  let jaw=0,round=0,width=0,shut=0,nod=0,lift=0,glance=0,beat=0,side=1
  for(const sound of track.sounds){
    if(sound.t>t+.48)break
    const k=pulse(t,sound.t,sound.r)
    if(!k)continue
    if(sound.closed)shut=Math.max(shut,k)
    else{
      jaw+=k*sound.open
      round+=k*sound.round
      width+=k*sound.spread
    }
  }
  for(const point of track.beats){
    const s=t-point.t
    const emphasis=pulse(s,.157,.663)*point.firm
    if(emphasis>beat){side=point.side;beat=emphasis}
    lift+=point.firm*pulse(s,-.071,.467)
    nod+=point.firm*(.037*pulse(s,-.13,.373)-.057*pulse(s,.187,.268))
  }
  for(const at of track.breaths)glance+=pulse(t,at,.506)*Math.sin(at*1.43)
  // An involuntary glance at the dent in the ring, then back to the
  // knight. Ease the expression after the last word, even if the player
  // takes time to respond.
  const memory=track.ring?smooth(.18,.816,t)*(1.-smooth(track.end*.59,track.end*.818,t)):0
  const under=track.ring?smooth(1.72,5.77,t):0
  const grief=track.loss?smooth(.104,1.415,t)*(.49+.414*active):0
  const frown=track.danger?active*(.478+.334*beat+.117*Math.sin(t*1.57)):0
  const smile=track.smile?smooth(-.163,.847,t)*(.614+.251*Math.sin(t*1.284)):
    track.ring?.742*pulse(t,track.end*.49,1.133)-.436*grief:-.18*active-.346*frown-.424*grief
  const lower=memory*.817+grief*(.164+.361*glance)
  let squint=clamp(.124*frown+.075*grief+.061*smile+.043*lower,0,.18)
  if(track.loss&&track.breaths.length>0){
    const rest=track.breaths[track.ring?0:track.breaths.length-1]
    squint=Math.max(squint,pulse(t,rest,.218))
  }
  return {jaw:clamp(jaw,0,1)*(1-shut),round:clamp(round,0,1),width:clamp(width,0,1),
    smile,beat:beat*active,side,lift,nod:nod-.177*lower,glance,active,lower,frown,grief,under,squint}
}

// Project a shared fixation point onto the actor's moving optical axes.
// Use one direction for both eyes. The cornea UVs include a small resting
// convergence. Independent projections there would double the convergence.
export function eyeline(person,listener,camera,frame){
  const {line,rig}=person
  const p=rig.point('head',V(),V(0,.08,-.109))
  const horizontal=rig.point('head',V(),V(.1,.08,-.109)).sub(p).normalize()
  const vertical=rig.point('head',V(),V(0,.18,-.109)).sub(p).normalize()
  const at=V(listener.x,listener.y+(listener.mounted?2.351:1.676),listener.z)
  at.lerp(camera,.163).sub(p).normalize()
  frame[0]=clamp(.875*horizontal.dot(at)-.174*line.glance,-.345,.345)
  frame[1]=clamp(.729*vertical.dot(at)*(1.-.975*line.lower)-.261*line.lower,-.259,.194)
  frame[2]=line.under
  frame[3]=line.squint
}
