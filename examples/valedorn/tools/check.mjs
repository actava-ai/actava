/** Local GPU audit runner. Writes only to the game's ignored screenshot directory. */
import {pathToFileURL} from 'node:url'
import { chromium } from 'playwright'
import {duelControls} from './osric.mjs'
import {record} from './hear.mjs'
import { mkdir } from 'node:fs/promises'
const which=process.argv.slice(2)
const ctrl=Object.fromEntries(which.filter(s=>s.includes('=')).map(s=>s.split('=')))
const names=which.filter(s=>!s.includes('='))
if(!names.length)names.push('opening')
const presets={
  royalArms:[-.94,16.194,42.181,0,16.472,38.691,37],
  badge:[80.587,14.74,-12.494,76.45,14.31,-11,39],
  snowSeal:[-11.2,13.73,-106.49,-12,14.261,-101.284,35],
  wheatSeal:[-81.491,13.208,-22.296,-76.532,14.374,-21,32],
  plinth:[2.79,9.251,54.341,4.578,9.26,51.373,46],
  lowTurret:[5.229,9.238,40.944,6.502,8.919,37.7,51],
  ivyTurret:[12.729,10.217,40.,13.866,9.775,36.43,58],
  curtainGreen:[16.751,10.374,38.448,15.973,8.793,35.238,53],
  arrowLoop:[16.384,17.146,42.33,13.324,18.191,36.102,38],
  northWall:[-21.167,9.74,-112.411,-25.41,12.865,-98.881,49],
  southWall:[24.172,6.44,49.72,19.249,11.432,34.139,53],
  floret:[2.823,10.151,53.648,4.523,9.426,51.328,43],
  flanking:[16.467,8.463,59.127,2.253,10.737,40.487,58],
  valebow:[-3.1,9.27,50.71,0,13.91,35.2,58],
  bartizan:[4.03,11.23,65.04,0,17.1,35,54],
  lintel:[0,9.12,43.51,0,15.06,36,68],
  keystone:[-1.21,17.11,47.17,0,17.71,37,43],
  thorns:[-2.01,9.43,38.06,1.31,12.63,32.61,74],
  ward:[.24,8.64,36.67,-3.76,9.82,34.36,57],
  beneath:[1.01,8.91,31.96,.3,12.24,38.1,74],
  rearGate:[.68,8.673,23.122,0,11.97,33.53,59],
  riverFall:[-21.539,4.264,52.31,-5.97,9.321,34,63],
  bridgeMan:[3.46,9.212,63.,4.64,8.95,55.,68],
  march:[1.53,9.27,86.67,-.68,14.95,43.623,39],
  gateEast:[88.6,10.686,-8.22,72.21,12.226,-11.7,54],
  portico:[78.7,9.,-10.691,71.291,11.338,-11.3,69],
  forgeLane:[-13.17,-9.01,1.657,1.879,.104],
  garrison:[69.367,-28.94,1.797,.104,.177],
  eastern:[68.619,-61.52,1.751,2.953,.072],
  croft:[-78.04,134.695,1.574,-.73,.102],
  orchardBack:[-77.21,121.045,1.651,-2.897,.148],
  flute:[-113.83,-43.91,1.628,.586,.163],
  westFarm:[-132.12,-33.822,1.674,-.701,.163],
  backLane:[1.323,-87.45,1.685,-1.489,.073],
  rampart:[29.11,-87.93,1.84,1.39,.133],
  chapelside:[-14.83,-34.2,1.749,.109,.114],
  ascent:[1,-28.31,1.849,.031,.435],
  highpath:[1,-70,1.763,-.09,.221],
  causeway:[1.47,-53.18,1.623,.043,.539],
  ledge:[-.763,-68.16,1.589,2.83,-.279],
  crossbow:[-12.21,-51.62,1.71,-.819,.361],
  cutwater:[-11.32,-67.75,1.761,-1.893,.355],
  outer:[9.31,-26.35,1.696,-1.359,.249],
  marketSteps:[3.773,-24.817,1.69,-.072,.243],
  highgate:[.067,-80.112,1.732,-1.452,.089],
  terrace:[12.424,-80.841,1.693,-2.63,.241],
  southwalk:[14.108,-61.2,1.749,-3.028,.135],
  royal:[31.88,-39.3,1.58,0,.327],
  throne:[31.95,-46.21,1.697,0,.175],
  court:[15.59,-44.33,1.745,-1.46,.166],
  prospect:[15,-37.74,2.196,2.726,-.196],
  southstreet:[49.11,-26.209,1.78,1.354,.14],
  bailey:[54.072,-44.01,1.724,1.471,.241],
  arrivalHall:[32.063,-76.754,1.766,3.133,.216],
  hallGate:[32,-70.96,1.745,Math.PI,.12],
  aisle:[32.015,-65.767,1.693,Math.PI,.241],
  sideAisle:[37.993,-61.689,1.807,2.539,.218],
  roseWindow:[32.,-55.817,4.218,.007,.711],
  glassPanel:[28.661,-55.796,5.717,-1.616,.352],
  vault:[32,-60.21,2.51,2.95,1.19],
  hart:[34.07,-57.378,1.724,-2.511,.218],
  chair:[32.02,-51.512,2.202,3.126,.139],
  inlay:[27.882,-62.106,.792,-2.769,-.031],
  dais:[32.32,-55.31,1.761,3.092,.141],
  regent:[31.55,-53.681,1.693,3.011,.026],
  elowen:[32.08,-51.647,1.113,3.179,.03],
  coronet:[31.754,-50.17,1.505,3.487,-.074],
  tippet:[32.252,-50.041,1.336,2.79,.081],
  attendant:[30.34,-56.265,1.476,2.961,.196],
  royalSide:[31.195,-50.717,1.057,3.79,.196],
  silk:[32.067,-50.536,.928,3.072,-.145],
  brow:[32.055,-50.004,1.498,3.026,-.041],
  pearls:[32.227,-50.648,1.451,2.946,-.104],
  skirt:[31.892,-51.724,.921,3.217,-.071],
  folds:[31.293,-50.341,1.147,3.973,-.179],
  gallery:[26.046,-51.748,2.735,-.77,.168],
  returnHall:[32,-52.02,1.782,-.07,.202],
  grandHall:[32,-64.221,4.57,3.141,.051],
  highGarth:[24.41,-77.03,1.77,-2.64,.287],
  courtStar:[32.32,-77.13,7.31,3.054,-1.126],
  highHart:[29.12,-73.244,1.431,2.372,.321],
  leafwork:[20.526,-71.673,1.376,-2.762,-.398],
  cypress:[19.515,-73.536,1.613,-2.066,.139],
  lampcourt:[32.51,-78.34,2.521,-3.09,.125],
  atelier:[32.49,-39.416,2.072,.076,.216],
  rosebench:[28.84,-40.13,1.413,.647,.074],
  arbour:[42.011,-39.201,1.91,1.468,-.087],
  sunbed:[37.289,-39.093,1.217,-2.713,-.267],
  hedge:[21.473,-79.061,1.387,-.29,.083],
  fountain:[32,-74.071,1.539,0,.062],
  fill:[34.517,-78.811,1.773,.907,-.152],
  edgeJets:[32.29,-78.637,1.28,.184,-.229],
  fontHorse:[36.353,-79.218,2.971,1.247,-.191],
  yardWide:[32.,-82.873,7.33,3.141,-.21],
  upperYard:[39.881,-80.754,1.754,2.716,.073],
  overpass:[-8.612,-77.836,1.576,-1.899,.271],
  rise:[-12.73,-88.822,2.014,-2.461,.233],
  courtWall:[68.642,-23.247,2.171,.759,.248],
  fieldHorn:[30.46,-124.63,1.979,-.282,-.141],
  hornDetail:[33.63,-126.92,1.991,.913,-.218],
  cartFire:[44.31,-127.34,1.602,-.591,-.131],
  cinder:[28.2,-118,3.12,-.277,-.107],
  ram:[141.35,165.74,1.077,-.791,-.096],
  stag:[92.85,-176.52,1.513,-.655,-.089],
  hen:[-80.,136.24,.366,-.23,-.036],
  sheep:[142,155,1.336,-2.85,-.13],
  deer:[100,-164,1.76,0,.05],
  hens:[-83,142,.725,.02,-.089],
  overlook:[0,164,2.4,0,-.073],
  arrival:[-1,121,2.5,-.04,-.04],
  horizon:[-.07,164.6,2.351,0,.081],
  sky:[-38,167,77,.36,.28],
  altSky:[1,118,69,-.38,.13],
  eastSky:[1,118,25,-1.5,.16],
  gate:[0,58,2.42,0,.172],
  eastgate:[79,-10.77,2.149,-1.542,-.058],
  northgate:[-12,-97,2.124,-.05,.057],
  cairnpass:[-114,190,2.152,3.11,.05],
  westcut:[-214,-93,2.3,1.49,.052],
  spillway:[-324,13,2.36,3.132,.021],
  bellShot:[-5.08,5.128,3.168,.571,-.067],
  span:[-28,66,9,-1.153,-.135],
  roof:[-42,114,50,-.37,-.28],
  captain:[-3.441,7.59,1.297,.478,-.113],
  portrait:[-3.952,6.379,1.682,.499,-.099],
  mara:[6.652,6.721,1.762,-1.623,-.135],
  brewer:[2.344,5.143,1.8,-1.799,-.054],
  trades:[-3.551,7.901,1.655,.688,.09],
  counter:[4.21,2,1.441,-1.285,-.045],
  pool:[-3.745,10.253,.598,.181,.102],
  glint:[-12.231,15.821,.817,-.401,.038],
  mists:[11.04,1.683,.894,1.376,.086],
  lute:[-1.58,-19.43,1.486,-.726,-.105],
  hall:[-2.494,-15.739,1.338,.215,-.019],
  guests:[-3.93,-17.735,1.249,1.725,-.121],
  keeper:[-1.823,-21.53,1.652,.198,-.053],
  tavern:[-2.27,-8.21,1.932,0,.283],
  threshold:[-2.39,-13.441,1.721,0,-.041],
  alehouse:[-4.003,-15.74,1.558,-.44,-.057],
  hearth:[-4.238,-18.159,1.541,-1.287,-.062],
  hearthClose:[-.791,-18.64,1.163,-1.24,.086],
  casks:[-1.041,-19.07,1.624,.277,.061],
  ale:[-2.343,-20.483,1.536,.078,-.081],
  doors:[-.91,-20.95,1.536,2.83,-.074],
  market:[-4,17,2.15,.27,.02],
  cross:[9,-10,2.13,2.4,.015],
  square:[-19,-9,2,-2.55,-.04],
  towers:[-17,3,2,-.66,.33],
  citadel:[14,-79,2.26,-2.65,.16],
  chapel:[-38,-32,2,.53,.27],
  river:[56,81,4,.87,.015],
  south:[4,42,1.7,3.12,-.04],
  fields:[45,116,2,-1.27,.157],
  mill:[53,102,2,-1.956,.334],
  barley:[101,118,1.68,1.093,.178],
  farm:[-85,119,1.91,-2.89,.044],
  fold:[-110,-34,2,1.116,.241],
  rest:[138,151,1.552,-1.349,.106],
  altar:[163.307,-50.544,1.905,.044,.05],
  crevice:[169.35,-40.456,2.041,.604,.18],
  camp:[254,-27,1.831,-.116,.061],
  ruin:[157,-24,2.33,-.21,.13],
  forest:[114,-167,2.39,-.95,.11],
  fir:[3.624,154.939,1.881,-1.627,.491],
  cones:[6.01,156.13,2.23,-1.431,.374],
  beech:[-1.83,151.38,1.702,2.24,.471],
  roots:[-5.28,154.37,1.098,2.272,-.271],
  oak:[96.,-190.61,1.604,-1.287,.294],
  orchard:[-15.64,129.21,2.239,-.87,.243],
  canopy:[-6.87,151.6,2.491,3.083,.817],
  oldWood:[113.47,-175.53,1.391,-1.412,.421],
  fringe:[116.4,-170.61,2.146,-.981,.04],
  grove:[116.3,-178.31,1.526,-1.972,-.16],
  woodland:[107.21,-181.43,2.14,-.428,.007],
  loam:[117.12,-173.29,.733,-.609,-.398],
  caps:[117.543,-173.509,.34,-.172,-.287],
  mushrooms:[116.87,-173.06,.977,-.66,-.484],
  caps2:[122.71,-174.74,.312,-.172,-.287],
  deadfall:[117.34,-177.34,.44,.464,-.398],
  thicket:[117.24,-171.18,1.04,-.049,-.18],
  leafFall:[-5.32,155.5,.861,2.362,-.377],
  verge:[3.03,162.36,.428,.183,-.227],
  sedge:[161.,16.11,.91,2.73,-.23],
  hollow:[103.17,-175.23,.941,-.719,-.182],
  clover:[64.,110.53,1.08,-2.152,-.24],
  floor:[7.71,151.,1.53,-1.673,-.47],
  lakeside:[-279,61,2.44,-1.096,.03],
  ferry:[-201.127,116.4,1.95,.256,-.203],
  pier:[43,71.17,1.713,-.043,-.108],
  barge:[29,67,4.345,-1.114,.042],
  tower:[-28,357,1.794,2.207,.279],
  stonesEast:[-19.22,-223.12,1.706,.981,.036],
  winterland:[-15.805,-198.38,5.032,.071,.19],
  crag:[-30.24,-286.28,5.94,-.239,.218],
  rimeFromWest:[-17.15,-345.73,2.786,-.419,.182],
  stair:[-9.716,-350.432,3.716,.157,.414],
  stairMid:[-11.06,-360.737,3.282,.434,.109],
  abyss:[-18.67,-365.543,2.151,.021,.724],
  slope:[5.114,-326.963,24.79,.391,.138],
  rimeFromEast:[5.89,-348.,13.713,.687,.515],
  overRime:[-59,-333.,62.,-.774,-.357],
  underSpan:[-17.524,-381.,12.313,.017,1.089],
  hairpin:[-95.54,-369.453,3.294,.139,.078],
  stairTop:[-86.,-384.93,3.413,-1.44,.211],
  stairWall:[-33.,-367.,3.819,2.102,.132],
  northRoad:[-35.18,-310.,3.12,-.291,.293],
  climb:[-11.51,-347.85,2.206,-.083,.167],
  rim:[-16.23,-364.32,2.118,1.462,.287],
  scar:[-61.22,-359.572,2.082,1.69,.367],
  spur:[-87.13,-357.61,2.031,.803,.217],
  shoulder:[-95.438,-381.009,2.131,-1.287,.194],
  height:[-75.121,-388.164,2.14,-1.635,.258],
  highspan:[-43.811,-387.43,1.835,-1.464,.143],
  westspan:[-35.787,-390,2.146,-1.572,.142],
  airspan:[-19.944,-390,2.714,-1.539,.107],
  fall:[-20.1,-370.511,13.58,-.192,.453],
  gorge:[-21.126,-404.356,26.347,-3.126,.876],
  whiteRoad:[3.01,-389.174,1.87,-.813,.217],
  watch:[17.012,-387.337,1.974,0,.097],
  watchOut:[20.01,-385.271,2.428,3.114,-.177],
  firstKing:[14.393,-397.13,1.778,-.277,.197],
  memorial:[6.331,-410.437,1.81,1.127,-.172],
  lost:[4.0,-411.766,.96,1.431,-.184],
  hushed:[4.912,-407.147,1.611,.439,-.133],
  easternPine:[28.63,-412.21,1.379,-.662,.231],
  nightIce:[7.33,-403.842,1.918,-.914,.134],
  compass:[17.,-405.991,27.42,0,-1.558],
  inStone:[17.11,-404.891,2.62,-.193,-1.069],
  runes:[19.127,-396.013,1.071,.013,-.647],
  blackbird:[16.13,-397.89,2.217,.309,-.617],
  aisleIce:[15.681,-394.292,1.02,-.117,.057],
  iceLow:[17.714,-411.622,1.5,2.78,-.238],
  frostSun:[27.233,-403.,1.847,1.956,.019],
  osric:[17.294,-410.681,1.929,3.104,.239],
  beyond:[-4.81,-425.17,36.77,-2.062,-.673],
  snowGate:[-14.44,-389.851,2.731,-1.544,.337],
  northKeep:[16.973,-401.,1.874,-.008,.49],
  frameDoor:[15.941,-417.659,1.739,-.073,.215],
  whiteCrown:[7.175,-402.142,1.852,-.226,.419],
  northQuad:[18.024,-391.287,5.671,-.014,.196],
  rimeEntry:[-1.571,-390.724,1.893,-1.029,.134],
  ravens:[12.497,-413.489,1.883,.076,.367],
  roc:[10.811,-415.693,2.481,-.307,.244],
  watchBanner:[5.937,-393.516,1.663,2.927,.293],
  rampart:[13.136,-393.631,1.814,-2.619,-.044],
  pinnacle:[17.49,-432.413,1.718,0,-.083],
  farhold:[-48.14,-366.56,43.146,-1.018,.162],
  parade:[36.723,-380.106,36.2,.636,-.37],
  throneRoad:[-5.83,-390.,1.931,-1.456,.063],
  summit:[-7,-344,1.834,-.934,.483],
  relics:[-19,-218,2.192,.696,.119],
  shrine:[101,-188,2.026,-.725,.498],
  drowned:[-186,-79,2.569,1.33,.135],
  arches:[-220,15,22,.017,.014],
  pass:[335,123,1.747,-.945,.161],
  highlands:[-16,-245,2,3.0,-.02],
  road:[-2,152,1.9,-.27,-.26],
  survey:[0,9,242,0,-1.49],
  entry:[0,31,2,0,.02]
}
const out='output/playwright'+(ctrl.dir?'/'+ctrl.dir:'')
await mkdir(out,{recursive:true})
const w=Number(ctrl.width||1440),h=Number(ctrl.height||Math.round(w*9/16))
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--no-first-run','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding',...(ctrl.unlocked?['--disable-frame-rate-limit','--disable-gpu-vsync']:[])]})
let bad=false
try{
  const page=await browser.newPage({viewport:{width:w,height:h}})
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,1100))})
  page.on('pageerror',e=>{console.error(e.message);bad=true})
  page.on('requestfailed',r=>console.log(r.url(),r.failure()?.errorText))
  if(ctrl.portable)await page.context().setOffline(true)
  const url=ctrl.portable?pathToFileURL('output/Valedorn.html').href:'http://127.0.0.1:'+(ctrl.port||5178)+'/'
  await page.goto(url+'?audit=1&'+(ctrl.query||''),{timeout:60000})
  await page.waitForFunction(()=>window.failure||window.vale?.engine.tick>5,null,{timeout:20000})
  if(await page.evaluate(()=>!!window.failure))throw new Error('Game failed to boot.')
  const adapter=await page.evaluate(({benchmark,quality})=>{
    const {engine,hud}=vale
    engine.timer.enabled=benchmark
    if(quality){
      hud.menu.settings.graphics=quality
      hud.menu.apply()
    }
    const a=engine.adapter.info||{}
    return {vendor:a.vendor,architecture:a.architecture,description:a.description,queries:engine.timer.available}
  },{benchmark:!!ctrl.bench,quality:ctrl.quality})
  if(ctrl.bench)console.log('adapter',adapter)
  const waitFrames=async count=>page.evaluate(async count=>{
    await new Promise(done=>{const tick=()=>--count<=0?done():requestAnimationFrame(tick);requestAnimationFrame(tick)})
  },count)
  const studies={
    horse:[.24,1.48,3.88,0,1.1,.0,40],
    horseFace:[1.61,1.91,1.17,1.09,1.79,.32,39],
    horseSide:[-1.28,1.26,-3.48,0,1.04,.0,40],
    back:[.088,1.43,2.56,0,1.033,0,48],
    front:[1.3,1.27,-2.24,0,1.05,0,49],
    mask:[.524,1.748,-.835,0,1.578,0,54],
    visor:[.197,1.727,-.736,0,1.741,-.036,36],
    cuirass:[-.331,1.308,-.987,0,1.242,-.1,39],
    crest:[.614,1.875,.519,0,1.818,.187,48],
    cloak:[-.623,1.46,1.53,0,1.124,0,50],
    boot:[-.99,.43,.48,0,.47,0,54],
    profile:[2.87,1.47,.43,0,1.04,0,46]
  }
  for(const name of names){
    const chase=/^(walk|trot|stride|ride|loom)At_/.test(name)
    if(name.startsWith('clock_')){
      await page.evaluate(v=>{const g=vale.game;g.manualHour=true;g.minutes=v;g.atmosphere(4)},Number(name.split('_')[1]))
    }else if(chase){
      const [action,x,z,yaw,offset=0]=name.split('_')
      await page.keyboard.up('w')
      await page.evaluate(({action,x,z,yaw,offset})=>{
        const v=vale,g=v.game,p=g.player,h=g.horse
        const t=Number(yaw)*Math.PI/180
        const riding=action==='trotAt'||action==='rideAt'
        g.paused=false
        v.warp(Number(x),Number(z),t,false)
        if(riding){
          p.mounted=true
          Object.assign(h,{x:p.x,z:p.z,y:p.y,yaw:t,first:true,pace:0,moving:0,vx:0,vz:0})
        }else if(Math.hypot(h.x-p.x,h.z-p.z)<12){
          Object.assign(h,{x:2.25,z:157.2,y:v.land.floor(2.25,157.2),first:true,pace:0,moving:0,vx:0,vz:0})
        }
        v.follow.pitch=v.follow.currentPitch=.137+Number(offset)*.01
        v.follow.lookTime=0
        v.returnToPlay()
      },{action,x,z,yaw,offset})
      await waitFrames(2)
      if(Number(offset))await page.evaluate(o=>{vale.follow.pitch+=Number(o)*.01},offset)
      if(['rideAt','strideAt'].includes(action))await page.keyboard.down('Shift')
      if(action!=='loomAt')await page.keyboard.down('w')
    }else if(name.startsWith('herb-')||name.startsWith('gather-')||name.startsWith('sprig-')){
      await page.evaluate(name=>{
        const [action,index,pose]=name.split('-')
        const g=vale.game,{x,y,z,slot}=g.world.redwort[Number(index)]
        g.paused=false
        g.picked.delete(slot)
        if(action==='herb'){
          vale.look(x+.44,y+.863,z+1.479,x,y+.481,z,49)
        }else{
          vale.warp(x,z+.859,0,false)
          if(action==='gather'){
            if(pose){
              if(g.context()?.id!=='gather')throw Error('Unreachable plant '+slot)
              g.interact()
              g.player.yaw=g.player.reach.yaw
              g.player.reach.t=Number(pose)/100.
            }
            vale.look(x-2.23,y+1.17,z-.376,x,y+.77,z+.521,47)
            g.paused=true
          }else vale.returnToPlay()
        }
      },name)
    }else if(name==='pluck'){
      await page.keyboard.press('e')
      console.log('Picked',await page.evaluate(()=>[...vale.game.picked]))
    }else if(name==='bolt'){
      console.log('Lightning',await page.evaluate(()=>{
        const v=vale,g=v.game
        v.warp(-.6,160,0,false)
        g.changeWeather('Storm')
        g.storm=.999;g.rain=1;g.wet=1;g.thunderAt=0;g.yaw=-.07
        g.atmosphere(.01)
        const {target,echo,path}=g.bolt
        v.look(2.7,v.land.floor(2.7,125)+11.84,125,target.x+53,target.y+57,target.z,57)
        g.paused=true
        return {echo,path,at:target.toArray()}
      }))
    }else if(name==='acoustics'){
      await page.keyboard.press('z')
      await page.waitForFunction(()=>vale.audio.ready&&vale.audio.context?.state==='running',null,{timeout:10000})
      const result=await page.evaluate(async()=>{
        const v=vale,a=v.audio,g=v.game
        g.paused=false
        g.changeWeather('Rain');g.rain=.719
        const readings=[]
        for(const z of [46,31,19]){
          v.warp(0,z,0,false)
          await new Promise(done=>setTimeout(done,1152))
          const {rain,roof}=a.beds
          readings.push({z,cover:a.cover,cutoff:rain.filter.frequency.value,drums:roof.gain.gain.value,send:a.returns.gain.value,ambient:rain.gain.gain.value})
        }
        return readings
      })
      console.log('Acoustics',result)
      const [before,gate,after]=result
      if(gate.cover<.8||before.cover>.3||after.cover>.3||gate.cutoff>3000||after.cutoff<14000||gate.drums<.067||gate.send<before.send||after.ambient<=gate.ambient)bad=true
    }else if(name==='audio'){
      await page.keyboard.press('j')
      await page.waitForFunction(()=>vale.audio.ready&&vale.audio.context?.state==='running',null,{timeout:10000})
      const log=await page.evaluate(async()=>{
        const a=vale.audio
        const measure=async()=>{
          const buf=new Float32Array(1024)
          let peak=0,rms=0
          for(let i=0;i<31;i++){
            a.meter.getFloatTimeDomainData(buf)
            peak=Math.max(peak,...buf.map(Math.abs))
            rms+=Math.sqrt(buf.reduce((sum,v)=>sum+v*v,0)/buf.length)
            await new Promise(requestAnimationFrame)
          }
          return {peak,rms:rms/31}
        }
        const quiet=await measure()
        a.handle({type:'bell',x:vale.game.player.x-2.794,y:vale.game.player.y,z:vale.game.player.z-2})
        const bell=await measure()
        a.configure({...a.settings,muted:true})
        await new Promise(done=>setTimeout(done,333))
        const muted=await measure()
        a.configure({...a.settings,muted:false})
        const probe=async angle=>{
          const ctx=a.context,mono=ctx.createBufferSource()
          mono.buffer=a.buffers.get('viol')
          const ear=a.panner({x:vale.game.player.x+5,y:vale.game.player.y+1.57,z:vale.game.player.z},7,true)
          mono.connect(ear);mono.start()
          const splitter=ctx.createChannelSplitter(2)
          ear.connect(splitter)
          const ears=[0,1].map(i=>{const meter=ctx.createAnalyser();meter.fftSize=2048;splitter.connect(meter,i);return meter})
          vale.see(vale.game.player.x,vale.game.player.z,2.13,angle,0)
          await new Promise(done=>setTimeout(done,770))
          const strength=ears.map(meter=>{
            const data=new Float32Array(meter.fftSize)
            meter.getFloatTimeDomainData(data)
            meter.disconnect()
            return Math.sqrt(data.reduce((sum,n)=>sum+n*n,0)/data.length)
          })
          ear.disconnect(splitter);splitter.disconnect();mono.stop()
          return strength
        }
        a.windBus.gain.value=0;a.scoreBus.gain.value=0
        const east=await probe(0),west=await probe(Math.PI)
        vale.returnToPlay()
        a.configure(a.settings)
        return {east,west,buffers:a.buffers.size,sounds:a.sounds,quiet,bell,muted,ear:[a.context.listener.positionX.value,a.context.listener.positionZ.value],sources:Object.keys(a.beds)}
      })
      console.log('Audio graph',log)
      if(log.east[0]>=log.east[1]||log.west[0]<=log.west[1])bad=true
      if(log.quiet.rms<1e-5||log.bell.rms<.01||log.muted.peak>.001)bad=true
    }else if(['pause','help','pack','journal','map','settings','close','pin','talk','accept','play','menu','coin','cycle','rain','storm','dusk','moon','noon','fair','hud','parry','dodge','lock'].includes(name)){
      if(name==='settings')await page.getByRole('navigation').getByText('Settings').click()
      else if(name==='pin')await page.locator('#chart').click({position:{x:w*.579,y:h*.29}})
      else if(name==='talk'){
        await page.evaluate(()=>vale.warp(-3.41,7.2,.38,false))
        await waitFrames(11)
        await page.keyboard.press('e')
      }else{
        const code={pause:'k',menu:'k',help:'/',pack:'i',journal:'Tab',map:'m',close:'Escape',accept:'e',play:'Escape',coin:'r',cycle:'t',rain:'t',storm:'t',dusk:'g',moon:'g',noon:'g',fair:'t',hud:'p',dodge:'Space',lock:'v'}
        await page.keyboard.press(code[name])
      }
    }else if(/^smith-/.test(name)){
      await page.evaluate(name=>{
        const [,view,time]=name.split('-')
        const shots={
          east:[-17.851,8.498,-5.203,-19.084,8.346,-5.87,42],
          front:[-19.874,8.578,-4.83,-19.041,8.42,-5.977,51],
          west:[-20.71,8.481,-5.704,-19.08,8.238,-5.841,47],
          side:[-21.601,8.681,-6.962,-19.27,8.491,-4.995,56],
          head:[-19.646,8.221,-5.041,-19.111,8.129,-5.622,33],
          night:[-21.412,8.63,-5.43,-19.133,8.393,-5.473,51]
        }
        const g=vale.game
        if(time!==undefined){
          g.time=Number(time)/1000;g.idle=0;g.paused=true
          if(view==='night')g.changeHour('Moonrise',true)
          g.atmosphere(.49)
          if(Number(time)===855)g.emit('smith',{x:-19.177,y:8.066,z:-5.578},{blow:0})
        }
        vale.look(...shots[view])
      },name)
    }else if(/^(visit|buy|customer|cloak|dye)-/.test(name)){
      const [mode,k]=name.split('-')
      if(mode==='dye'){
        await page.locator('[data-go="cloth-'+k+'"]').click()
      }else if(mode==='cloak'){
        await page.evaluate(i=>{
          const g=vale.game
          g.player.dye=i
          g.tailored=true
        },Number(k))
      }else{
        await page.evaluate(i=>{
          const g=vale.game
          if(g.dialog)g.choose(false)
          vale.returnToPlay()
          const {x,z,yaw:a}=vale.world.stalls[i]
          const range=2.577
          vale.warp(x-range*Math.sin(a),z-range*Math.cos(a),a+Math.PI,false)
          if(g.player.hp===g.player.maxHp)g.player.hp-=21
        },Number(k))
        await waitFrames(17)
        if(mode!=='customer')await page.keyboard.press('e')
        if(mode==='buy'){
          await waitFrames(23)
          await page.keyboard.press('e')
        }
      }
    }else if(name==='whiteKing'||name==='winterDuel'){
      await page.keyboard.press('z')
      await page.waitForFunction(()=>vale.audio.ready&&vale.audio.context?.state==='running')
      await page.addScriptTag({content:'window.duelInput='+duelControls.toString()})
      await page.evaluate(winter=>{
        const v=vale,g=v.game,p=g.player
        v.returnToPlay()
        g.vision=g.dialog=g.transfer=null;g.paused=false;g.inCombat=false
        g.step=4;g.hunt=3;g.drake.dead=true;g.drake.deadTime=180;g.oath=3
        Object.assign(p,{maxHp:120,hp:120,dead:false,shield:0,sheath:0,stowed:false,stamina:100})
        if(winter){g.changeWeather('Storm');g.rain=1;g.storm=1;g.wet=1}
        const b=v.world.beacons[2]
        v.warp(b.x-1.84,b.z+1.91,-.834,false)
        const a=v.audio
        if(!a.base)a.base=a.voice.bind(a)
        v.cues=[];a.voice=(name,...args)=>{v.cues.push(name);return a.base(name,...args)}
      },name==='winterDuel')
      await waitFrames(54)
      const stop=await record(page)
      await page.keyboard.press('e')
      const result=await page.evaluate(async()=>{
        const {game:g,engine:e,input}=vale
        const p=g.player,m=g.king
        const held=new Set(),seen=new Set(),timing=[]
        const hit=(code,v)=>{
          if(v===held.has(code))return
          if(v)held.add(code);else held.delete(code)
          input.canvas.dispatchEvent(new KeyboardEvent(v?'keydown':'keyup',{code,cancelable:true,bubbles:true}))
        }
        let prev=0,start=g.time,state='',frameCount=0
        const trace=[]
        while((g.oath<5||g.vision)&&!p.dead&&g.time-start<47){
          const t=await new Promise(requestAnimationFrame)
          if(prev)timing.push(t-prev)
          prev=t
          frameCount++
          const phase=m.state+(m.wave?' wave':'')
          if(state!==phase){trace.push([+(g.time-start).toFixed(2),phase,Math.round(p.hp),m.hp]);state=phase}
          if(m.wave&&m.wave.radius>1.3&&g.env.effects.frost.count>1)seen.add('shards')
          const {keys,tap}=window.duelInput(g)
          for(const code of held)if(!keys.includes(code))hit(code,false)
          for(const code of keys)hit(code,true)
          for(const code of tap){hit(code,true);hit(code,false)}
        }
        for(const code of held)hit(code,false)
        const cues=[...new Set(vale.cues)]
        const avg=timing.reduce((a,b)=>a+b,0)/timing.length
        return {hp:p.hp,frameCount,trace,ice:seen.size,stage:g.oath,open:g.world.northGate.lift,avg,p95:timing.sort((a,b)=>a-b)[Math.floor(timing.length*.95)],fps:1000/avg,active:vale.audio.playing.size,cues,errors:e.errorCount}
      })
      await waitFrames(52)
      const audio=await stop(out+'/'+name+'.wav')
      console.log('Duel',JSON.stringify({result,audio}))
      if(result.stage!==5||!result.ice||result.open<8.8||result.errors)throw Error('Duel incomplete')
    }else if(name.startsWith('duel-')){
      await page.evaluate(name=>{
        const [,mode,cs,shot,shift]=name.split('-')
        const v=vale,g=v.game,m=g.king,p=g.player
        g.vision=g.dialog=g.transfer=null;g.paused=false;g.hitStop=0
        g.step=4;g.hunt=3;g.drake.dead=true;g.drake.deadTime=180
        g.oath=3;g.inCombat=false
        Object.assign(m,{visible:false,dead:false,action:null,unbound:false})
        Object.assign(p,{maxHp:120,hp:120,dead:false,shield:0,sheath:0,stowed:false,stamina:100})
        const b=v.world.beacons[2]
        v.warp(b.x,b.z+2.166,0,false)
        g.interact()
        const idle={down:()=>false,hit:()=>false,axis:()=>0}
        const run=(frames,input=idle)=>{for(let i=0;i<frames;i++)g.tick(input,.01,p.yaw)}
        run(165)
        if(!g.vision)throw Error('Failed to light the fire')
        if(mode!=='rise'){
          run(435)
          if(mode==='release'){
            const a=Number(shift||0)*Math.PI/180
            const x=m.x+1.776*Math.sin(a),z=m.z+1.776*Math.cos(a)
            v.warp(x,z,a,false)
            p.yaw=a;m.yaw=a+Math.PI;m.hp=1
            g.target=m
            run(1,{...idle,hit:k=>k==='attack'})
            run(22)
          }else if(mode==='cast'){
            v.warp(17,-400.,0,false)
            m.cool=0;m.yaw=Math.PI;m.moveCount=2
            g.target=m
          }else if(mode==='duel'){
            v.warp(17,-403.5,0,false)
            m.cool=0;m.yaw=Math.PI;m.moveCount=Number(shift||0)
            g.target=m
          }
        }
        run(Number(cs))
        g.paused=true
        g.events=g.events.filter(e=>!['warp','rejoin'].includes(e.type))
        const {x,y,z}=m
        if(!g.vision){
          const a=Math.atan2(p.x-m.x,p.z-m.z)
          v.follow.reset(a)
          v.follow.pitch=v.follow.currentPitch=.104
        }
        if(shot==='wide')v.look(x+9,y+7.26,z+8.33,x,y+1.061,z+.3,57)
        if(shot==='low')v.look(x+6.333,y+.477,z+7.731,x,y+1.,z+.03,48)
        if(shot==='side')v.look(x+5.319,y+1.19,z+1.421,x,y+1.497,z+.711,45)
      },name)
    }else if(name.startsWith('king-')){
      await page.evaluate(name=>{
        const [,mode,cs,action]=name.split('-')
        const v=vale,g=v.game,m=g.king,p=g.player
        g.vision=null
        v.returnToPlay();g.dialog=null;g.paused=false
        g.step=4;g.hunt=3;g.drake.dead=true;g.drake.deadTime=180
        g.oath=4
        p.maxHp=p.hp=120;p.sheath=0;p.stowed=false
        Object.assign(m,{visible:true,dead:false,hp:m.maxHp,shade:0,yaw:Math.PI,state:'march',shield:0,action:null,x:m.home.x,z:m.home.z})
        v.warp(17,-400.,0,false)
        g.paused=true
        const {x,y,z}=m
        const shot={
          full:[.91,1.53,5.1,.0,1.517,0,42],
          face:[-.17,2.28,.839,-.02,2.371,.151,39],
          crown:[.73,2.151,1.719,.01,2.455,0,41],
          mantle:[2.84,1.633,-3.628,0,1.499,0,43],
          blade:[2.148,.962,2.395,.172,1.361,.42,49],
          profile:[3.536,1.38,.499,0,1.441,0,56],
          back:[.001,1.791,-3.974,0,1.394,0,47],
          breast:[-.231,1.579,1.571,0,1.701,0,42],
          royal:[-1.421,1.013,3.173,0,1.831,0,45],
          close:[-.47,2.416,.937,0,2.35,.102,39],
          stoic:[.11,1.411,3.811,0,1.573,0,56],
          low:[-2.84,.173,2.84,0,1.476,0,54],
          whole:[1.637,1.551,5.016,0,1.314,0,41]
        }
        if(mode==='defend')m.shield=1
        if(action){
          m.elapsed=Number(cs)/100;m.state=action
          const contact=({lunge:.662,cast:.637,sunder:.615,sweep:.596,backhand:.596,stagger:.441})[action]
          m.action=contact?{t:m.elapsed,duration:1,contact,heavy:action==='sunder',type:action==='cast'?'cast':action==='stagger'?'stagger':'cleave',combo:action==='sweep'?0:action==='backhand'?1:2}:null
        }
        const q=shot[mode]||shot.full
        if(mode!=='play')v.look(x+q[0],y+q[1],z+q[2],x+q[3],y+q[4],z+q[5],q[6])
      },name)
    }else if(/^(bowl|vigil|burn|kindle)-/.test(name)){
      const [mode,site,cs,angle,dist]=name.split('-')
      await page.evaluate(({mode,site,cs,angle,dist})=>{
        const v=vale,g=v.game,p=g.player,q=v.world.beacons[site-1]
        v.returnToPlay();g.dialog=null;g.paused=false
        g.step=4;g.hunt=3;g.drake.dead=true;g.drake.deadTime=180
        g.oath=Number(site)
        p.maxHp=p.hp=120
        p.sheath=0;p.stowed=false
        const a=Number(angle||0)*Math.PI/180,r=Number(dist||2.881)
        v.warp(q.x+r*Math.sin(a),q.z+r*Math.cos(a),a,false)
        if(mode==='bowl'){
          v.look(q.x+1.74,q.y+1.933,q.z+1.476,q.x,q.y+1.031,q.z,47)
        }else if(mode==='kindle'){
          g.interact()
          const idle={down:()=>false,hit:()=>false,axis:()=>0}
          for(let i=0;i<Number(cs);i++)g.tick(idle,.01,a)
          g.paused=true
          v.look(q.x+3.74,q.y+1.789,q.z+2.467,q.x,q.y+1.366,q.z+1.329,46)
        }
      },{mode,site,cs,angle,dist})
      if(mode==='burn'){
        await waitFrames(13)
        await page.keyboard.press('e')
        await waitFrames(Number(cs||60))
      }
    }else if(name==='summons'||name==='petition'||name==='promise'||name==='undertake'||name.startsWith('watchStage-')){
      if(name==='summons'||name==='petition'||name.startsWith('watchStage-')){
        await page.evaluate(name=>{
          const v=vale,g=v.game
          v.returnToPlay();g.dialog=null;g.paused=false
          g.step=4;g.hunt=3;g.drake.dead=true;g.drake.deadTime=180
          g.oath=name.startsWith('watchStage-')?Number(name.split('-')[1]):0
          g.player.maxHp=g.player.hp=120
          if(name==='summons')v.warp(24.2,-138.5,2.27,false)
          else v.warp(32,-52.16,Math.PI,false)
        },name)
        await waitFrames(4)
      }
      await page.keyboard.press(name==='summons'||name.startsWith('watchStage-')?'Tab':'e')
    }else if(name==='snowWalk'||name==='snowRide'){
      const mount=name==='snowRide'
      await page.evaluate(mount=>{
        vale.returnToPlay()
        const g=vale.game,p=g.player,h=g.horse
        g.paused=false
        g.changeWeather('Rain');g.storm=.736;g.rain=.653
        const a=-Math.PI/2
        vale.warp(-35.,-391.36,a,false)
        if(mount){
          p.mounted=true
          Object.assign(h,{x:p.x,z:p.z,y:p.y,yaw:a,first:true,pace:0,moving:0,vx:0,vz:0})
        }
      },mount)
      await page.keyboard.press('z')
      await page.waitForFunction(()=>vale.audio.beds.drift&&vale.audio.context.state==='running')
      await page.evaluate(()=>{
        const a=vale.audio
        if(!a.base)a.base=a.voice.bind(a)
        vale.cues=[]
        a.voice=(name,...args)=>{vale.cues.push(name);return a.base(name,...args)}
      })
      const stop=await record(page)
      await waitFrames(43)
      await page.keyboard.down('w')
      if(!mount)await page.keyboard.down('Alt')
      await page.waitForFunction(m=>vale.game.player.x>(m?-14.77:-24.31),mount,{timeout:10710})
      await page.keyboard.up('w')
      if(!mount)await page.keyboard.up('Alt')
      await waitFrames(51)
      const audio=await stop(out+'/'+name+'.wav')
      const result=await page.evaluate(m=>{
        const p=vale.game.player,fx=vale.game.env.effects,a=vale.audio
        const track=fx.tracks.history.filter(k=>k.horse===m)
        const mark=track.at(-5)
        if(!mark)throw Error('Missing marks in snow')
        let {x,z}=mark
        const y=vale.land.floor(x,z)
        vale.look(x-1.771,y+1.324,z+.481,x,y,z,55)
        const n=k=>vale.cues.filter(q=>q===k).length
        return {count:track.length,x:p.x,contact:[x,y,z],snow:vale.engine.stats.snow,
          rain:a.beds.rain.gain.gain.value,wind:a.beds.drift.gain.gain.value,hoof:n('hoof'),step:n('step'),
          crunch:n('crunch'),texels:fx.tracks.imprint.reduce((s,v)=>s+Number(v>10),0)}
      },mount)
      if(result.count<6||result.crunch<6||result.texels<66||result.snow<4800||
        result.rain>.011||result.wind<.092||audio.clips||audio.rms<.003)bad=true
      console.log(name+' ground',result,audio)
    }else if(name==='springRun'){
      await page.evaluate(()=>{
        vale.returnToPlay()
        const g=vale.game,p=g.player,h=g.horse
        g.paused=false
        vale.warp(14,-76.8,-Math.PI/2,false)
        p.mounted=true
        Object.assign(h,{x:p.x,z:p.z,y:p.y,yaw:p.yaw,first:true,pace:0,moving:0,vx:0,vz:0})
      })
      await page.keyboard.press('z')
      await page.waitForFunction(()=>vale.audio.beds.cascade&&vale.audio.context.state==='running')
      const stop=await record(page)
      const read=()=>page.evaluate(()=>{
        const p=vale.game.player,b=vale.audio.beds.cascade
        return {mounted:p.mounted,x:p.x,z:p.z,gain:b.gain.gain.value,bx:b.node.positionX.value,by:b.node.positionY.value,bz:b.node.positionZ.value}
      })
      await waitFrames(54)
      const begin=await read()
      await page.keyboard.down('w')
      await page.waitForFunction(()=>vale.game.player.x>32.71,null,{timeout:8500})
      const center=await read()
      await page.waitForFunction(()=>vale.game.player.x>47.8,null,{timeout:6000})
      await page.keyboard.up('w')
      await waitFrames(90)
      const far=await read()
      const sound=await stop(out+'/spring.wav')
      console.log('Fountain',begin,center,far,sound)
      if(!center.mounted||center.gain<.124||begin.gain>.056||far.gain>.079||sound.clips||
        Math.hypot(center.bx-32,center.by-29.814,center.bz+80.721)>.12)bad=true
    }else if(name==='naveRun'){
      await page.evaluate(()=>{
        vale.returnToPlay()
        const g=vale.game
        g.paused=false
        g.changeWeather('Rain');g.storm=.646;g.rain=.719
        vale.warp(32,-76.15,Math.PI,false)
      })
      await page.keyboard.press('z')
      await page.waitForFunction(()=>vale.audio.ready&&vale.audio.context?.state==='running')
      const start=await page.evaluate(()=>{
        const a=vale.audio
        const play=a.voice.bind(a),log=vale.roomLog=[]
        a.voice=(name,amp,where,...extra)=>{
          if(['choir','step','sheath','drops'].includes(name))log.push({name,x:where?.x,z:where?.z,amp})
          return play(name,amp,where,...extra)
        }
        return a.gallery.gain.value
      })
      const stop=await record(page)
      await waitFrames(32)
      await page.keyboard.down('w')
      await page.waitForFunction(()=>vale.game.player.z> -52.041,null,{timeout:9900})
      await page.keyboard.up('w')
      await waitFrames(219)
      const audio=await stop(out+'/aisle.wav')
      const result=await page.evaluate(()=>{
        const a=vale.audio,g=vale.game,n=k=>vale.roomLog.filter(e=>e.name===k).length
        return {sword:g.player.sheath,stone:n('step'),choir:n('choir'),sheath:n('sheath'),outside:n('drops'),
          echo:a.gallery.gain.value,cover:a.cover,duration:a.vault.buffer.duration,
          stereo:a.vault.buffer.numberOfChannels,cut:a.beds.rain.filter.frequency.value}
      })
      console.log('Hall',start,audio,result)
      if(start>.11||result.cover<.91||result.cut>1671||result.echo<1.22||result.stereo!==2||result.sword<.94||result.stone<9||result.choir<2||audio.clips||audio.rms<.002)bad=true
    }else if(name==='hallRun'){
      await page.evaluate(()=>{
        vale.returnToPlay()
        const g=vale.game
        g.changeWeather('Storm');g.storm=.988;g.rain=.995
        g.warp(-2.341,-10.08,0,false)
      })
      await page.keyboard.press('z')
      await page.waitForFunction(()=>vale.audio.ready&&vale.audio.context?.state==='running')
      await page.evaluate(()=>{
        const a=vale.audio
        const original=a.voice.bind(a)
        const log=vale.roomLog=[]
        a.voice=(name,amp,where,...extra)=>{
          if(['boards','step','pluck','sheath'].includes(name))log.push({name,x:where?.x,z:where?.z,amp})
          return original(name,amp,where,...extra)
        }
      })
      await page.keyboard.down('w')
      await page.waitForFunction(()=>vale.game.player.z< -20.248,null,{timeout:5000})
      await page.keyboard.up('w')
      await waitFrames(85)
      const report=await page.evaluate(()=>{
        const a=vale.audio,g=vale.game
        const notes=vale.roomLog.filter(({name,x,z})=>name==='pluck'&&x===g.minstrel.x&&z>g.minstrel.z)
        return {cover:a.cover,sheltered:a.beds.rain.filter.frequency.value,rain:g.rain,sip:g.locals.filter(m=>m.sip>0).length,wood:vale.roomLog.filter(v=>v.name==='boards').length,stone:vale.roomLog.filter(v=>v.name==='step').length,lute:notes.length,sword:g.player.sheath,action:g.ctx?.id}
      })
      console.log('Inn',report)
      if(report.cover<.9||report.sheltered>1700||!report.wood||!report.stone||report.lute<3||report.sword<.9||report.action!=='rest')bad=true
    }else if(name==='inn'||name==='innkeeper'||name==='morn'||name==='porch'){
      if(name==='inn'||name==='porch')await page.evaluate(guest=>{
        vale.returnToPlay()
        vale.game.warp(-2.36,guest?-20.495:-12.88,0,false)
      },name==='inn')
      else await page.keyboard.press('e')
    }else if(name==='warpMarket'||name==='warpPriory'||name==='warpRuin'||name==='warpSpawn'){
      const pos=name==='warpMarket'?[-2.317,10.71,.448]:name==='warpPriory'?[162,-34.66,0]:name==='warpRuin'?[162,-40.3,0]:[-.6,160,0]
      await page.evaluate(p=>vale.warp(...p),pos)
    }else if(name.startsWith('hunt-')){
      await page.evaluate(n=>{
        const {game:g,input,follow}=vale
        g.step=4;g.hunt=1;g.target=null;g.paused=false
        g.player.hp=g.player.maxHp=120
        vale.warp(32.13,-130.477,-.163,false)
        g.interact()
        g.events.length=0
        follow.reset(-.153)
        const [,frames,side]=n.split('-')
        const leadIn=Math.round(Math.max(0,-g.drake.elapsed)*60)
        for(let i=0;i<Number(frames)+leadIn;i++){
          follow.input(g,input,1/60)
          g.tick(input,1/60,follow.currentYaw);input.end()
          follow.update(g,1/60)
        }
        g.events.length=0
        g.paused=true
        const m=g.drake
        if(side==='side')vale.look(21,16.8,-136,34,15,-133,53)
        if(side==='angle')vale.look(39,15.1,-124,33,14.8,-136,46)
        if(side==='low')vale.look(27,14.1,-135,33,14.7,-137,56)
        if(side==='eye')vale.look(31,15.2,-136,33.8,14.9,-138,42)
        vale.engine.history=false
      },name)
    }else if(name.startsWith('drake-')){
      await page.evaluate(n=>{
        const {game:g,land}=vale,m=g.drake
        const [view,interval]=n.slice(6).split('-')
        const x=34,z=-143,air=+['fly','bank','wing','sky'].includes(view)
        const y=land.floor(x,z)+air*32
        g.warp(34,-134,0,false)
        g.paused=true
        g.idle=Number(interval||143)*.01-g.time
        Object.assign(m,{x,y,z,yaw:Math.PI,flightPitch:air*.11,flightRoll:view==='bank'?.45:0,
          air,spread:air,beat:.61,flap:g.visualTime*4.1,step:0,walk:0,roar:+(view==='roar'),dip:0,bite:0,
          cast:+(view==='fire'),jaw:+['roar','fire','eye','face'].includes(view),deadTime:view==='down'?2:0})
        const [a,b,c,d,e,f,v]=({
          side:[-11,3.58,2,0,2,.25,40],front:[.6,1.627,12,0,2.33,0,41],back:[4,3.1,-9.4,0,2,-1,45],
          eye:[1.91,2.802,4.921,.461,2.64,3.797,38],face:[-2.283,2.17,6.63,0,2.339,4.,36],
          roar:[5,1.7,9,0,3,2,42],fly:[-8,1,13,0,2,0,47],wing:[0,16.6,1.5,0,1.8,0,47],
          sky:[0,-12.8,12,0,1.8,0,43],bank:[-8,-2,14,0,1.9,0,51],down:[-7,4,8,0,1,.3,44],
          fire:[4.93,2.42,7.3,0,1.7,2.94,42],scale:[.833,2.05,12.88,0,2,0,52]
        })[view]
        vale.look(x+a,y+b,z+c,x+d,y+e,z+f,v)
      },name)
    }else if(name.startsWith('sip-')){
      await page.evaluate(n=>{
        const m=vale.game.locals.find(m=>m.seated&&m.table===0&&m.side===1)
        vale.game.paused=true
        vale.game.idle=Number(n.split('-')[1])*.01-vale.game.time+(11.6+1.837*Math.sin(m.seed))*25-m.seed
        vale.look(m.x+.724,m.y+1.277,m.z-.821,m.x,m.y+1.13,m.z-.22,43)
      },name)
    }else if(name==='lantern'){
      await page.keyboard.press('l')
    }else if(name==='sheathe'){
      await page.keyboard.press('c')
    }else if(name.startsWith('scabbard-')){
      await page.evaluate(n=>{
        const v=vale,g=v.game,p=g.player
        const [,progress,deg]=n.split('-')
        p.sheath=Number(progress)/100
        const a=p.yaw+(Number(deg)||149)*Math.PI/180
        v.look(p.x-Math.sin(a)*2.947,p.y+1.48,p.z-Math.cos(a)*2.947,p.x,p.y+1.061,p.z,46)
        g.paused=true
      },name)
    }else if(/^train-/.test(name)){
      await page.evaluate(name=>{
        const g=vale.game,m=vale.company.rider
        const [,side]=name.split('-')
        const v={broad:[2.123,1.216,.441,.064,1.077,.455,38],rear:[.37,1.497,2.467,0,1.049,.42,46],
          edge:[-1.564,1.313,1.169,0,1.089,.338,41],high:[-.411,2.277,1.312,0,1.086,.661,44],surface:[-.67,1.284,.875,-.04,1.064,.533,35],
          sword:[-.86,1.056,1.527,0,.749,.449,44]}[side]
        const c=Math.cos(m.yaw),s=Math.sin(m.yaw)
        const at=(i)=>[m.x+c*v[i]+s*v[i+2],m.y+v[i+1],m.z-s*v[i]+c*v[i+2]]
        g.paused=true
        vale.look(...at(0),...at(3),v[6])
      },name)
    }else if(name==='unfreeze'){
      await page.evaluate(()=>{vale.game.paused=false;vale.returnToPlay()})
    }else if(name==='mounted'||name==='onfoot'){
      await page.keyboard.press('e')
      await waitFrames(29)
    }else if(name==='ride'){
      await page.evaluate(()=>{vale.returnToPlay()})
      await page.keyboard.down('Shift')
      await page.keyboard.down('w')
      await waitFrames(65)
    }else if(name==='stop'){
      await page.keyboard.up('w')
      await page.keyboard.up('Shift')
    }else if(name==='guard'){
      await page.keyboard.down('q')
    }else if(name==='swing'){
      await page.keyboard.up('q')
      await page.keyboard.press('f')
    }else if(name.startsWith('step-')||name.startsWith('strike-')){
      await page.evaluate(n=>{
        const v=vale,g=v.game,p=g.player,h=g.horse
        const [,a,b,c,d]=n.split('-')
        g.paused=false
        g.warp(-.6,160,0,false)
        h.x=2.34;h.z=157.94;h.yaw=-2.123
        let f=a==='L'?-1:1
        const C=Math.cos(h.yaw),S=Math.sin(h.yaw)
        p.x=h.x+f*C*2.614;p.z=h.z-f*S*2.614
        p.y=g.world.land.floor(p.x,p.z)
        if(n.startsWith('step-')){
          g.interact()
          const t=g.transfer
          g.tick(v.input,t.approach+t.climb*Number(b)/100,g.yaw)
        }else{
          p.mounted=a!=='foot'
          if(p.mounted){p.x=h.x;p.y=h.y;p.z=h.z;p.yaw=h.yaw}
          const heavy=b==='H',contact=heavy?.554:.433
          p.action={type:heavy?'heavy':'strike',combo:heavy?2:Number(b),contact,duration:1,t:c?Number(c)/100:contact,flank:f}
        }
        const ang=(Number(d)||0)*Math.PI/180
        const u=p.mounted?h:p
        const dir=(p.mounted?h.yaw-f*1.789:p.yaw+2.43)+ang
        const height=p.mounted?1.61:1.086
        const len=p.mounted?4.89:3.4
        v.look(u.x-Math.sin(dir)*len,u.y+height+.274,u.z-Math.cos(dir)*len,u.x,u.y+height,u.z,41)
        g.paused=true
      },name)
    }else if(name.startsWith('memory-')){
      await page.evaluate(n=>{
        const [,time,side]=n.split('-')
        const v=vale,g=v.game
        v.returnToPlay();g.dialog=null;g.paused=false
        g.step=4;g.hunt=3;g.drake.dead=true;g.drake.deadTime=180
        g.oath=5;v.warp(32+(Number(side)||0)/100,-52.16,Math.PI,false)
        g.interact()
        if(!g.dialog)throw Error('No invitation at the throne')
        const elapsed=Number(time)*.01
        Object.defineProperty(g.dialog,'elapsed',{get:()=>elapsed,set:()=>{}})
      },name)
    }else if(name.startsWith('line-')){
      await page.evaluate(n=>{
        const [,model,stage,horse]=n.split('-')
        const v=vale,g=v.game
        if(g.dialog)g.choose(false)
        const m=g.locals.find(m=>m.model===model&&(m.vendor||m.captain))
        if(m.captain){
          v.warp(-3.41,7.2,.38,false)
          if(horse==='ride'){
            g.step=g.hunt=0;g.player.mounted=true
            Object.assign(g.horse,{x:g.player.x,y:g.player.y,z:g.player.z,yaw:g.player.yaw})
          }
        }
        else v.warp(m.x-Math.sin(m.yaw)*2.21,m.z-Math.cos(m.yaw)*2.21,m.yaw+Math.PI,false)
        g.interact()
        if(g.dialog?.person!==m)throw new Error('Missing speaker '+model+' '+g.ctx?.label)
        const elapsed=Number(stage)*.01
        Object.defineProperty(g.dialog,'elapsed',{get:()=>elapsed,set:()=>{}})
      },name)
    }else if(/^levels-/.test(name)){
      await page.evaluate(async name=>{
        const [_,who,d,angle]=name.split('-')
        const v=vale,m=v.game.locals.find(n=>n.model===who)
        const a=m.yaw+(Number(angle)||0)*Math.PI/180
        const range=Number(d)/100
        v.game.paused=true
        for(const person of v.game.locals)if(person.route)person.asleep=person!==m
        v.look(m.x-Math.sin(a)*range,m.y+1.617,m.z-Math.cos(a)*range,
               m.x,m.y+1.177,m.z,23)
      },name)
    }else if(name.startsWith('face')||name.startsWith('bust')||name.startsWith('figure')){
      await page.evaluate(async n=>{
        const [view,model,ang,blink]=n.split('-')
        const v=vale,m=v.game.locals.find(m=>m.model===model)??v.game.enemies.find(m=>m.rig.model.name===model)
        if(!m)throw new Error('No actor '+model)
        v.see(m.x,m.z,2.,0.,0.)
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        v.game.paused=true
        if(blink){
          const period=3.81+.294*Math.sin(m.id||0)
          v.game.time=period*Math.ceil(((m.seed||0)+v.game.idle+.33)/period)-(m.seed||0)-v.game.idle+Number(blink)*.001
          await new Promise(requestAnimationFrame)
        }
        const f=m.rig.point('head')
        const angle=m.yaw+(Number(ang)||0)*Math.PI/180
        const a=view==='face'?.537:view==='bust'?1.12:3.06
        const height=view==='face'?.078:view==='bust'?.025:-.594
        const x=f.x-Math.sin(m.yaw)*.061,z=f.z-Math.cos(m.yaw)*.061
        v.look(x-a*Math.sin(angle),f.y+height+.016,z-a*Math.cos(angle),x,f.y+height,z,view==='figure'?39:37)
      },name)
    }else if(/^(stall|drapery|table|trade|store|cloth|shop|hawker|dyes|bake|pair)-/.test(name)){
      await page.evaluate(name=>{
        const [part,num,row,pose]=name.split('-'),index=Number(num)
        const g=vale.game
        const {x,z,yaw,index:style}=vale.world.stalls[index]
        const y=g.world.land.floor(x,z),a=yaw-Math.PI,s=Math.sin(a),c=Math.cos(a)
        const at=(u,v,w)=>[x+(u+.088)*c+(w+.919)*s,y+v,z-(u+.088)*s+(w+.919)*c]
        const views={
          stall:[-1.37,1.659,4.553,0,1.661,-.164,47],
          drapery:[-1.836,2.41,2.661,-.07,2.938,.749,48],
          cloth:[.521,4.221,3.764,0,2.692,-.27,47],
          table:[-.872,1.397,1.414,-.527,1.127,.038,32],
          trade:[.761,1.457,1.932,-.071,1.387,-.444,47],
          store:[.096,1.635,1.38,-.076,1.507,-.966,36],
          shop:[-2.63,1.691,2.77,-.161,1.572,-.13,57],
          hawker:[.177,1.51,.839,-.047,1.288,-.812,51],
          dyes:[1.262,1.448,.896,.762,1.082,-.071,42],
          bake:[-.451,1.686,.763,0,1.036,-.038,52],
          pair:[-2.39,1.54,.72,0,1.243,.12,52]
        }
        if(row){
          for(const m of g.locals)if(m.route)m.asleep=true
          if(row==='rain')g.changeWeather('Rain',true)
          if(row==='dark')g.changeHour('Moonrise',true)
          if(row==='sun')g.changeHour('Noon',true)
          if(pose!==undefined)g.time=Number(pose)/100
          g.paused=true
          g.atmosphere(6)
        }
        const v=views[part]
        vale.look(...at(...v.slice(0,3)),...at(...v.slice(3,6)),v[6])
      },name)
    }else if(name.startsWith('radiance-')){
      await page.evaluate(on=>{vale.engine.sills=on},name.includes('on'))
    }else if(/^(house|pane|street|loft)-/.test(name)){
      await page.evaluate(name=>{
        const [part,index,offset,clock]=name.split('-')
        const g=vale.game,h=vale.world.houses[Number(index)]
        const {x,z,w,d,a,y,plan:b}=h,c=Math.cos(a),s=Math.sin(a)
        const sx=w/b.w,sy=h.h/(3.12+(b.layers-1)*2.83+b.rise+1.61)
        const at=(u,v,t)=>[x+u*c+(d*.5+t)*s,y+v,z-u*s+(d*.5+t)*c]
        const u=(b.w/Math.round(b.w/2.5)*.43-2.39)*b.off*sx
        const angle=Number(offset||0)/100
        if(part==='house')vale.look(...at(.94+angle,1.85,8.21),...at(0,4.46,0),59)
        if(part==='loft')vale.look(...at(angle,4.807*sy,3.47),...at(0,4.717*sy,0),49)
        if(part==='pane')vale.look(...at(u+angle,1.731*sy,1.881),...at(u,1.724*sy,0),46)
        if(part==='street')vale.look(...at(-4.792+angle,1.73,3.539),...at(.917,2.519,.322),62)
        if(clock){
          g.manualHour=true
          g.minutes=Number(clock)
          g.atmosphere(3)
        }
      },name)
    }else if(name.startsWith('rowan-')){
      await page.evaluate(name=>{
        const [_,part,angle,pose]=name.split('-')
        const {game:g,land}=vale,h=g.horse
        const x=h.x=.24,z=h.z=62.61,y=h.y=land.floor(x,z)
        h.yaw=angle===undefined?0:Number(angle)/100
        h.shoes={};h.pitch=h.roll=0
        g.paused=true;g.time=pose===undefined?.21:Number(pose)/100;g.atmosphere(0)
        if(['gallop','trot','walk','bound','leather','iron','idle'].includes(part)){
          const p=g.player
          h.moving=p.moving=part==='idle'?0:1
          h.speed=p.speed=part==='idle'?0:part==='walk'?2.36:part==='trot'?7.15:14.58
          h.phase=p.phase=(Number(pose)||0)/100
          p.mounted=part!=='bound'
          if(p.mounted)Object.assign(p,{x,y,z,yaw:h.yaw})
          for(const a of g.locals)a.asleep=true
          if(part==='iron'||part==='leather'){
            const a=part==='iron'
            vale.look(x-1.321,y+(a?1.11:1.89),z+(a?-.371:1.172),x-.355,y+(a?1.26:1.964),z+(a?-.089:.22),a?41:53)
            return
          }
          vale.look(x-4.67,y+1.39,z-.491,x,y+(p.mounted?1.49:1.144),z-.154,p.mounted?40:34)
          return
        }
        if(part==='distant'||part==='nearby'){
          const span=part==='distant'?18.8:17.2
          vale.look(x-span,y+1.979,z-1.69,x,y+1.14,z-.109,156/span)
          return
        }
        const vectors={
          flank:[-3.42,1.184,-1.272,0,1.083,-.145,40],
          profile:[-4.4,1.438,-.25,0,1.118,-.136,33],
          reverse:[3.711,1.184,-1.272,0,1.083,-.145,40],
          head:[-1.027,1.832,-2.191,0,1.811,-1.309,45],
          cheek:[-1.26,1.827,-1.302,0,1.837,-1.221,38],
          face:[-.182,1.679,-2.518,0,1.83,-1.323,47],
          muzzle:[-.544,1.51,-1.973,-.049,1.571,-1.503,41],
          eye:[-.486,1.954,-1.431,-.202,1.927,-1.247,38],
          hair:[-.865,1.915,-.161,0,1.83,-.83,37],
          tack:[-1.311,1.543,.956,0,1.309,.163,44],
          saddle:[.02,2.116,1.582,0,1.62,.24,34],
          tail:[-.831,1.12,2.614,.017,.958,.947,48],
          legs:[-1.461,.364,-1.09,0,.477,-.62,42],
          rider:[-.288,2.625,.931,0,1.867,-.886,46]
        }
        if(part==='orb'||part==='nose'||part==='muzzle'||part==='poll'){
          vale.company.update(.016,vale.view.position,true)
          const bone=part==='poll'?'ear':part==='orb'?'eyelid':'flare'
          const rig=vale.horseRig,anchor=b=>rig.point(b,vale.view.position.clone())
          const l=anchor(bone+'.L'),r=anchor(bone+'.R')
          const side=l.clone().sub(r).normalize(),front=side.clone().cross({x:0,y:1,z:0})
          const c=part==='orb'?l:l.clone().lerp(r,.5)
          const [dx,dz,dy]=part==='poll'?[.58,.3,.171]:part==='orb'?[.185,.073,.016]:part==='nose'?[.09,.425,-.079]:[.39,.336,.009]
          const eye=c.clone().addScaledVector(side,dx).addScaledVector(front,dz)
          vale.look(eye.x,eye.y+dy,eye.z,c.x,c.y,c.z,44)
          return
        }
        const [a,b,c,d,e,f,k]=vectors[part]
        const u=Math.cos(h.yaw),v=Math.sin(h.yaw)
        vale.look(x+u*a+v*c,y+b,z+u*c-v*a,x+u*d+v*f,y+e,z+u*f-v*d,k)
      },name)
    }else if(studies[name]){
      await page.evaluate(v=>{
        const p=v[7]?vale.env.horse:vale.env.player
        vale.look(v[0]+p.x,v[1]+p.y,v[2]+p.z,v[3]+p.x,v[4]+p.y,v[5]+p.z,v[6])
      },[...studies[name],name.startsWith("horse")])
    }else if(presets[name]||ctrl.at){
      const params=ctrl.at?ctrl.at.split(',').map(Number):presets[name]
      await page.evaluate(p=>p.length===7?vale.look(...p):vale.see(...p),params)
    }
    await waitFrames(Number(ctrl.frames||21))
    if(ctrl.bench){
      const sample=await page.evaluate(async n=>{
        const {engine:e}=vale
        const first=e.tick
        const times=[]
        let last
        await new Promise(done=>{
          const frame=t=>{
            if(last!==undefined)times.push(t-last)
            last=t
            if(times.length<n)requestAnimationFrame(frame)
            else done()
          }
          requestAnimationFrame(frame)
        })
        await e.d.queue.onSubmittedWorkDone()
        for(let i=0;i<5&&e.timer.pending;i++)await new Promise(done=>setTimeout(done,6))
        const sample=e.timer.frames.filter(x=>x.frame>=first&&x.frame<first+n)
        const mean=values=>values.reduce((a,b)=>a+b,0)/Math.max(1,values.length)
        const stats=a=>{
          const sorted=[...a].sort((a,b)=>a-b)
          const percentile=p=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]||0
          return [mean(a),percentile(.5),percentile(.95),percentile(.99)].map(k=>+k.toFixed(2))
        }
        const means={}
        if(sample.length){
          const names=new Set(sample.flatMap(a=>Object.keys(a)))
          for(const name of names)if(name!=='frame')means[name]=+mean(sample.map(q=>q[name]||0)).toFixed(3)
        }
        return {n,fps:+(1000/mean(times)).toFixed(2),frameMs:stats(times),gpuMs:stats(sample.map(s=>s.span)),breakdown:means}
      },Number(ctrl.bench))
      console.log('benchmark',name,JSON.stringify(sample))
    }
    const info=await page.evaluate(()=>{
      const t=vale.times.slice(-90),s=[...t].sort((a,b)=>a-b),e=vale.engine
      return {resolution:[e.width,e.height],...e.stats,median:s[Math.floor(s.length/2)],p95:s[Math.floor(s.length*.95)],fps:Math.round(t.length*1000/t.reduce((a,b)=>a+b,0)),errors:e.errorCount}
    })
    if(info.errors)bad=true
    console.log(name,JSON.stringify(info))
    await page.screenshot({path:out+'/'+name+'.png'})
    if(chase){
      await page.keyboard.up('w')
      await page.keyboard.up('Shift')
      console.log('position',await page.evaluate(()=>{
        const p=vale.game.player,a=vale.follow
        return [p.x,p.z,p.speed,a.length,-vale.view.rotation.x].map(x=>+x.toFixed(3))
      }))
    }
  }
}finally{await browser.close()}
if(bad)process.exitCode=1
