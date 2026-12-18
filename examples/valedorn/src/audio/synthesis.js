import {court} from '../court.js'

// Original procedural instrument and foley bank. These are rendered on a
// background thread; the main thread only schedules and positions voices.
export const Hz=32000
const {PI,sin,cos,exp,round,floor,pow,min,max,abs,sqrt}=Math,TAU=PI*2
let seed=549
const uniform=()=>((seed=(Math.imul(seed,1_664_525)+1_013_904_223)>>>0)/0x1_0000_0000)
const squareDistance=(value,mean,range)=>((value-mean)/range)**2
const white=()=>uniform()*2-1
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const ms=t=>round(t*Hz)
class Signal {
  constructor(len){this.duration=len;this.a=new Float32Array(ms(len))}
  add(start,length,fn){
    const a=this.a,n=ms(start),end=min(ms(start+length),a.length)
    for(let i=n;i<end;i++)a[i]+=fn((i-n)/Hz,(i-n)/(end-n),i-n)
    return this
  }
  // A changing pitch is integrated to maintain phase continuity.
  tone(at,duration,amp,f0,bend=0,decay=0,rise=.002,fall=.024,shape=sin){
    let phase=TAU*uniform()
    const shift=typeof bend==='function'?bend:(_,t)=>bend*t
    return this.add(at,duration,(t,u,i)=>{
      phase+=TAU/Hz*(f0+shift(t,u))
      return shape(phase)*amp*exp(-t*decay)*smooth(t/rise)*smooth((duration-t)/fall)
    })
  }
  noise(at,duration,amp,hz,width,decay=0,attack=.002,fall=.047,wash=null){
    // Two-pole resonator with a pair of zeros for band-limited turbulence.
    const pole=exp(-PI*width/Hz),a=pole*pole,b=2*pole*cos(TAU*hz/Hz)
    let y=0,prev=0,n0=0,n1=0
    const gain=amp*sqrt(max(.0001,1-pole))
    return this.add(at,duration,(t,u)=>{
      const n=white()
      const v=b*y-a*prev+n-n1
      prev=y;y=v;n1=n0;n0=n
      return v*gain*smooth(t/attack)*smooth((duration-t)/fall)*exp(-decay*t)*(wash?wash(t,u):1)
    })
  }
  modes(at,f0,partials,scale=1){
    for(const [k,gain,loss] of partials){
      this.tone(at,min(8/loss,this.duration-at),gain*scale,f0*k,0,loss,.00195*sqrt(k),.079)
    }
    return this
  }
  finish(norm=.94,seam=0){
    let v=0,mid=0
    const a=this.a
    if(seam>0){
      const t=ms(seam)
      for(let i=0;i<t;i++)a[i]=a[i]*smooth(i/t)+a[i+a.length-t]*(1-smooth(i/t))
      this.a=a.slice(0,-t)
    }
    for(const s of this.a){v=max(v,abs(s));mid+=s}
    const scale=norm/max(v,.000001)
    mid/=this.a.length
    for(let i=0;i<this.a.length;i++)this.a[i]=(this.a[i]-mid)*scale
    return this.a
  }
}
const clang=[[1,.639,3.1],[1.444,.334,1.85],[2.463,.45,4.4],[3.225,.312,3.4],[4.662,.184,9.69],[6.151,.126,8.5],[8.29,.049,22.31]]
const bells=[[.5,.293,.49],[1,.47,.49],[1.008,.269,.571],[1.191,.562,.714],[1.516,.481,1.61],[1.988,.221,1.446],[2.651,.222,1.381],[3.039,.132,1.71],[3.934,.222,1.322],[4.812,.111,2.67],[6.011,.16,3.88],[6.656,.032,6.82]]
// Two unevenly coupled pulse trains excite the throat and mouth cavities.
// The jaw gradually opens, moving the resonances up through the growl.
function beast(duration,base,drive){
  const s=new Signal(duration)
  let phase=0,undertone=0,glottis=0,friction=0,rasp=0,k=0,jitter=0,call=0
  const modes=[[91,63,.41],[219,83,.304],[437,161,.364],[744,192,.217],[1043,238,.233],[1873,329,.126],[2710,672,.052]]
  const cavities=modes.map(()=>[0,0,0,0,0])
  s.add(0,duration,(t,u,i)=>{
    const open=smooth(u/.217)*smooth((1.-u)/.484)
    const motion=.38*sin(49*t+sin(t*8.2))+.42*sin(t*24)+.242*sin(117*t)
    k=k*.994+white()*.033
    jitter=.998*jitter+.016*white()
    const croak=exp(-squareDistance(u,.263,.129))
    const snap=exp(-squareDistance(u,.113,.053))
    const arch=exp(-squareDistance(u,.561,.165))
    const pitch=base+drive*(croak*1.46+snap*.78+arch*.473+open*.2)+motion*9.63-17.14*u+18.47*k
    phase+=TAU*(pitch+2.77*sin(undertone*.57)+white()*2.54)/Hz
    undertone+=TAU*(.466*pitch+3.91*sin(phase*.16)+9.064*white())/Hz
    glottis=.523*glottis+.477*white()
    const pulse=Math.tanh((sin(phase)+.431*sin(undertone)+.172*glottis)*3.54)
    const edge=pow(.5+.5*cos(phase),5)*.714*(1.+.317*sin(undertone))
        rasp=.877*rasp+.124*white()
    const jaw=.5+.5*sin(undertone*.761+phase*.059)
    const source=(pulse*.116+edge*(.744-.644*u)+2.161*rasp+.193*glottis+.216*white())*(.452+.394*jaw+.341*motion)
    let y=0
    for(let j=0;j<modes.length;j++){
      const state=cavities[j]
      if(!(i%64)){
        const [freq,width,gain]=modes[j]
        const pole=exp(-PI*width/Hz)
        state[2]=2*pole*cos(TAU*freq*(1.+open*(j<2?.137:.39)+motion*.123+jitter*.12+k*.067+.164*croak)/Hz)
        state[3]=-pole*pole
        state[4]=gain*sqrt(1-pole)
      }
      const a=source-friction+state[2]*state[0]+state[3]*state[1]
      state[1]=state[0];state[0]=a
      y+=a*state[4]
    }
    friction=source
    // A strained upper register breaks above the second resonance.
    call+=TAU*(191+238*croak+94*snap+147*arch-115*u+25*motion+61*k+141*rasp)/Hz
    const whistle=(sin(call+1.89*rasp)+.417*sin(2*call+.741*pulse)+.118*sin(3*call))
    const level=.423*croak+.271*snap+.121*arch
    return (Math.tanh(y*1.96)+level*whistle*(.581+.511*jaw))*smooth(u/.108)*smooth((1.-u)/.397)*(.434+.532*open+.157*motion+.143*croak)
  })
  return s.noise(.02,duration-.02,.264,133,131,1.143,.105,.37)
    .noise(.039,duration-.039,.186,1123,768,.985,.192,.414).finish()
}
const makers={
  step:()=>new Signal(.429).noise(0,.18,.371,128,97,38).noise(.023,.231,.163,509,310,21).noise(.033,.23,.146,2930,2051,18)
    .tone(.006,.21,.47,102,-42,27).tone(.059,.123,.108,336,-86,45).noise(.161,.228,.052,1343,1181,22).finish(),
  earth:()=>new Signal(.399).noise(0,.313,.452,95,161,23).noise(.014,.349,.164,468,922,15)
    .noise(.048,.23,.079,2957,2926,12,.024).noise(.081,.176,.047,1681,712,14,.071).finish(),
  hoof:()=>{
    const sound=new Signal(.35).noise(0,.212,.581,228,141,24).noise(.036,.12,.138,1777,777,32)
      .tone(0,.21,.77,137,t=>119*exp(-66*t),29,.0008).tone(.013,.257,.223,93,-31,19)
    for(const k of [0,.027])sound.modes(k,352+75*white(),[[1,.33,52],[1.61,.221,43],[2.38,.129,42],[4.16,.147,53]])
    return sound.finish()
  },
  leather:()=>new Signal(.63).noise(0,.33,.28,236,330,5,.081).noise(.074,.56,.086,1266,815,5,.065)
    .noise(.115,.366,.121,2110,1623,8,.027).tone(.126,.257,.098,225,-102,9,.03).finish(),
  mail:()=>{
    const s=new Signal(.381)
    for(let i=0;i<13;i++){
      const t=uniform()*.19,f=1276+uniform()*3429
      s.modes(t,f,[[1,.537,41],[1.672,.23,34],[2.699,.143,47]],.21+uniform()*.694)
      s.noise(t,.069,.469,3202,2493,42,.001,.02)
    }
    return s.finish()
  },
  blade:()=>new Signal(.507).noise(.008,.34,.171,417,357,4,.147,.159).noise(.041,.228,.671,2423,2115,4,.115,.093)
    .noise(.062,.323,.211,889,773,6,.106,.17).tone(.083,.24,.159,781,-604,5,.068,.1)
    .tone(.052,.42,.079,1401,t=>-74*sin(t*14),3.412,.047,.2).finish(),
  dodge:()=>new Signal(.55).noise(0,.366,.469,287,254,4,.126,.195).noise(.036,.475,.278,1781,1563,3.4,.123,.269)
    .noise(.031,.36,.167,812,436,5,.091,.23).finish(),
  strike:()=>new Signal(.53).noise(0,.164,.771,1372,1267,32).noise(.011,.34,.665,246,183,18)
    .tone(.004,.37,.578,93,t=>165*exp(-60*t),24).noise(.056,.357,.193,2087,1931,14)
    .modes(.011,528,[[1,.27,23],[1.73,.129,14],[4.27,.245,18]]).finish(),
  block:()=>new Signal(2.166).noise(0,.32,.734,1962,3171,24,.001)
    .tone(.003,.253,.581,173,-144,23).noise(.007,.24,.57,563,294,17).modes(.002,685,clang).modes(.007,943,clang,.68).finish(),
  parry:()=>new Signal(2.72).noise(0,.47,.457,1826,1924,19,.001).noise(.002,.23,.532,456,206,20)
    .modes(.006,926,clang).modes(.063,622,clang,.72).modes(.135,1244,[[1,.31,2.22],[1.496,.17,2.73],[2.916,.061,2.14]]).finish(),
  bell:()=>new Signal(9.4).noise(0,.32,.421,350,593,15,.003).noise(.007,.171,.323,1355,1064,16,.011)
    .modes(.009,221,bells).modes(.051,220,bells,.38).finish(),
  coin:()=>new Signal(.833).modes(0,1470,[[1,.73,12],[1.81,.23,11],[2.739,.36,19]])
    .modes(.083,2188,[[1,.49,9],[1.14,.286,6],[2.387,.44,21]]).finish(),
  whistle:()=>new Signal(.861).noise(.0,.66,.07,1887,774,1.62,.057,.082)
    .tone(.012,.235,.58,1047,(_,u)=>451*smooth(u*1.3),0,.034,.021)
    .tone(.271,.49,.642,1302,(_,u)=>158*sin(u*3.6)-318*smooth(u*1.5-.5),0,.03,.169).finish(),
  bleat:()=>{
    const s=new Signal(1.023).noise(0,.167,.15,987,657,13,.032)
      .noise(.08,.841,.083,1487,972,1.88,.094,.18,t=>.72+.28*cos(89*t))
    for(const [j,p] of [.256,.318,.67,.422,.266,.377,.246,.21,.16,.065,.028].entries()){
      const key=j+1
      s.tone(.045,.822,p,178*key,(t,u)=>
        key*(51*sin(u*3.92)-16*exp(-55*t)+6.92*sin(87*t)+3.89*cos(116*t)),.74,.072,.234)
    }
    return s.finish()
  },
  cluck:()=>{
    const s=new Signal(.937)
    for(const [at,dur,root,g] of [[0,.162,524,.65],[.233,.206,497,.88],[.59,.285,418,.55]]){
      s.noise(at,dur,.176*g,1582,1686,9,.024)
      for(let h=1;h<=5;h++)s.tone(at,dur,g*(h===2?.748:.729/h),h*root,
        (t,u)=>h*(74*sin(5.76*u)-91*u+16*sin(143*t)),8,.023,.061)
    }
    return s.finish()
  },
  neigh:()=>{
    const s=new Signal(1.86)
    const bend=(t,u)=>142+282*smooth(t*3)-359*smooth(t-.18)+25*sin(t*52)+11*sin(t*21)+white()*8
    for(let i=1;i<10;i++)s.tone(0,1.644,1./sqrt(i),134*i,(t,u)=>bend(t,u)*i,1.15,.271,.42)
    s.noise(.016,1.632,.711,1362,1891,1.37,.194,.37)
    for(let i=0;i<6;i++)s.noise(.711+i*.122,.116,.65,764,516,2,.036,.073)
    return s.finish()
  },
  breath:()=>new Signal(.97).noise(.014,.664,.199,212,266,1,.183,.185)
    .noise(.147,.658,.261,562,352,1,.167,.282,t=>.698+.32*sin(61*t)).noise(.478,.463,.18,1377,1561,2,.16,.215).finish(),
  glass:()=>{
    const s=new Signal(1.03).modes(0,672,[[1,.237,8],[1.336,.151,12],[1.737,.069,17]])
    for(let i=0;i<9;i++)s.tone(.106+i*.069,.179,.548,213+uniform()*352,212,16,.009)
    return s.noise(.191,.643,.098,663,496,1,.161,.272).finish()
  },
  thunder:()=>{
    const s=new Signal(6.44).noise(.0,2.26,.516,547,729,8,.018,.32)
      .noise(.064,5.339,.838,114,87,.826,.062,.56).noise(.33,6.,.847,49,42,.53,.7,1.1)
    for(let k=0;k<13;k++)s.noise(.063+k*.214,1.912,.62*exp(-k*.17),61+91*uniform(),126,1.394,.084,.5)
    return s.finish()
  },
  fire:()=>{
    const s=new Signal(4.2).noise(0,4.2,.09,127,116).noise(0,4.2,.042,592,764).noise(0,4.2,.0073,1859,1413)
    for(let i=0;i<139;i++){
      const t=.06+uniform()*3.92
      s.noise(t,.167,.391*uniform()**2,739+uniform()*3187,1514,43,.0006,.02)
    }
    return s.finish(.92,.23)
  },
  brook:()=>new Signal(5.48).noise(0,5.48,.33,141,194,0,.04,.05,t=>.84+.16*sin(t*3.61))
    .noise(0,5.48,.189,748,912).noise(0,5.48,.064,1479,1772,0,.014,.04,t=>.791+.23*sin(6.7*t)).finish(.91,.43),
  wind:()=>new Signal(7.24).noise(0,7.24,.224,112,107,0,.009,.079,t=>.745+.21*cos(2.25*t))
    .noise(0,7.24,.128,303,234,0,.018,.056,t=>.82+.17*sin(1.13*t))
    .noise(0,7.24,.036,1684,2466,0,.041,.026,t=>.629+.27*sin(2.42*t)+.1*sin(4.731*t))
    .noise(.425,6.12,.057,246,21,.0,1.31,2.8).finish(.91,.54),
  rain:()=>{
    const s=new Signal(4.983).noise(0,4.983,.099,295,401).noise(0,4.983,.118,891,1069)
      .noise(0,4.983,.068,2648,3397).noise(0,4.983,.048,5931,4212)
    for(let i=0;i<921;i++){
      const t=uniform()*4.837
      s.noise(t,.081,.12+uniform()*.186,1611+uniform()*4717,1556,139,.0014,.013)
      if(i%5===0)s.tone(t,.034,.074+uniform()*.117,1685+uniform()*1656,931,109,.001,.019)
    }
    return s.finish(.946,.337)
  },
  roof:()=>{
    // Water tapping wood, cloth and slate at a spread of natural frequencies.
    const s=new Signal(5.47).noise(0,5.47,.053,267,134)
    for(let i=0;i<578;i++){
      const t=uniform()*5.24,amp=.037+.38*uniform()**3
      const key=283+1091*uniform()**2
      s.noise(t,.073,amp*1.39,key*2.17,1171,111,.0004,.031)
      s.tone(t+.002,.098,amp,key,key*.816,64,.001,.022)
    }
    return s.finish(.918,.198)
  },
  drops:()=>{
    const s=new Signal(.297)
    for(let i=0;i<15;i++){
      const t=uniform()*.122
      s.tone(t,.132,uniform()*.344,182+uniform()*1786,211+uniform()*1456,41,.003)
      s.noise(t,.163,.131,853,1887,16,.007)
    }
    return s.finish()
  },
  songbird:()=>{
    const s=new Signal(1.879)
    for(const [at,f,d,l] of [[0,1937,.216,549],[.234,2521,.173,-713],[.565,1831,.201,614],[.795,2124,.191,-437],[1.12,2361,.387,-769]]){
      for(let i=1;i<=3;i++)s.tone(at,d,i===1?.57:.097/i,f*i,(t,u)=>i*(l*u+103*sin(u*10)+35*sin(147*t)),1.77,.035,.094)
    }
    return s.finish()
  },
  crow:()=>{
    const s=new Signal(1.133)
    for(let i=1;i<=8;i++)s.tone(0,.66,.621/sqrt(i),551*i,(t,u)=>i*(66*sin(u*3.71)+42*sin(t*66)+white()*194-176*u),1.042,.054,.209)
    return s.noise(0,.634,.6,1240,921,1.4,.118,.216).finish()
  },
  murmur:()=>{
    const s=new Signal(6.93)
    // Overlapping, wordless vocal contours filtered by four vowel formants.
    const patterns=[[440,1794,2378],[722,1172,2383],[377,825,2585],[687,1425,2302]]
    for(let j=0;j<7;j++){
      const f0=91+uniform()*111
      let t=uniform()*.644
      for(let i=0;i<19;i++){
        const len=.102+uniform()*.31
        const f=patterns[floor(uniform()*4)]
        const pitch=f0*(1+white()*.14)
        const rise=white()*.143
        const strength=.19+.62*uniform()
        for(let k=1;k<21;k++){
          const hz=pitch*k
          const vowel=.134+.636*exp(-(((hz-f[0])/91)**2))+.32*exp(-(((hz-f[1])/121)**2))+.186*exp(-(((hz-f[2])/246)**2))
          s.tone(t,len,strength*vowel/sqrt(k),hz,(t,u)=>hz*(rise*u+.027*sin(t*25)),1.11,.049,.11)
        }
        s.noise(t,len,.034,1587,1317,2,.082,.067)
        t+=len+uniform()*.049+(i%6===4?.216:0)
      }
    }
    return s.finish(.794,.58)
  },
  cheer:()=>{
    const s=new Signal(4.46)
    for(let i=0;i<18;i++){
      const t=.39+uniform()*1.3
      const len=.697+uniform()*1.9
      const f=136+uniform()*161
      const step=uniform()*1.635
      for(let k=1;k<11;k++){
        const voice=f*k
        const amp=(.35+exp(-squareDistance(voice,672,177))+.4*exp(-squareDistance(voice,1133,148)))/sqrt(k)
        s.tone(t,len,amp,voice,(v,u)=>voice*(.46*sin(3.91*u+step*.5)+.061*sin(v*35)+white()*.037),.441,.137,.491)
      }
      s.noise(t,len,.27,1047,1061,.476,.212,.347)
    }
    for(let i=0;i<47;i++){
      const at=.8+uniform()*3.22
      s.noise(at,.083,.8,1058+uniform()*1593,1294,39,.003)
    }
    return s.finish(.76)
  },
  grunt:()=>{
    const s=new Signal(.646)
    for(let i=1;i<12;i++)s.tone(.0,.491,1/sqrt(i),138*i,(t,u)=>i*(41*sin(u*4.2)-72*u+white()*29),3.82,.04,.27)
    return s.noise(.0,.561,.646,652,756,2.6,.03,.28).finish()
  },
  pluck:()=>{
    // A sympathetic double course, slightly detuned, with transient fret noise.
    const s=new Signal(3.71)
    for(const off of [-.4,.5])for(let i=1;i<16;i++){
      const amp=.729*cos(.407*i+.25)**2/i**.87
      const f=(220+off)*i*(1+.000219*i*i)
      s.tone(off<0?0:.008,3.469,amp,f,t=>3.11*i*exp(-134*t),1.313+i*.72,.0016,.14)
    }
    return s.noise(0,.156,.071,2134,2181,36).noise(0,.271,.052,650,529,16).finish()
  },
  viol:()=>{
    const s=new Signal(6.1)
    for(let j=0;j<2;j++)for(let i=1;i<=19;i++){
      const amp=(.681+.27*cos(i*3.714))/pow(i,1.242)
      const f=(j===1?146.41:147.097)*i
      s.tone(0,6.,amp,f,t=>i*(.473*sin(t*29+j)+.273*sin(7*t+j)+.224*cos(2.79*t)),.119,.697,1.561)
    }
    return s.noise(0,5.95,.06,798,961,.342,.37,1.34).noise(0,5.97,.021,1512,1411,.22,.58,2.113).finish()
  },
  drum:()=>new Signal(1.336).tone(0,1.319,.983,71,t=>57*exp(-58*t),4.8).tone(0,.754,.074,169,-17,6)
    .noise(0,.551,.29,237,346,18).noise(.009,.411,.126,976,875,21).finish(),
  boards:()=>new Signal(.596).noise(0,.161,.242,602,657,12).noise(.027,.137,.177,1793,1976,24)
    .modes(.01,88,[[1,.613,14],[1.56,.32,23],[2.775,.257,24],[4.894,.171,23],[7.883,.084,34]])
    .tone(.069,.204,.052,557,(t,u)=>131*sin(u*2.6)+18*sin(t*187),5.2,.067,.115).finish(.883),
  sheath:()=>new Signal(.683).noise(.037,.39,.316,2986,2345,.917,.027,.091)
    .noise(.071,.37,.141,771,364,2.57,.05,.071).tone(.083,.449,.087,2746,361,3.472,.074,.17)
    .modes(.397,1287,clang,.133).finish(.776),
  crickets:()=>{
    const s=new Signal(9.38)
    // Each insect repeats its own group of pulses, drifting in and out of time.
    for(let i=0;i<7;i++){
      const frequency=3374+uniform()*1340
      for(let j=uniform();j<9.18;j+=.5+uniform()*.32){
        if(uniform()<.35)continue
        const gain=.13+uniform()**2*.388
        for(let k=0;k<3+(i%3);k++){
          const start=j+.027*k
          const f=frequency+31*white()
          s.tone(start,.022,gain,f,68,17,.005,.009)
          s.noise(start,.019,.099,frequency,127,24,.004,.009)
        }
      }
    }
    return s.finish(.49,.56)
  },
  owl:()=>{
    const s=new Signal(2.89)
    for(const [at,len,f,gain] of [[.0,.687,332,1],[1.138,.184,323,.56],[1.447,.932,296,.873]]){
      for(let i=1;i<5;i++)s.tone(at,len,gain/i**2.53,f*i,(t,u)=>i*(37*sin(u*3.67)+3*cos(t*54)-23*u),.961,.061,.132)
      s.noise(at,len,.071,f,175,1.1,.076,.173)
    }
    return s.finish(.834)
  },
  impulse:()=>{
    const s=new Signal(2.98)
    for(let i=0;i<39;i++){
      const at=.034+uniform()**2*.12
      s.noise(at,.017,.436*exp(-i*.096),441+uniform()*3422,1693,39,.0001,.006)
    }
    return s.noise(.054,2.86,.193,518,754,2.141,.07,.713).noise(.026,2.77,.153,2341,3188,3.54,.136,.468).finish()
  },
  ward:()=>{
    const s=new Signal(3.337)
    for(let k=1;k<=13;k++){
      const body=.712*exp(-.351*(k-1))*(k===2?1.817:k===3?1.169:1.)
      s.tone(.007*k,2.981-k*.019,body,73.416*k,
        (t,u)=>k*(-7.231*exp(-t*19.)+.367*sin(t*27.)+.263*sin(t*11.61)+36.71*smooth((t-1.264)/.164)-u**21*4.01),
        .087,.126+.019*k,.352+.007*k,p=>sin(p)+.035*white())
    }
    return s.noise(.053,2.694,.151,386,275,.3,.108,.219)
      .noise(0,.619,.054,1471,1377,1.944,.072,.274).finish()
  },
  roar:()=>beast(1.96,47.7,41),
  snarl:()=>beast(.647,66.4,26.41),
  wing:()=>new Signal(1.23)
    .noise(.068,.92,.621,133,127,.837,.247,.497)
    .noise(.021,.771,.28,493,249,1.14,.293,.333)
    .noise(.231,.397,.163,1641,963,3.1,.076,.139)
    .noise(.339,.821,.346,84,56,1.516,.117,.276)
    .tone(.246,.737,.736,96,-63,2.376,.094,.513).finish(),
  inhale:()=>new Signal(1.364)
    .noise(0,1.18,.457,131,177,.113,.566,.183,t=>1.+.26*sin(t*31))
    .noise(.087,1.063,.277,674,427,.139,.778,.153,t=>1.+.19*sin(t*33))
    .noise(.159,.947,.183,1688,814,.053,.824,.152)
    .tone(.047,1.074,.413,89,(t,u)=>101*u+4*sin(34*t),.096,.627,.143).finish(),
  torrent:()=>{
    const s=new Signal(2.17).noise(0,1.913,.814,112,106,.31,.084,.497)
      .noise(.041,1.641,.376,319,328,.19,.106,.341,t=>1.+.28*sin(46*t+.561*cos(t*37)))
      .noise(.019,1.797,.319,637,749,.453,.212,.274)
      .noise(.064,1.88,.154,2188,1879,.132,.178,.373)
    for(let k=0;k<49;k++)s.noise(.084+uniform()*1.67,.072,.26,1274+uniform()*2073,1482,35,.001,.026)
    return s.finish()
  },
  anvil:()=>new Signal(1.84).noise(.001,.082,.412,3481,2943,47,.0006)
    .noise(.014,.14,.271,623,371,21,.0011)
    .tone(.005,.33,.391,144,-56,17)
    .modes(.003,739,[[1,.469,3.9],[1.682,.294,2.78],[2.757,.147,4.78],
      [3.411,.25,4.4],[4.118,.14,8.9],[6.114,.085,16.03],[8.43,.103,21.13]])
    .modes(.006,748,[[1,.216,8.1],[1.682,.102,4.97],[3.431,.116,7.18]]).finish(),
  vault:side=>{
    const s=new Signal(4.731)
    // Image-source approximation of the nave. A listener in the aisle
    // hears the steps, the fluted side piers, the far wall and the vault.
    const half=court.thickness
    const room=[court.w-2*half,18.16,court.d-2*half]
    const origin=[room[0]*.5-.46,1.47,room[2]*.52]
    const ear=[origin[0]+(side?.094:-.094),1.624,origin[2]-.518]
    function echo(length,gain){
      const delay=length/343.2
      const start=ms(delay)
      const spread=2+round(.119*length)
      for(let i=0;i<spread;i++)s.a[start+i]+=gain*exp(-6*i/spread)
      s.noise(delay,.0081,.0472*gain,476+uniform()*3119,1688,101,.00026,.002)
    }
    for(let x=-3;x<=3;x++)for(let y=0;y<=3;y++)for(let z=-3;z<=3;z++){
      const k=abs(x)+abs(y)+abs(z)
      if(k<1||k>4)continue
      const length=Math.hypot(...[x,y,z].map((n,i)=>
        room[i]*n+(n%2?room[i]-origin[i]:origin[i])-ear[i]))
      echo(length,.973*pow(.915,k)*15.72/length)
    }
    for(const x of [5.22,-5.22])for(const j of [-1.5,-.5,.5,1.5]){
      const a=room[0]*.5+x,b=room[2]*.5+j*court.d/court.bays
      const reach=q=>Math.hypot(a-q[0],b-q[2])
      echo(reach(ear)+reach(origin),.461)
    }
    return s.noise(.054,4.376,.044,277,423,1.46,.116,.519)
      .noise(.057,4.411,.057,1288,1735,1.932,.081,.619)
      .noise(.061,2.633,.033,4325,3174,3.137,.042,.416).finish()
  },
  choir:()=>{
    // A held open vowel. Three pitches drift independently. Resonances stay
    // in the same bands as the tract opens and the lips round off the tone.
    const s=new Signal(5.518)
    for(let j=0;j<3;j++){
      const f=146.831*(1+.00437*white()),vib=31.+white()*3.17
      const phase=uniform()*TAU,shift=.061*j
      for(let i=1;i<24;i++){
        const h=f*i
        const band=(fr,span)=>exp(-squareDistance(h,fr,span))
        const amp=(.412+1.57*band(721,183)+.77*band(1184,171)+.347*band(2616,282))*pow(i,-1.056)
        if(amp<.008)continue
        s.tone(shift,5.322,amp,h,t=>h*(.00372*sin(t*vib+phase)+.00278*cos(t*5.803+phase)
            -.014*exp(-11*t)),.11,.31+uniform()*.15,1.63)
      }
    }
    return s.noise(.01,4.929,.048,718,516,.061,.616,1.537)
      .noise(.03,4.993,.014,2371,1029,.091,.41,1.829).finish(.768)
  },
  cascade:()=>{
    // A bed of splashing water and many resonating air bubbles. Small
    // bubbles have a higher pitch and die out sooner.
    const s=new Signal(6.35).noise(0,6.35,.066,226,241).noise(0,6.35,.079,687,698)
      .noise(0,6.35,.051,1789,1402).noise(0,6.35,.044,4471,3512)
    for(let i=0;i<1773;i++){
      const t=.007+uniform()*6.211,f=343+uniform()**1.8*3317
      const amp=.091+.281*uniform()**3,loss=66+f*.071
      s.tone(t,.122,amp,f,x=>f*.491*(1.-exp(-x*79)),loss,.00089,.011)
      s.noise(t,.081,amp*.94,f*1.622,f*.84,loss,.00049,.008)
      if(i%14===0)s.tone(t,.113,amp*.69,f*.748,x=>f*.907*x*19,loss*.713,.001,.022)
    }
    return s.finish(.922,.39)
  },
  crunch:()=>{
    // Sequential fractures under the heel and a quieter roll of packed ice.
    const s=new Signal(.431)
    s.noise(0,.239,.396,151,103,17,.006)
     .noise(0,.315,.371,391,316,12.11,.004)
     .noise(.011,.261,.153,2133,2714,11.4,.012)
     .noise(.091,.284,.123,1774,1468,7.28,.044,.095)
    for(let i=0;i<97;i++){
      const t=.011+.268*uniform()**1.7
      const f=619+uniform()**.8*4912
      const a=(.148+uniform()*.647)*(1.-2.18*t)
      s.noise(t,.052,a,f,f*.418,149,.0002,.019)
      if(i%5===0)s.tone(t,.064,a*.32,f*.81,-f*.386,122,.0013,.011)
    }
    return s.finish(.814)
  },
  drift:()=>{
    // Several columns of air whistling between the posts of Whitewatch.
    const s=new Signal(8.41)
    for(let j=0;j<3;j++){
      const offset=.111+uniform()*1.017,phase=uniform()*TAU
      const f=156+j*169+uniform()*31
      const swell=t=>.173+.73*smooth(-1.29+.5*cos(t*1.617+phase)+sin(t*2.171+phase)+sin(t*1.34))
      s.noise(0,8.41,.194,f,24+j*119,0,.133,.127,swell)
      s.noise(.02,8.347,.122,f*2.11,227,0,.122,.148,swell)
      s.noise(.034,8.371,.034,f*5.,887,0,.103,.136,swell)
      s.tone(offset,5.873,.073,f*1.09,t=>47.*sin(.913*t+phase)+16.*sin(2.41*t),.027,2.239,1.884)
    }
    return s.finish(.812,.48)
  },
  // Bowed metal swells into the impact. The higher partials lag a little
  // behind the fundamental so the warning opens like a breath.
  rime:()=>{
    const s=new Signal(1.486)
    const shift=t=>68.3*t*t+4.3*sin(13.1*t)
    for(let j=0;j<7;j++){
      const k=[1,1.482,2.012,2.84,4.329,5.618,8.813][j]
      s.tone(.059*j,1.466-.06*j,.34/k**.631,161*k,t=>k*shift(t),.26,.576,.081)
      s.noise(.06*j,1.418-.06*j,.131/k,371*k,71*k,.027,.69,.119)
    }
    return s.noise(.18,1.287,.32,829,1136,.1,.994,.116).noise(.097,1.374,.43,166,151,.01,.917,.101).finish()
  },
  fissure:()=>{
    // A brittle attack, a flexing sheet, then the smaller pieces ring out.
    const s=new Signal(2.61)
    s.noise(0,.072,1.11,1786,2447,37,.00028,.009)
     .noise(.008,.224,.83,451,329,9.67,.0021)
     .noise(0,1.16,.96,97,121,3.81,.009,.17)
     .tone(.011,.807,.836,62,t=>98*exp(-43*t)-16*t,4.43,.003)
     .noise(.127,2.247,.419,157,213,1.714,.13,.41)
     .tone(.046,.968,.419,98,t=>727*exp(-21*t),4.14,.001)
    for(let j=0;j<49;j++){
      const q=uniform()**2,t=.02+q*1.249,fr=731+2341*uniform()
      const gain=(.063+uniform()*.263)*(1.-q*.71)
      s.tone(t,.724,gain,fr,-fr*(.21+.728*uniform()),12+17*uniform(),.001)
      s.noise(t,.217,1.617*gain,fr,fr*.513,46,.00051)
    }
    return s.modes(.08,362,clang,.396).finish(.984)
  },
  // The rolling edge has its own spatial source and can pass the listener.
  splinters:()=>{
    const s=new Signal(3.21)
    s.noise(0,3.21,.186,208,174).noise(0,3.21,.111,1658,1337)
    for(let i=0;i<283;i++){
      const t=.013+uniform()*2.916,f=457+uniform()**1.311*4711
      const a=uniform()*.48+.13
      s.noise(t,.073,a,f*.93,f*.36,57,.0005,.016)
      s.tone(t,.272,a*.371,f,t=>f*exp(-163*t)*.091,27.1+69*uniform(),.00031,.017)
      if(i%3===0)s.noise(t+.017,.192,a*.731,2714+uniform()*2329,1574,17.21,.0011,.014)
    }
    return s.finish(.811,.28)
  },
  chains:()=>{
    const s=new Signal(4.271)
    // A paired drive chain with slightly unequal links, iron dogs on stone.
    const strain=t=>.58+.416*sin(23.1*t+.816*sin(4.776*t))
    s.noise(0,4.24,.358,78,93,0,.197,.321,strain)
     .noise(0,4.219,.24,431,619,0,.396,.329,strain)
     .tone(.116,3.891,.094,143,t=>6.1*sin(8.1*t)+16.81*sin(t*2.1),.014,.333,.521)
    for(let i=0;i<26;i++){
      const q=i/25,t=.121+3.76*(.811*q+.189*(1.-cos(PI*q))*.5)
      const accent=i%3===0
      const amp=(accent?.57:.36)+.071*white()
      s.modes(t,341+37*white(),clang,amp)
       .noise(t,.162,.39,184,137,23)
       .modes(t+.054,573+81*white(),clang,amp*.61)
    }
    return s.finish()
  },
  revenant:()=>{
    const s=new Signal(4.74)
    for(const f of [73.416,110,146.83,221.73]){
      const a=67/f
      s.tone(.117,4.423,.257*a,f,t=>.007*f*sin(t*3.21)+.081*f*exp(-2.18*t),.113,.829,1.586)
      s.noise(.083,4.41,.143*a,f*1.21,17,.22,.324,1.843)
    }
    return s.noise(0,3.291,.219,178,297,.33,.378,1.727)
      .noise(.094,2.773,.107,1266,816,.423,.709,.99)
      .modes(.287,586.2,clang,.344).finish()
  },
  rebec:()=>{
    const s=new Signal(.607)
    // A clipped down-bow, with a little rasp and slight pitch droop.
    for(let j=0;j<2;j++)for(let k=1;k<=23;k++){
      const base=(146.33+j*1.07)*k
      const strength=(.371+.34*exp(-squareDistance(base,847,117))+.278*exp(-squareDistance(base,2091,634)))/k**.973
      s.tone(.01*j,.583,strength,base,t=>k*(.571*sin(32*t+j)+3.68*exp(-87*t)-.873*t),3.92,.024,.224)
    }
    return s.noise(.0,.397,.038,831,614,4.41,.016)
      .noise(.0,.284,.047,2721,1487,18.).finish()
  },
  pipe:()=>{
    // Breath pressure drives pitch and harmonic balance through a single
    // phase accumulator. At the attack the jet is mostly turbulent noise.
    const s=new Signal(1.343)
    const pressure=t=>smooth((t-.011)/.124)*smooth((1.276-t)/.443)
    let phase=0,breath=0
    s.add(0,1.307,t=>{
      const a=pressure(t),v=smooth((t-.226)/.347)
      const vibrato=sin(30.413*t+.256*sin(11.763*t))
      breath=breath*.984+white()*.016
      const cents=-28*exp(-t*28)-8*(1.-a)+6.38*v*vibrato+breath*14
      phase+=TAU*440/Hz*2**(cents/1200)
      const tone=sin(phase)+(.126+.087*a)*sin(2*phase+.619)+.076*sin(3*phase)
        +.041*a*sin(4*phase-.334)+.012*sin(5*phase+.617)
      return tone*a*(.94+.057*v*vibrato+.034*sin(t*9.31)+.144*breath)
    })
    return s.noise(0,.157,.182,1847,1274,14,.013,.052)
      .noise(.021,1.258,.121,996,671,.42,.063,.451,pressure)
      .noise(.01,1.24,.047,3123,1941,.648,.063,.321,pressure)
      .noise(.0,1.257,.18,428,45,.27,.08,.367,pressure).finish()
  },
  huntingHorn:()=>{
    // Two slightly separated horn players reach the same partial on
    // different breaths. The higher components flare under pressure.
    const s=new Signal(3.196)
    for(let j=0;j<2;j++){
      const onset=.068*j
      const length=2.891-.13*j
      const pitch=j===0?146.93:146.489
      const tune=[1.,.643,.688,.393,.301,.246,.183,.141,.116,.087,.078,.061,.047,.037,.032,.019]
      let phase=0,lip=0
      s.add(onset,length,t=>{
        lip=.986*lip+.014*white()
        const w=smooth(t/.298)*smooth((length-t)/.754)
        const breath=w*(.743+.171*sin(t*3.3+j)+.29*smooth((t-.746)/.863)+.062*lip)
        const sag=(1.-w)*.007+.051*exp(-24*t)
        const drift=.00132*sin(t*28.7+j*3)+.0027*cos(5.622*t+j)+.009*lip
        phase+=TAU*pitch*(1.-sag+drift)/Hz
        let v=0
        for(let i=1;i<=tune.length;i++){
          const brightness=i<4?1:breath**(i*.318)
          v+=tune[i-1]*brightness*sin(phase*i+i*.181+sin(.762*i))
        }
        return v*breath*(j?.493:.69)
      })
    }
    return s.noise(.022,.28,.111,734,416,4.51,.022)
      .noise(.044,2.67,.032,1136,1273,.36,.24,.632).finish()
  },
  tabor:()=>new Signal(.801)
    .tone(0,.717,.947,159,t=>37*exp(-88*t),10.36,.003)
    .tone(.004,.693,.364,244,t=>16*exp(-42*t),11.111,.004)
    .noise(0,.09,.451,1237,1527,38,.001,.017)
    .noise(.013,.384,.348,3676,3487,12.71,.003,.063)
    .modes(.003,157,[[1.522,.328,11.31],[2.187,.296,13.59],[2.963,.156,17.71],[3.607,.091,19.38]]).finish()
}
export const bank=Object.keys(makers)
export function synthesize(name,variation=0){
  seed=1416+(bank.indexOf(name)+1)*63491+variation*383
  return makers[name](variation)
}
