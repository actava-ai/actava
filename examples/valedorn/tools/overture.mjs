// The Watch, an arrangement in D Dorian for the short film.
// 34 four-beat bars. At 100 BPM every quarter note is exactly 36 frames.
import {mkdir} from 'node:fs/promises'
import {Band} from './band.mjs'
const beat=.6,measure=beat*4,seconds=34*measure
const band=new Band(seconds)
const changes={
  d:[38,45,50,53,57,62],c:[36,43,48,52,55,60],
  a:[33,40,45,48,52,57],g:[31,38,43,47,50,55],
  f:[41,48,53,57,60,65],b:[34,41,46,50,53,58],
  E:[40,47,52,55,59,64],A:[33,40,45,49,52,57]
}
const form='d c a d | f c g d | f a a d | d c A d | d b c A | d f c g | b d a b | d c A d | d d'.replace(/[ |]/g,'')
const melody=[
  [0,0,0,0],[0,0,0,0],[0,0,69,72],[74,0,77,76],
  [77,81,0,79],[76,0,72,0],[71,0,74,79],[77,74,0,0],
  [69,72,77,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],
  [0,0,0,0],[0,0,0,0],[0,0,0,0],[74,0,0,0],
  [0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],
  [0,0,65,69],[72,69,0,0],[67,0,0,0],[0,0,71,74],
  [70,0,65,70],[69,0,74,0],[0,0,0,0],[0,0,0,0],
  [0,0,0,0],[0,0,0,0],[0,0,0,0],[74,0,77,76],
  [74,0,69,0],[0,0,0,0]
]
for(let bar=0;bar<form.length;bar++){
  const key=changes[form[bar]]
  const start=bar*measure
  const transient=(id,time,level,speed=1,pan=0)=>{
    band.voice(id,level,null,speed,start+time*beat,'score',pan)
  }
  const note=(id,time,pitch,amp,pan=0,detune=1)=>{
    if(pitch)band.note(id,pitch,amp,start+time*beat,pan,detune)
  }
  const strings=(sustain=.14,chorus=.0)=>{
    note('viol',0,key[0]+12,sustain,-.34)
    note('viol',.071,key[1]+12,sustain*.666,.37,.9987)
    if(chorus){
      note('choir',.103,key[2],chorus,.241)
      note('choir',.33,key[4],chorus*.754,-.457)
      note('choir',1.741,key[3],chorus*.627,.137)
    }
  }
  const boom=(b=0,v=.331)=>{
    transient('drum',b,v,.764,-.09)
    transient('drum',b+.049,v*.43,1.16,.29)
  }
  const warrior=bar>=11&&bar<=14||bar>=16&&bar<=19||bar>=26&&bar<=30
  const travel=bar>=3&&bar<=8||bar>=23&&bar<=25
  const suspended=[9,10,15,22].includes(bar)
  const final=bar>=31
  const double=bar!==11&&bar!==26
  if(warrior){
    strings(.133,bar>=25?.116:0)
    boom(0,.442)
    for(const q of [0,1.5,2.5,3.5]){
      if(!double&&q!==0&&q!==3.5)continue
      const f=q===0?.72:q===3.5?1.24:.94
      if(q>0)transient('drum',q,.179,f,q===3.5?.21:-.18)
      note('rebec',q,q===2.5?key[1]:key[0],q===0?.281:.184,-.296)
      note('rebec',q+.018,q===3.5?key[3]:key[2],.119,.284,1.003)
    }
    if(double)for(let j=0;j<8;j++){
      if(j%2===1||j===6){
        note('pluck',j*.5+.038,key[j===7?3:j%3+1],j===7?.212:.174,.37)
        if(bar%2===1)note('rebec',j*.5+.068,key[4]+(j%3?0:2),.093,.271)
      }
    }
    if([11,14,16,18,19,26,27,29,30].includes(bar)){
      note('huntingHorn',0,key[2],.227,-.214)
      note('huntingHorn',.1,key[1]+12,.137,.389)
    }
    if(double){
      transient('tabor',1,.193,.95,.41)
      transient('tabor',3,.221,1.03,.26)
      if(bar%2===0||bar===19){
        for(let i=0;i<4;i++)transient('tabor',3.12+i*.213,.072+i*.036,.96+i*.018,i%2?.21:-.21)
      }
    }
  }else if(travel){
    const light=bar<9
    strings(.088,light?.0:.077)
    const figure=light?[1,2,3,4,2,3,4,5]:[1,0,3,4,2,0,1,3]
    for(let i=0;i<8;i++){
      const b=i*.5+.019*Math.sin(i*1.45+bar*.301)
      const v=(i%3===0?.237:.167)*(light?1:.653)
      note('pluck',b,key[figure[i]],v,-.36)
      if(i===3||i===6)note('pluck',b+.094,key[figure[i]]+12,v*.311,.431,1.004)
    }
    boom(0,.239)
    transient('drum',2.48,.138,1.034,.317)
    transient('tabor',1.481,.106,1.12,.28)
    transient('tabor',3.108,.129,.973,.364)
    if(bar>=23)note('huntingHorn',.02,key[2],.124,-.45)
  }else if(suspended){
    if(bar===15)boom(0,.361)
    strings(.074,bar===22?.091:0)
    note('pluck',0,key[1],.163,-.47)
    if(bar===10)note('huntingHorn',1.093,key[2],.183,.18)
    if(bar===9||bar===22)note('pluck',2,key[4],.086,.35)
  }else if(final){
    if(bar!==33){
      boom(0,bar===31?.403:.223)
      strings(.176,.192)
      note('huntingHorn',0,key[2],.154,-.306)
      note('huntingHorn',.03,key[4],.123,.489)
      note('pluck',2.11,key[3],.191,.29)
    }else{
      note('viol',0,50,.091,-.34)
      note('pluck',.03,50,.249,-.426)
      note('pluck',.16,57,.22,.296)
      note('pluck',.24,62,.174,.093)
    }
  }else{
    strings(bar===0?.084:.128,bar>=20?.146:.047)
    if(bar===0)transient('bell',0,.164,.665,.074)
    if(bar<2||bar>=20)note('pluck',0,key[1],.216,-.291)
    for(const [j,t] of [1.051,1.521,2.978].entries()){
      note('pluck',t,key[j+2],.177-.021*j,.394)
    }
  }
  for(let j=0;j<4;j++){
    const pitch=melody[bar][j]
    if(!pitch)continue
    const time=j+.013+.028*Math.sin(j*13.17+bar*5.)
    const amp=(final?.068:.064)+.014*Math.cos(j*4.53)
    note('pipe',time,pitch,amp,.144)
    note('pipe',time+.387,pitch,amp*.218,-.571,.999)
    if(bar===3||bar===7||final)note('pluck',time-.012,pitch-12,.146,.244)
  }
}
await mkdir('output/cinema',{recursive:true})
band.diffuse(.129)
console.log(await band.write('output/cinema/The-Watch.wav',{level:.786,fadeIn:.449,fadeOut:1.41}))
